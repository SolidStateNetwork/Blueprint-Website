import fs from "node:fs";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";
import { discoverRoutes, resolveFile, startStaticServer } from "./static-dist-server.mjs";

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, "dist");
const SHOTS_DIR = path.join(ROOT, "test-results", "shots");
const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: "mobile-390", width: 390, height: 844, isMobile: true, hasTouch: true },
];

async function primeLazyMediaAndIslands(page) {
  await page.evaluate(async () => {
    const step = Math.max(250, Math.floor(window.innerHeight * 0.75));
    const maxSteps = 50;
    for (
      let y = 0, i = 0;
      y < document.documentElement.scrollHeight && i < maxSteps;
      y += step, i += 1
    ) {
      window.scrollTo({ top: y, left: 0, behavior: "instant" });
      await new Promise((r) => setTimeout(r, 40));
    }
    window.scrollTo({ top: document.documentElement.scrollHeight, left: 0, behavior: "instant" });
    await new Promise((r) => setTimeout(r, 60));
    window.scrollTo({ top: 0, left: 0, behavior: "instant" });
  });
  await page.waitForLoadState("networkidle");
  await page.evaluate(async () => {
    await Promise.all(
      [...document.querySelectorAll("img")].map(async (img) => {
        if (!img.complete) {
          await new Promise((resolve) => {
            const done = () => resolve();
            img.addEventListener("load", done, { once: true });
            img.addEventListener("error", done, { once: true });
            setTimeout(done, 2500);
          });
        }
        if (img.complete && img.naturalWidth > 0 && typeof img.decode === "function") {
          await img.decode().catch(() => {});
        }
      })
    );
  });
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error("ERROR: dist/ not found. Run `npm run build` first.");
    process.exit(1);
  }

  const cliRoutes = process.argv.slice(2);
  const routes = cliRoutes.length > 0 ? cliRoutes : discoverRoutes(DIST_DIR);
  if (routes.length === 0) {
    console.error("ERROR: Zero HTML routes discovered in dist/.");
    process.exit(1);
  }

  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const { server, port } = await startStaticServer(DIST_DIR);
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true });

  const summaryLines = [
    "# UI, Mobile, Link, Asset & WCAG 2.1 AA Verification Summary",
    "",
    "| Route | Viewport | Screenshot | Axe | Overflow | Viewport Meta | External Reqs | Broken Links/Assets | Image Issues | Page Errors |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  let hasFailure = false;

  try {
    for (const route of routes) {
      const slug = route === "/" ? "home" : route.replace(/^\/+|\/+$/g, "").replace(/\//g, "-");
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          isMobile: vp.isMobile,
          hasTouch: vp.hasTouch,
        });
        const page = await context.newPage();
        const externalRequests = [];
        const brokenAssets = [];
        const pageErrors = [];

        page.on("request", (req) => {
          const url = req.url();
          if (/^https?:\/\//i.test(url) && !url.startsWith(baseUrl)) {
            externalRequests.push(url);
          }
        });
        page.on("response", (res) => {
          const url = res.url();
          if (url.startsWith(baseUrl) && res.status() >= 400) {
            brokenAssets.push(`${res.status()} ${url.slice(baseUrl.length)}`);
          }
        });
        page.on("pageerror", (err) => {
          pageErrors.push(err.message);
        });

        await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
        await primeLazyMediaAndIslands(page);

        const shotName = `${slug}-${vp.name}.png`;
        await page.screenshot({ path: path.join(SHOTS_DIR, shotName), fullPage: true });

        const domAudit = await page.evaluate((currentRoute) => {
          const viewportMeta = document
            .querySelector('meta[name="viewport"]')
            ?.getAttribute("content");
          const hasValidViewportMeta = Boolean(
            viewportMeta && /width\s*=\s*device-width/i.test(viewportMeta)
          );
          const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);

          const internalPaths = new Set();
          const missingAnchors = [];
          for (const anchor of document.querySelectorAll("a[href]")) {
            const href = anchor.getAttribute("href")?.trim() ?? "";
            if (!href || /^(mailto:|tel:|javascript:)/i.test(href)) continue;
            if (href.startsWith("#") && href.length > 1) {
              const id = decodeURIComponent(href.slice(1));
              if (!document.getElementById(id)) missingAnchors.push(href);
            } else if (href.startsWith("/") && !href.startsWith("//")) {
              const [rawPath = "/", rawHash] = href.split("#");
              const cleanRoute = (rawPath.split("?")[0] || "/").replace(/\/+$/, "") || "/";
              internalPaths.add(cleanRoute);
              if (cleanRoute === currentRoute && rawHash) {
                const id = decodeURIComponent(rawHash);
                if (!document.getElementById(id)) missingAnchors.push(href);
              }
            }
          }

          const imageIssues = [];
          for (const img of document.querySelectorAll("img")) {
            const src = img.getAttribute("src") ?? "<inline>";
            if (!img.hasAttribute("alt")) imageIssues.push(`missing alt (${src})`);
            if (!img.complete || img.naturalWidth === 0) imageIssues.push(`broken image (${src})`);
            const hasDims =
              (img.hasAttribute("width") && img.hasAttribute("height")) ||
              getComputedStyle(img).aspectRatio !== "auto";
            if (!hasDims) imageIssues.push(`missing width/height or aspect-ratio (${src})`);
          }

          return {
            overflowPx,
            hasValidViewportMeta,
            internalPaths: [...internalPaths],
            missingAnchors,
            imageIssues,
          };
        }, route);

        const brokenLinks = [
          ...domAudit.missingAnchors,
          ...domAudit.internalPaths.filter((p) => resolveFile(DIST_DIR, p) === null),
        ];

        const axeTags = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
        const axeResults = await new AxeBuilder({ page }).withTags(axeTags).analyze();
        const allViolations = [...axeResults.violations];
        if (route === "/") {
          await page.evaluate(() => {
            document.documentElement.dataset.theme = "dark";
            for (const anim of document.getAnimations({ subtree: true })) {
              anim.finish();
            }
          });
          const darkAxe = await new AxeBuilder({ page }).withTags(axeTags).analyze();
          for (const v of darkAxe.violations) {
            allViolations.push({ ...v, id: `dark:${v.id}` });
          }
        }

        const violations = allViolations.length;
        const linkAndAssetIssues = brokenLinks.length + brokenAssets.length;
        const imgIssueCount = domAudit.imageIssues.length;

        if (
          violations > 0 ||
          domAudit.overflowPx > 0 ||
          !domAudit.hasValidViewportMeta ||
          externalRequests.length > 0 ||
          linkAndAssetIssues > 0 ||
          imgIssueCount > 0 ||
          pageErrors.length > 0
        ) {
          hasFailure = true;
        }

        if (violations > 0) {
          console.error(`WCAG violations on ${route} (${vp.name}):`);
          for (const v of allViolations) {
            console.error(`  - [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodes)`);
            for (const node of v.nodes.slice(0, 5)) {
              console.error(`      ${node.html}`);
            }
          }
        }
        if (domAudit.overflowPx > 0) {
          console.error(`Overflow (${domAudit.overflowPx}px) on ${route} (${vp.name})`);
        }
        if (!domAudit.hasValidViewportMeta) {
          console.error(`Missing width=device-width viewport meta on ${route}`);
        }
        if (externalRequests.length > 0) {
          console.error(
            `DSGVO violation: external requests on ${route}: ${externalRequests.join(", ")}`
          );
        }
        if (brokenLinks.length > 0) {
          console.error(`Broken internal links on ${route}: ${brokenLinks.join(", ")}`);
        }
        if (brokenAssets.length > 0) {
          console.error(`Broken local assets on ${route}: ${brokenAssets.join(", ")}`);
        }
        if (imgIssueCount > 0) {
          console.error(`Image issues on ${route}: ${domAudit.imageIssues.join("; ")}`);
        }
        if (pageErrors.length > 0) {
          console.error(`Runtime pageerror on ${route} (${vp.name}): ${pageErrors.join("; ")}`);
        }

        summaryLines.push(
          `| \`${route}\` | \`${vp.width}px\` | \`test-results/shots/${shotName}\` | ${violations} | ${domAudit.overflowPx}px | ${domAudit.hasValidViewportMeta ? "ok" : "missing"} | ${externalRequests.length} | ${linkAndAssetIssues} | ${imgIssueCount} | ${pageErrors.length} |`
        );
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  fs.writeFileSync(path.join(SHOTS_DIR, "summary.md"), `${summaryLines.join("\n")}\n`, "utf8");
  console.log(
    `Verified ${routes.length} routes (${routes.join(", ")}) -> test-results/shots/summary.md`
  );

  if (hasFailure) {
    process.exit(1);
  }
  console.log(
    "OK: All discovered routes passed Playwright 1440px/390px, 0px overflow, WCAG 2.1 AA, zero external requests, link/asset integrity, image hygiene, and zero-pageerror checks."
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
