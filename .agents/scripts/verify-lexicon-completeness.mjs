#!/usr/bin/env node
/**
 * Verify template governance completeness, DSGVO self-hosted invariants,
 * LF line endings, module size budgets, and zero-secret / clean-room hygiene.
 */

import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");

const REQUIRED_FILES = [
  "AGENTS.md",
  "GEMINI.md",
  "CLAUDE.md",
  "DESIGN.md",
  "README.md",
  ".dockerignore",
  ".editorconfig",
  ".gitattributes",
  ".gitignore",
  ".nvmrc",
  "Dockerfile",
  "docker/nginx.conf",
  "skills-lock.json",
  "assets/manifest.json",
  ".agents/environment.json",
  ".agents/hooks.json",
  ".agents/scripts/verify-lexicon-completeness.mjs",
  ".agents/scripts/verify-skills-lock.mjs",
  ".agents/scripts/verify-theme-tokens.mjs",
  ".githooks/pre-commit",
  ".github/copilot-instructions.md",
  ".github/pull_request_template.md",
  "docs/BRIEF.md",
  "docs/HANDOVER.md",
  "docs/ENVIRONMENTS.md",
  "docs/REPORT_TEMPLATE.md",
  "docs/DECISIONS.md",
  "memory/PROJECT_STATE.md",
  "memory/BLACKBOX.md",
  "memory/MILESTONES.md",
  "public/_headers",
  "scripts/kickoff.mjs",
  "scripts/static-dist-server.mjs",
  "scripts/ui-verify.mjs",
  "scripts/check-launch.mjs",
  "src/components/ConsentEmbed.astro",
  "src/components/ContactSection.astro",
  "src/components/FaqSection.astro",
  "src/components/MediaStage.astro",
  "src/config/site.ts",
  "src/content.config.ts",
  "src/data/faq.json",
  "src/layouts/BaseLayout.astro",
  "src/pages/index.astro",
  "src/pages/impressum.astro",
  "src/pages/datenschutz.astro",
  "src/pages/404.astro",
  "src/styles/tokens.css",
];

const FORBIDDEN_EXTERNAL_FONT_RE = /https?:\/\/(fonts\.googleapis\.com|fonts\.gstatic\.com)/i;
const SECRET_RE =
  /(ghp_[A-Za-z0-9]{20,}|sk_live_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|BEGIN (?:RSA |EC |OPENSSH )?PRIVATE KEY|HIGGSFIELD_API_KEY=\S+)/;
const WORKSTATION_PATH_RE =
  /(?:[A-Za-z]:\\Users\\|\/Users\/[A-Za-z0-9._-]+\/|\/home\/[A-Za-z0-9._-]+\/)/;

const TEXT_EXTS = new Set([
  ".md",
  ".ts",
  ".tsx",
  ".astro",
  ".css",
  ".mjs",
  ".js",
  ".json",
  ".yml",
  ".yaml",
  ".conf",
  ".txt",
  ".svg",
]);
const TEXT_BASENAMES = new Set([
  "Dockerfile",
  "pre-commit",
  "_headers",
  ".dockerignore",
  ".editorconfig",
  ".gitattributes",
  ".gitignore",
  ".nvmrc",
  ".prettierrc",
  ".prettierignore",
]);
const SKIP_DIRS = new Set([
  ".git",
  "node_modules",
  "dist",
  ".astro",
  "test-results",
  "playwright-report",
  "blob-report",
]);

function iterRepoFiles(dir = ROOT, out = []) {
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (SKIP_DIRS.has(entry.name)) continue;
    const fullPath = path.join(dir, entry.name);
    if (entry.isDirectory()) {
      iterRepoFiles(fullPath, out);
    } else if (entry.isFile()) {
      out.push(fullPath);
    }
  }
  return out;
}

function isTextFile(filePath) {
  const ext = path.extname(filePath).toLowerCase();
  return TEXT_EXTS.has(ext) || TEXT_BASENAMES.has(path.basename(filePath));
}

function validateAssetManifest(manifestPath, errors) {
  let data;
  try {
    data = JSON.parse(fs.readFileSync(manifestPath, "utf8"));
  } catch (err) {
    errors.push(`Invalid JSON in assets/manifest.json: ${err.message}`);
    return;
  }

  if (typeof data?.project !== "string" || !data.project.trim()) {
    errors.push("assets/manifest.json must declare a non-empty 'project' string.");
  }
  if (typeof data?.provider !== "string" || !data.provider.trim()) {
    errors.push("assets/manifest.json must declare a non-empty 'provider' string.");
  }
  if (
    typeof data?.totalCreditsSpent !== "number" ||
    !Number.isFinite(data.totalCreditsSpent) ||
    data.totalCreditsSpent < 0
  ) {
    errors.push("assets/manifest.json 'totalCreditsSpent' must be a finite number >= 0.");
  }
  if (!Array.isArray(data?.assets)) {
    errors.push("assets/manifest.json must contain an 'assets' array.");
    return;
  }

  const requiredStrings = [
    "id",
    "slot",
    "model",
    "prompt",
    "format",
    "resolution",
    "outputPath",
    "createdAt",
  ];
  const seenIds = new Set();
  let creditSum = 0;

  data.assets.forEach((item, idx) => {
    const label = `assets/manifest.json assets[${idx}]`;
    for (const key of requiredStrings) {
      if (typeof item?.[key] !== "string" || !item[key].trim()) {
        errors.push(`${label} is missing non-empty string '${key}'.`);
      }
    }
    if (typeof item?.id === "string") {
      if (seenIds.has(item.id)) errors.push(`${label} has duplicate id '${item.id}'.`);
      seenIds.add(item.id);
    }
    if (!Array.isArray(item?.references) || !item.references.every((r) => typeof r === "string")) {
      errors.push(`${label} 'references' must be an array of strings.`);
    }
    if (typeof item?.credits !== "number" || !Number.isFinite(item.credits) || item.credits < 0) {
      errors.push(`${label} 'credits' must be a finite number >= 0.`);
    } else {
      creditSum += item.credits;
    }
    if (typeof item?.outputPath === "string" && item.outputPath.trim()) {
      const outPosix = item.outputPath.replace(/\\/g, "/");
      if (
        outPosix.includes("..") ||
        !(outPosix.startsWith("src/assets/") || outPosix.startsWith("public/"))
      ) {
        errors.push(`${label} 'outputPath' must reside inside 'src/assets/' or 'public/'.`);
      } else if (!fs.existsSync(path.join(ROOT, outPosix))) {
        errors.push(`${label} 'outputPath' file does not exist on disk: ${outPosix}`);
      }
    }
  });

  if (
    typeof data?.totalCreditsSpent === "number" &&
    Math.abs(data.totalCreditsSpent - creditSum) > 1e-6
  ) {
    errors.push(
      `assets/manifest.json 'totalCreditsSpent' (${data.totalCreditsSpent}) does not match summed asset credits (${creditSum}).`
    );
  }
}

function main() {
  const errors = [];

  for (const rel of REQUIRED_FILES) {
    const target = path.join(ROOT, rel);
    if (!fs.existsSync(target) || !fs.statSync(target).isFile()) {
      errors.push(`Missing required governance/template file: ${rel}`);
    }
  }

  const manifestPath = path.join(ROOT, "assets", "manifest.json");
  if (fs.existsSync(manifestPath)) {
    validateAssetManifest(manifestPath, errors);
  }

  const blackboxPath = path.join(ROOT, "memory", "BLACKBOX.md");
  if (fs.existsSync(blackboxPath)) {
    const lines = fs.readFileSync(blackboxPath, "utf8").split("\n");
    if (lines.length > 650) {
      errors.push(`memory/BLACKBOX.md exceeds 650 lines (${lines.length}); rotate old entries.`);
    }
    if (!lines.some((line) => line.startsWith("## [BB-"))) {
      errors.push("memory/BLACKBOX.md must contain at least one [BB-XXX] entry.");
    }
  }

  for (const filePath of iterRepoFiles()) {
    if (!isTextFile(filePath)) continue;
    const rel = path.relative(ROOT, filePath).split(path.sep).join("/");
    const raw = fs.readFileSync(filePath);

    if (raw.includes(0x0d)) {
      errors.push(`CRLF line endings found in ${rel}; LF is required.`);
    }

    const text = raw.toString("utf8");
    const lineCount = text.endsWith("\n")
      ? text.slice(0, -1).split("\n").length
      : text.split("\n").length;

    if (
      (rel.startsWith("src/") || rel.startsWith("public/")) &&
      FORBIDDEN_EXTERNAL_FONT_RE.test(text)
    ) {
      errors.push(`External Google Fonts CDN reference forbidden (DSGVO): ${rel}`);
    }

    if (
      rel !== ".agents/scripts/verify-lexicon-completeness.mjs" &&
      rel !== ".githooks/pre-commit"
    ) {
      if (SECRET_RE.test(text)) {
        errors.push(`Potential secret detected in ${rel}`);
      }
      if (WORKSTATION_PATH_RE.test(text)) {
        errors.push(`Local workstation path detected in ${rel}; keep template device-agnostic.`);
      }
    }

    if (rel.startsWith("src/") && /\.(ts|tsx|astro)$/.test(rel) && lineCount > 500) {
      errors.push(`Module exceeds 500-line budget (${lineCount}): ${rel}`);
    }

    if (
      (rel.startsWith("scripts/") || rel.startsWith(".agents/scripts/")) &&
      /\.(mjs|js)$/.test(rel) &&
      lineCount > 300
    ) {
      errors.push(`Script exceeds 300-line budget (${lineCount}): ${rel}`);
    }
  }

  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`ERROR: ${err}`);
    }
    process.exit(1);
  }

  console.log("OK: Lexicon, DSGVO invariants, LF endings, budgets, and clean-room checks passed.");
}

main();
