import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROOT = process.cwd();
const DIST_DIR = path.resolve(ROOT, "dist");
const SHOTS_DIR = path.join(ROOT, "test-results", "shots");
const VIEWPORTS = [
  { name: "desktop-1440", width: 1440, height: 900, isMobile: false, hasTouch: false },
  { name: "mobile-390", width: 390, height: 844, isMobile: true, hasTouch: true },
];

const MIME_TYPES = {
  ".html": "text/html; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".js": "application/javascript; charset=utf-8",
  ".svg": "image/svg+xml",
  ".png": "image/png",
  ".webp": "image/webp",
  ".avif": "image/avif",
  ".woff2": "font/woff2",
  ".woff": "font/woff",
  ".json": "application/json; charset=utf-8",
  ".xml": "application/xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function discoverRoutes(dir = DIST_DIR, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      discoverRoutes(fullPath, out);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      const rel = path.relative(DIST_DIR, fullPath).split(path.sep).join("/");
      if (rel === "index.html") out.push("/");
      else if (rel.endsWith("/index.html")) out.push(`/${rel.slice(0, -"/index.html".length)}`);
      else out.push(`/${rel.slice(0, -".html".length)}`);
    }
  }
  return [...new Set(out)].sort((a, b) => {
    if (a === "/") return -1;
    if (b === "/") return 1;
    if (a === "/404") return 1;
    if (b === "/404") return -1;
    return a.localeCompare(b);
  });
}

function resolveFile(urlPath) {
  const cleanPath = decodeURIComponent((urlPath.split("?")[0] ?? "/").split("#")[0] ?? "/");
  const relClean = cleanPath.replace(/^\/+/, "");
  const candidates =
    cleanPath === "/" || relClean === ""
      ? [path.join(DIST_DIR, "index.html")]
      : [
          path.join(DIST_DIR, relClean),
          path.join(DIST_DIR, `${relClean}.html`),
          path.join(DIST_DIR, relClean, "index.html"),
        ];
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (
      (resolved === DIST_DIR || resolved.startsWith(DIST_DIR + path.sep)) &&
      fs.existsSync(resolved) &&
      fs.statSync(resolved).isFile()
    ) {
      return resolved;
    }
  }
  return null;
}

function startStaticServer() {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const target = resolveFile(req.url ?? "/");
      if (!target) {
        res.writeHead(404, { "Content-Type": "text/plain; charset=utf-8" });
        res.end("Not Found");
        return;
      }
      const ext = path.extname(target).toLowerCase();
      res.writeHead(200, { "Content-Type": MIME_TYPES[ext] ?? "application/octet-stream" });
      fs.createReadStream(target).pipe(res);
    });
    server.listen(0, "127.0.0.1", () => {
      resolve({ server, port: server.address().port });
    });
  });
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error("ERROR: dist/ not found. Run `npm run build` first.");
    process.exit(1);
  }

  const cliRoutes = process.argv.slice(2);
  const routes = cliRoutes.length > 0 ? cliRoutes : discoverRoutes();
  if (routes.length === 0) {
    console.error("ERROR: Zero HTML routes discovered in dist/.");
    process.exit(1);
  }

  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const { server, port } = await startStaticServer();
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
          ...domAudit.internalPaths.filter((p) => resolveFile(p) === null),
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
