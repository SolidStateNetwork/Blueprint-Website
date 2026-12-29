#!/usr/bin/env node
/**
 * Opt-in pre-launch readiness check (`npm run check:launch`).
 * Not run in template CI (where neutral placeholders are expected); run this in
 * a cloned project before deploying to production to ensure all template
 * placeholders, starter instructions, default icons, and Sie/Du mix-ups are gone.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const ROOT_TARGET_FILES = ["astro.config.mjs", "public/favicon.svg", "public/robots.txt"];
const SRC_SCAN_EXTS = new Set([".astro", ".tsx", ".ts", ".jsx", ".js", ".json", ".md", ".mdx"]);

const PLACEHOLDER_PATTERNS = [
  { re: /\bexample\.com\b/i, reason: "Contains placeholder domain/email 'example.com'" },
  {
    re: /\[(?:Firmenname|Straße|PLZ|Vertretungsberechtigte|Telefonnummer|USt-IdNr|Antwort|Platzhalter|Client|TODO|TBD)[^\]]*\]/i,
    reason: "Contains unreplaced bracketed company/legal/content placeholder '[...]'",
  },
  {
    re: /Ersetzen Sie diesen Einleitungstext|Ersetze diesen Einleitungstext|Bitte alle Platzhalter vor dem Go-Live|Vor dem Go-Live juristisch prüfen|Platzhalterbereich für Unternehmensprofil|Kurze, präzise Beschreibung der (?:ersten|zweiten|dritten) Kernleistung/,
    reason: "Contains template starter instruction copy meant to be replaced before launch",
  },
  {
    re: /blueprint-template-default-favicon/,
    reason:
      "Contains unreplaced default template favicon (run `npm run kickoff` or replace public/favicon.svg)",
  },
];

const INFORMAL_DU_RE =
  /\b(?:du|dich|dir|dein|deine|deinem|deinen|deiner|deines|euch|euer|eure|eurem|euren|eurer)\b/i;
const FORMAL_SIE_RE = /(?<=[A-Za-zÄÖÜäöüß0-9,]\s)(?:Sie|Ihnen|Ihr|Ihre|Ihrem|Ihren|Ihrer|Ihres)\b/;

function walkFiles(dir, predicate, out = []) {
  if (!fs.existsSync(dir)) return out;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      walkFiles(fullPath, predicate, out);
    } else if (entry.isFile() && predicate(fullPath)) {
      out.push(fullPath);
    }
  }
  return out;
}

function preserveNewlines(match) {
  return match.replace(/[^\n]/g, " ");
}

function stripMarkupToProse(source, stripFrontmatter = false) {
  let clean = source;
  if (stripFrontmatter) {
    clean = clean.replace(/^---[\s\S]*?---/, preserveNewlines);
  }
  return clean
    .replace(/<!--[\s\S]*?-->/g, preserveNewlines)
    .replace(/<script[\s\S]*?<\/script>/gi, preserveNewlines)
    .replace(/<style[\s\S]*?<\/style>/gi, preserveNewlines)
    .replace(/<[^>]+>/g, preserveNewlines);
}

function readSiteRegisterConfig() {
  const siteTsPath = path.join(ROOT, "src", "config", "site.ts");
  if (!fs.existsSync(siteTsPath)) return { register: "Sie", brandName: "" };
  const text = fs.readFileSync(siteTsPath, "utf8");
  const regMatch = text.match(/addressRegister:\s*"(Sie|Du)"/);
  const brandMatch = text.match(/brandName:\s*"([^"]*)"/);
  const brandName = brandMatch?.[1] && !brandMatch[1].startsWith("[") ? brandMatch[1] : "";
  return { register: regMatch?.[1] ?? "Sie", brandName };
}

function checkProseRegister(rel, prose, register, brandName, findings) {
  const activeRe = register === "Sie" ? INFORMAL_DU_RE : FORMAL_SIE_RE;
  const label =
    register === "Sie"
      ? "Informal 'Du' pronoun found while addressRegister is 'Sie'"
      : "Formal 'Sie/Ihr' pronoun found while addressRegister is 'Du'";

  prose.split("\n").forEach((rawLine, idx) => {
    const line = brandName ? rawLine.split(brandName).join(" ") : rawLine;
    const match = line.match(activeRe);
    if (match) {
      findings.push(`${rel}:${idx + 1} - ${label} ('${match[0]}')`);
    }
  });
}

function auditSalutationRegister(findings) {
  const { register, brandName } = readSiteRegisterConfig();

  const pageFiles = walkFiles(path.join(ROOT, "src", "pages"), (f) =>
    /\.(astro|md|mdx)$/.test(f.toLowerCase())
  );
  for (const filePath of pageFiles) {
    const rel = path.relative(ROOT, filePath).split(path.sep).join("/");
    if (
      rel.startsWith("src/pages/en/") ||
      /\/(impressum|datenschutz)\.(astro|md|mdx)$/i.test(rel)
    ) {
      continue;
    }
    const prose = stripMarkupToProse(fs.readFileSync(filePath, "utf8"), true);
    checkProseRegister(rel, prose, register, brandName, findings);
  }

  const faqPath = path.join(ROOT, "src", "data", "faq.json");
  if (fs.existsSync(faqPath)) {
    try {
      const entries = JSON.parse(fs.readFileSync(faqPath, "utf8"));
      if (Array.isArray(entries)) {
        entries.forEach((item, idx) => {
          if (item?.locale && item.locale !== "de-DE") return;
          const combined = `${item?.question ?? ""} ${item?.answer ?? ""}`;
          checkProseRegister(`src/data/faq.json[${idx}]`, combined, register, brandName, findings);
        });
      }
    } catch {
      findings.push("src/data/faq.json - Invalid JSON");
    }
  }

  const distDir = path.join(ROOT, "dist");
  if (fs.existsSync(distDir)) {
    const htmlFiles = walkFiles(distDir, (f) => f.toLowerCase().endsWith(".html"));
    for (const filePath of htmlFiles) {
      const rel = path.relative(ROOT, filePath).split(path.sep).join("/");
      if (rel.startsWith("dist/en/") || /\/(impressum|datenschutz)(\/|\.html$)/i.test(rel)) {
        continue;
      }
      const prose = stripMarkupToProse(fs.readFileSync(filePath, "utf8"), false);
      checkProseRegister(rel, prose, register, brandName, findings);
    }
  }
}

function main() {
  const findings = [];
  const srcFiles = walkFiles(path.join(ROOT, "src"), (f) =>
    SRC_SCAN_EXTS.has(path.extname(f).toLowerCase())
  ).map((f) => path.relative(ROOT, f).split(path.sep).join("/"));

  const targets = [...ROOT_TARGET_FILES, ...srcFiles];

  for (const rel of targets) {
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

  auditSalutationRegister(findings);

  if (findings.length > 0) {
    console.error("LAUNCH READINESS FAILED: Pre-launch findings detected:");
    for (const item of findings) {
      console.error(`  - ${item}`);
    }
    process.exit(1);
  }

  console.log(
    "OK: Zero template placeholders, example.com references, or Sie/Du salutation conflicts found. Ready for launch."
  );
}

main();
