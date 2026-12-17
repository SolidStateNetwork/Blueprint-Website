#!/usr/bin/env node
/**
 * Verify that every skill directory in .agents/skills/<name>/ has valid frontmatter,
 * LF line endings, <= 24 KB SKILL.md size, and deterministic Merkle SHA-256 parity
 * with skills-lock.json across all files in each skill directory.
 */

import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..", "..");
const SKILLS_DIR = path.join(ROOT, ".agents", "skills");
const LOCK_FILE = path.join(ROOT, "skills-lock.json");
const MAX_SKILL_MD_BYTES = 24 * 1024;
const IGNORED_NAMES = new Set([".DS_Store", "Thumbs.db"]);
const TEXT_EXTS = new Set([".md", ".json", ".mjs", ".js", ".ts", ".css", ".txt", ".yml", ".yaml"]);

function iterSkillFiles(skillDir) {
  const results = [];
  function walk(currentDir) {
    const entries = fs.readdirSync(currentDir, { withFileTypes: true });
    for (const entry of entries) {
      if (IGNORED_NAMES.has(entry.name)) continue;
      const fullPath = path.join(currentDir, entry.name);
      if (entry.isDirectory()) {
        walk(fullPath);
      } else if (entry.isFile()) {
        results.push(fullPath);
      }
    }
  }
  walk(skillDir);
  return results.sort((a, b) => {
    const relA = path.relative(skillDir, a).split(path.sep).join("/");
    const relB = path.relative(skillDir, b).split(path.sep).join("/");
    return relA.localeCompare(relB);
  });
}

function validateAndHashSkill(skillName, skillDir, errors) {
  const skillMdPath = path.join(skillDir, "SKILL.md");
  if (!fs.existsSync(skillMdPath)) {
    errors.push(`Missing SKILL.md in .agents/skills/${skillName}/`);
    return null;
  }

  const mdBytes = fs.readFileSync(skillMdPath);
  if (mdBytes.byteLength > MAX_SKILL_MD_BYTES) {
    errors.push(
      `.agents/skills/${skillName}/SKILL.md exceeds 24 KB budget (${mdBytes.byteLength} bytes).`
    );
  }

  const mdText = mdBytes.toString("utf8");
  const fmMatch = mdText.match(/^---\n([\s\S]*?)\n---\n/);
  if (!fmMatch) {
    errors.push(`.agents/skills/${skillName}/SKILL.md is missing valid LF YAML frontmatter.`);
  } else {
    const frontmatter = fmMatch[1] ?? "";
    const nameMatch = frontmatter.match(/^name:\s*(.+)$/m);
    const descMatch = frontmatter.match(/^description:\s*(.+)$/m);
    const declaredName = nameMatch?.[1]?.trim().replace(/^["']|["']$/g, "");
    if (declaredName !== skillName) {
      errors.push(
        `.agents/skills/${skillName}/SKILL.md frontmatter name '${declaredName ?? "missing"}' must match directory name '${skillName}'.`
      );
    }
    if (!descMatch?.[1]?.trim()) {
      errors.push(`.agents/skills/${skillName}/SKILL.md frontmatter is missing a description.`);
    }
  }

  const hash = crypto.createHash("sha256");
  for (const filePath of iterSkillFiles(skillDir)) {
    const relPosix = path.relative(skillDir, filePath).split(path.sep).join("/");
    const raw = fs.readFileSync(filePath);
    if (TEXT_EXTS.has(path.extname(filePath).toLowerCase()) && raw.includes(0x0d)) {
      errors.push(
        `CRLF line endings found in .agents/skills/${skillName}/${relPosix}; LF required.`
      );
    }
    hash.update(`${relPosix}\0`, "utf8");
    hash.update(raw);
    hash.update("\0", "utf8");
  }
  return hash.digest("hex");
}

function collectSkills() {
  const skills = {};
  const errors = [];
  if (!fs.existsSync(SKILLS_DIR)) {
    errors.push("Missing .agents/skills/ directory.");
    return { skills, errors };
  }

  const dirs = fs
    .readdirSync(SKILLS_DIR, { withFileTypes: true })
    .filter((entry) => entry.isDirectory())
    .map((entry) => entry.name)
    .sort((a, b) => a.localeCompare(b));

  for (const name of dirs) {
    const digest = validateAndHashSkill(name, path.join(SKILLS_DIR, name), errors);
    if (digest) {
      skills[name] = digest;
    }
  }
  return { skills, errors };
}

function main() {
  const { skills: actual, errors } = collectSkills();
  if (errors.length > 0) {
    for (const err of errors) {
      console.error(`ERROR: ${err}`);
    }
    process.exit(1);
  }

  if (process.argv.includes("--update")) {
    const payload = `${JSON.stringify({ version: 1, skills: actual }, null, 2)}\n`;
    fs.writeFileSync(LOCK_FILE, payload, "utf8");
    console.log(`Updated skills-lock.json with ${Object.keys(actual).length} skills.`);
    return;
  }

  if (!fs.existsSync(LOCK_FILE)) {
    console.error("ERROR: skills-lock.json is missing.");
    process.exit(1);
  }

  const parsed = JSON.parse(fs.readFileSync(LOCK_FILE, "utf8"));
  const expected = parsed?.skills ?? {};
  const actualKeys = Object.keys(actual);
  const expectedKeys = Object.keys(expected);

  const missing = expectedKeys.filter((k) => !(k in actual)).sort();
  const extra = actualKeys.filter((k) => !(k in expected)).sort();
  const changed = actualKeys.filter((k) => k in expected && actual[k] !== expected[k]).sort();

  if (missing.length > 0 || extra.length > 0 || changed.length > 0) {
    console.error("ERROR: skills-lock.json is out of sync with .agents/skills/.");
    if (missing.length > 0) console.error(`  Missing skills: ${missing.join(", ")}`);
    if (extra.length > 0) console.error(`  Unlocked skills: ${extra.join(", ")}`);
    if (changed.length > 0) console.error(`  Digest mismatch: ${changed.join(", ")}`);
    console.error("  Run `node .agents/scripts/verify-skills-lock.mjs --update` to refresh.");
    process.exit(1);
  }

  console.log(`OK: skills-lock.json verified (${actualKeys.length} skills, Merkle SHA-256).`);
}

main();
