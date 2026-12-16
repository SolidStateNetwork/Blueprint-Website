import fs from "node:fs";
import http from "node:http";
import path from "node:path";
import { chromium } from "@playwright/test";
import AxeBuilder from "@axe-core/playwright";

const ROOT = process.cwd();
const DIST_DIR = path.join(ROOT, "dist");
const SHOTS_DIR = path.join(ROOT, "test-results", "shots");
const ROUTES =
  process.argv.slice(2).length > 0
    ? process.argv.slice(2)
    : ["/", "/impressum", "/datenschutz", "/404"];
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

function resolveFile(urlPath) {
  const cleanPath = decodeURIComponent(urlPath.split("?")[0] ?? "/");
  const candidates =
    cleanPath === "/"
      ? [path.join(DIST_DIR, "index.html")]
      : [
          path.join(DIST_DIR, cleanPath),
          path.join(DIST_DIR, `${cleanPath}.html`),
          path.join(DIST_DIR, cleanPath, "index.html"),
        ];
  for (const candidate of candidates) {
    if (
      candidate.startsWith(DIST_DIR) &&
      fs.existsSync(candidate) &&
      fs.statSync(candidate).isFile()
    ) {
      return candidate;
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
      const address = server.address();
      resolve({ server, port: address.port });
    });
  });
}

async function main() {
  if (!fs.existsSync(DIST_DIR)) {
    console.error("ERROR: dist/ not found. Run `npm run build` first.");
    process.exit(1);
  }

  fs.mkdirSync(SHOTS_DIR, { recursive: true });
  const { server, port } = await startStaticServer();
  const baseUrl = `http://127.0.0.1:${port}`;
  const browser = await chromium.launch({ headless: true });

  const summaryLines = [
    "# UI, Mobile & WCAG 2.1 AA Verification Summary",
    "",
    "| Route | Viewport | Screenshot | Axe Violations | Horizontal Overflow | Viewport Meta | External Fonts | Page Errors |",
    "| :--- | :--- | :--- | :--- | :--- | :--- | :--- | :--- |",
  ];

  let totalViolations = 0;
  let totalOverflowCases = 0;
  let totalMissingViewportMeta = 0;
  let totalExternalFontRequests = 0;
  let totalPageErrors = 0;

  try {
    for (const route of ROUTES) {
      const slug = route === "/" ? "home" : route.replace(/^\/+|\/+$/g, "").replace(/\//g, "-");
      for (const vp of VIEWPORTS) {
        const context = await browser.newContext({
          viewport: { width: vp.width, height: vp.height },
          isMobile: vp.isMobile,
          hasTouch: vp.hasTouch,
        });
        const page = await context.newPage();
        const externalFonts = [];
        const pageErrors = [];

        page.on("request", (req) => {
          const url = req.url();
          if (/fonts\.googleapis\.com|fonts\.gstatic\.com/i.test(url)) {
            externalFonts.push(url);
          }
        });
        page.on("pageerror", (err) => {
          pageErrors.push(err.message);
        });

        await page.goto(`${baseUrl}${route}`, { waitUntil: "networkidle" });
        const shotName = `${slug}-${vp.name}.png`;
        const shotPath = path.join(SHOTS_DIR, shotName);
        await page.screenshot({ path: shotPath, fullPage: true });

        const layoutMetrics = await page.evaluate(() => {
          const viewportMeta = document
            .querySelector('meta[name="viewport"]')
            ?.getAttribute("content");
          const hasValidViewportMeta = Boolean(
            viewportMeta && /width\s*=\s*device-width/i.test(viewportMeta)
          );
          const overflowPx = Math.max(0, document.documentElement.scrollWidth - window.innerWidth);
          return { overflowPx, hasValidViewportMeta };
        });

        const axeResults = await new AxeBuilder({ page })
          .withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"])
          .analyze();

        const violations = axeResults.violations.length;
        totalViolations += violations;
        totalExternalFontRequests += externalFonts.length;
        totalPageErrors += pageErrors.length;
        if (layoutMetrics.overflowPx > 0) {
          totalOverflowCases += 1;
        }
        if (!layoutMetrics.hasValidViewportMeta) {
          totalMissingViewportMeta += 1;
        }

        if (violations > 0) {
          console.error(`WCAG violations on ${route} (${vp.name}):`);
          for (const v of axeResults.violations) {
            console.error(`  - [${v.impact}] ${v.id}: ${v.help} (${v.nodes.length} nodes)`);
          }
        }
        if (layoutMetrics.overflowPx > 0) {
          console.error(
            `Mobile/Layout violation: horizontal overflow of ${layoutMetrics.overflowPx}px on ${route} (${vp.name})`
          );
        }
        if (!layoutMetrics.hasValidViewportMeta) {
          console.error(`Mobile violation: missing width=device-width viewport meta on ${route}`);
        }
        if (externalFonts.length > 0) {
          console.error(
            `DSGVO violation: external font requests on ${route}: ${externalFonts.join(", ")}`
          );
        }
        if (pageErrors.length > 0) {
          console.error(`Runtime pageerror on ${route} (${vp.name}): ${pageErrors.join("; ")}`);
        }

        summaryLines.push(
          `| \`${route}\` | \`${vp.width}px\` | \`test-results/shots/${shotName}\` | ${violations} | ${layoutMetrics.overflowPx}px | ${layoutMetrics.hasValidViewportMeta ? "ok" : "missing"} | ${externalFonts.length} | ${pageErrors.length} |`
        );
        await context.close();
      }
    }
  } finally {
    await browser.close();
    server.close();
  }

  fs.writeFileSync(path.join(SHOTS_DIR, "summary.md"), summaryLines.join("\n") + "\n", "utf-8");
  console.log(`Saved UI verification summary to test-results/shots/summary.md`);

  if (
    totalViolations > 0 ||
    totalOverflowCases > 0 ||
    totalMissingViewportMeta > 0 ||
    totalExternalFontRequests > 0 ||
    totalPageErrors > 0
  ) {
    process.exit(1);
  }
  console.log(
    "OK: All routes passed Playwright 1440px/390px (isMobile/hasTouch), 0px horizontal overflow, viewport meta, WCAG 2.1 AA, zero-CDN font, and zero-pageerror checks."
  );
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});
