#!/usr/bin/env node
/**
 * Enforce Stage 3 Theme Normalization across src/:
 * Block default Tailwind color palette utilities (slate..rose, white, black)
 * and raw #hex / rgb() / hsl() / oklch() color literals outside src/styles/tokens.css.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SRC_DIR = path.join(ROOT, "src");
const TOKEN_SOURCE_REL = "src/styles/tokens.css";
const SCANNED_EXTS = new Set([".astro", ".tsx", ".ts", ".jsx", ".js", ".css"]);

const TAILWIND_DEFAULT_COLOR_RE =
  /(?<![A-Za-z0-9_-])(?:bg|text|border(?:-[xytrblse])?|ring(?:-offset)?|outline|fill|stroke|from|via|to|divide|accent|caret|placeholder|decoration|shadow)-(?:(?:slate|gray|zinc|neutral|stone|red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose)-(?:50|[1-9]00|950)|white|black)(?:\/[0-9]{1,3})?(?![A-Za-z0-9_-])/g;

const RAW_HEX_COLOR_RE =
  /(?<![0-9A-Za-z_$-])#(?:[0-9a-fA-F]{3}|[0-9a-fA-F]{4}|[0-9a-fA-F]{6}|[0-9a-fA-F]{8})(?![0-9A-Za-z_-])/g;

const RAW_COLOR_FN_RE = /\b(?:rgba?|hsla?|oklch|oklab|hwb)\s*\(/gi;

function iterSrcFiles(dir = SRC_DIR, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      iterSrcFiles(fullPath, out);
    } else if (entry.isFile() && SCANNED_EXTS.has(path.extname(entry.name).toLowerCase())) {
      out.push(fullPath);
    }
  }
  return out;
}

function preserveLinesMask(match) {
  return match.replace(/[^\n]/g, " ");
}

function sanitizeForColorScan(source) {
  return (
    source
      // Strip HTML and block comments while preserving exact line numbers
      .replace(/<!--[\s\S]*?-->/g, preserveLinesMask)
      .replace(/\/\*[\s\S]*?\*\//g, preserveLinesMask)
      // Mask anchor/URL attributes, SVG fragment url(#id), and HTML hex entities
      .replace(/(?:href|xlink:href|src)\s*=\s*(?:"[^"]*"|'[^']*')/gi, preserveLinesMask)
      .replace(/url\(\s*['"]?#[^)'"]+['"]?\s*\)/gi, preserveLinesMask)
      .replace(/&#x[0-9a-fA-F]{1,6};/g, preserveLinesMask)
  );
}

function scanFile(filePath, findings) {
  const rel = path.relative(ROOT, filePath).split(path.sep).join("/");
  if (rel === TOKEN_SOURCE_REL) return;

  const raw = fs.readFileSync(filePath, "utf8");
  const sanitized = sanitizeForColorScan(raw);
  const lines = sanitized.split("\n");

  lines.forEach((line, index) => {
    const lineNo = index + 1;
    const withoutLineComment = line.replace(/(^|\s)\/\/.*$/, "");

    for (const match of withoutLineComment.matchAll(TAILWIND_DEFAULT_COLOR_RE)) {
      findings.push(
        `${rel}:${lineNo} - Forbidden default Tailwind color utility '${match[0]}' (use --site-* utilities such as bg-site-*, text-site-*, border-site-*, bg-site-overlay).`
      );
    }

    for (const match of withoutLineComment.matchAll(RAW_HEX_COLOR_RE)) {
      findings.push(
        `${rel}:${lineNo} - Raw hex color literal '${match[0]}' outside ${TOKEN_SOURCE_REL} (define a semantic --site-* token instead).`
      );
    }

    for (const match of withoutLineComment.matchAll(RAW_COLOR_FN_RE)) {
      findings.push(
        `${rel}:${lineNo} - Raw CSS color function '${match[0]}...)' outside ${TOKEN_SOURCE_REL} (use --site-* tokens or var(--site-*)).`
      );
    }
  });
}

function main() {
  const findings = [];
  for (const filePath of iterSrcFiles()) {
    scanFile(filePath, findings);
  }

  if (findings.length > 0) {
    console.error("ERROR: Theme token normalization gate failed:");
    for (const item of findings) {
      console.error(`  - ${item}`);
    }
    process.exit(1);
  }

  console.log("OK: Zero raw color literals or default Tailwind color palettes outside tokens.css.");
}

main();
