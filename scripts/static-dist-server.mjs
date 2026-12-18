import fs from "node:fs";
import http from "node:http";
import path from "node:path";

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

export function discoverRoutes(distDir, currentDir = distDir, out = []) {
  for (const entry of fs.readdirSync(currentDir, { withFileTypes: true })) {
    const fullPath = path.join(currentDir, entry.name);
    if (entry.isDirectory()) {
      discoverRoutes(distDir, fullPath, out);
    } else if (entry.isFile() && entry.name.endsWith(".html")) {
      const rel = path.relative(distDir, fullPath).split(path.sep).join("/");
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

export function resolveFile(distDir, urlPath) {
  const cleanPath = decodeURIComponent((urlPath.split("?")[0] ?? "/").split("#")[0] ?? "/");
  const relClean = cleanPath.replace(/^\/+/, "");
  const candidates =
    cleanPath === "/" || relClean === ""
      ? [path.join(distDir, "index.html")]
      : [
          path.join(distDir, relClean),
          path.join(distDir, `${relClean}.html`),
          path.join(distDir, relClean, "index.html"),
        ];
  for (const candidate of candidates) {
    const resolved = path.resolve(candidate);
    if (
      (resolved === distDir || resolved.startsWith(distDir + path.sep)) &&
      fs.existsSync(resolved) &&
      fs.statSync(resolved).isFile()
    ) {
      return resolved;
    }
  }
  return null;
}

export function startStaticServer(distDir) {
  return new Promise((resolve) => {
    const server = http.createServer((req, res) => {
      const target = resolveFile(distDir, req.url ?? "/");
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
