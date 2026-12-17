#!/usr/bin/env node
/**
 * Opt-in pre-launch readiness check (`npm run check:launch`).
 * Not run in template CI (where neutral placeholders are expected); run this in
 * a cloned project before deploying to production to ensure all template
 * placeholders, starter instructions, and default icons have been replaced.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const TARGET_FILES = [
  "astro.config.mjs",
  "public/favicon.svg",
  "public/robots.txt",
  "src/config/site.ts",
  "src/data/faq.json",
  "src/pages/index.astro",
  "src/pages/impressum.astro",
  "src/pages/datenschutz.astro",
];

const PLACEHOLDER_PATTERNS = [
  { re: /\bexample\.com\b/i, reason: "Contains placeholder domain/email 'example.com'" },
  {
    re: /\[(?:Firmenname|Straße|PLZ|Vertretungsberechtigte|Telefonnummer|USt-IdNr|Antwort)[^\]]*\]/,
    reason: "Contains unreplaced bracketed company/legal/content placeholder '[...]'",
  },
  {
    re: /Ersetzen Sie diesen Einleitungstext|Bitte alle Platzhalter vor dem Go-Live|Vor dem Go-Live juristisch prüfen/,
    reason: "Contains template starter instruction copy meant to be replaced before launch",
  },
  {
    re: /blueprint-template-default-favicon/,
    reason:
      "Contains unreplaced default template favicon (run `npm run kickoff` or replace public/favicon.svg)",
  },
];

function main() {
  const findings = [];

  for (const rel of TARGET_FILES) {
    const fullPath = path.join(ROOT, rel);
    if (!fs.existsSync(fullPath)) {
      findings.push(`${rel}: File is missing`);
      continue;
    }
    const lines = fs.readFileSync(fullPath, "utf8").split("\n");
    lines.forEach((line, index) => {
      for (const { re, reason } of PLACEHOLDER_PATTERNS) {
        if (re.test(line)) {
          findings.push(`${rel}:${index + 1} - ${reason}`);
        }
      }
    });
  }

  if (findings.length > 0) {
    console.error("LAUNCH READINESS FAILED: Template placeholders are still present:");
    for (const item of findings) {
      console.error(`  - ${item}`);
    }
    process.exit(1);
  }

  console.log("OK: Zero template placeholders or example.com references found. Ready for launch.");
}

main();
