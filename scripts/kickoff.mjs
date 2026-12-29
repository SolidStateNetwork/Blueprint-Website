#!/usr/bin/env node
/**
 * One-command project initializer for newly cloned Blueprint: Website repositories.
 * Synchronizes brand name, domain, salutation register (Sie/Du), robots/sitemap origin,
 * asset manifest slug, local git hooks, and resets project memory to a clean [BB-001].
 */

import { execFileSync } from "node:child_process";
import fs from "node:fs";
import path from "node:path";
import readline from "node:readline/promises";
import { fileURLToPath } from "node:url";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, "..");

const USAGE = `Usage:
  npm run kickoff -- --name "Muster GmbH" --domain "https://muster.de" [--register Sie|Du] [--email kontakt@muster.de] [--slug muster-gmbh] [--mark MG] [--dry-run]

Options:
  --name       Brand or company display name (prompted if interactive TTY)
  --domain     Production origin URL (e.g. https://muster.de)
  --register   German salutation register: Sie (default) or Du
  --email      Contact email address (default: kontakt@<domain-host>)
  --slug       Package/project slug (default: kebab-case from --name)
  --mark       2-3 character header monogram (default: initials from --name)
  --dry-run    Preview all planned updates without modifying files
  --help, -h   Show this help message
`;

function parseArgs(argv) {
  const opts = { dryRun: false, help: false };
  for (let i = 0; i < argv.length; i += 1) {
    const arg = argv[i];
    if (arg === "--help" || arg === "-h") opts.help = true;
    else if (arg === "--dry-run") opts.dryRun = true;
    else if (arg === "--name") opts.name = argv[++i];
    else if (arg === "--domain") opts.domain = argv[++i];
    else if (arg === "--register") opts.register = argv[++i];
    else if (arg === "--email") opts.email = argv[++i];
    else if (arg === "--slug") opts.slug = argv[++i];
    else if (arg === "--mark") opts.mark = argv[++i];
  }
  return opts;
}

function toSlug(input) {
  return (
    input
      .toLowerCase()
      .replace(/ä/g, "ae")
      .replace(/ö/g, "oe")
      .replace(/ü/g, "ue")
      .replace(/ß/g, "ss")
      .replace(/[^a-z0-9]+/g, "-")
      .replace(/^-+|-+$/g, "") || "client-website"
  );
}

function toMark(input) {
  const words = input.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) {
    return `${words[0][0] ?? ""}${words[1][0] ?? ""}`.toUpperCase();
  }
  return (words[0] ?? "CW").slice(0, 2).toUpperCase();
}

function normalizeDomain(raw) {
  const trimmed = raw.trim().replace(/\/+$/, "");
  const withScheme = /^https?:\/\//i.test(trimmed) ? trimmed : `https://${trimmed}`;
  const parsed = new URL(withScheme);
  return `${parsed.protocol}//${parsed.host}`;
}

function escapeTs(value) {
  return value.replace(/\\/g, "\\\\").replace(/"/g, '\\"');
}

function writeLf(relPath, content, dryRun) {
  // Never modify, delete, or overwrite .ai/01-architecture.md .. .ai/05-patterns.md shells.
  if (relPath.replace(/\\/g, "/").startsWith(".ai/")) {
    throw new Error(`Refusing to overwrite protected .ai/ template file: ${relPath}`);
  }
  const normalized = `${content.replace(/\r\n/g, "\n").replace(/\n+$/, "")}\n`;
  if (!dryRun) {
    fs.writeFileSync(path.join(ROOT, relPath), normalized, "utf8");
  }
}

async function resolveOptions(opts) {
  let { name, domain, register } = opts;
  if ((!name || !domain) && process.stdin.isTTY && process.stdout.isTTY) {
    const rl = readline.createInterface({ input: process.stdin, output: process.stdout });
    try {
      if (!name) name = (await rl.question("Brand / Company Name: ")).trim();
      if (!domain) domain = (await rl.question("Production Domain (https://...): ")).trim();
      if (!register) {
        const ans = (await rl.question("German Address Register [Sie/Du] (default: Sie): ")).trim();
        register = ans || "Sie";
      }
    } finally {
      rl.close();
    }
  }

  if (!name?.trim()) {
    throw new Error('Missing --name. Pass --name "Company" or run interactively.');
  }
  if (!domain?.trim()) {
    throw new Error('Missing --domain. Pass --domain "https://domain.tld" or run interactively.');
  }

  const normalizedDomain = normalizeDomain(domain);
  const host = new URL(normalizedDomain).hostname.replace(/^www\./i, "");
  const resolvedRegister = register ?? "Sie";
  if (resolvedRegister !== "Sie" && resolvedRegister !== "Du") {
    throw new Error(`Invalid --register '${resolvedRegister}'. Expected 'Sie' or 'Du'.`);
  }

  return {
    name: name.trim(),
    domain: normalizedDomain,
    register: resolvedRegister,
    email: (opts.email ?? `kontakt@${host}`).trim(),
    slug: (opts.slug ?? toSlug(name)).trim(),
    mark: (opts.mark ?? toMark(name)).trim().slice(0, 3).toUpperCase(),
    dryRun: opts.dryRun,
  };
}

async function main() {
  const parsed = parseArgs(process.argv.slice(2));
  if (parsed.help) {
    console.log(USAGE);
    return;
  }

  const cfg = await resolveOptions(parsed);
  const today = new Date().toISOString().slice(0, 10);

  if (!cfg.dryRun && fs.existsSync(path.join(ROOT, ".git"))) {
    try {
      execFileSync("git", ["config", "core.hooksPath", ".githooks"], {
        cwd: ROOT,
        stdio: "ignore",
      });
    } catch {
      // Ignore if git binary is unavailable in restricted environments
    }
  }

  const pkg = JSON.parse(fs.readFileSync(path.join(ROOT, "package.json"), "utf8"));
  pkg.name = cfg.slug;
  pkg.description = `${cfg.name} — static Astro website`;
  writeLf("package.json", JSON.stringify(pkg, null, 2), cfg.dryRun);

  const astroCfg = fs
    .readFileSync(path.join(ROOT, "astro.config.mjs"), "utf8")
    .replace(/site:\s*"[^"]*"/, `site: "${escapeTs(cfg.domain)}"`);
  writeLf("astro.config.mjs", astroCfg, cfg.dryRun);

  writeLf(
    "public/robots.txt",
    `User-agent: *\nAllow: /\nSitemap: ${cfg.domain}/sitemap-index.xml`,
    cfg.dryRun
  );

  const safeXmlMark = cfg.mark.replace(/[<>&"']/g, "");
  writeLf(
    "public/favicon.svg",
    `<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 32 32">\n  <rect width="32" height="32" rx="8" fill="#121212" />\n  <text x="16" y="21" text-anchor="middle" font-family="system-ui, -apple-system, sans-serif" font-size="13" font-weight="700" fill="#ffffff">${safeXmlMark}</text>\n</svg>`,
    cfg.dryRun
  );

  const manifest = JSON.parse(fs.readFileSync(path.join(ROOT, "assets", "manifest.json"), "utf8"));
  manifest.project = cfg.slug;
  manifest.totalCreditsSpent = 0;
  manifest.assets = [];
  writeLf("assets/manifest.json", JSON.stringify(manifest, null, 2), cfg.dryRun);

  const tagline =
    cfg.register === "Du"
      ? "Klare Lösungen für deine Kundinnen und Kunden."
      : "Klare Lösungen für Ihre Kundinnen und Kunden.";
  const siteTs = fs
    .readFileSync(path.join(ROOT, "src", "config", "site.ts"), "utf8")
    .replace(/brandName:\s*"[^"]*"/, `brandName: "${escapeTs(cfg.name)}"`)
    .replace(/brandMark:\s*"[^"]*"/, `brandMark: "${escapeTs(cfg.mark)}"`)
    .replace(/tagline:\s*"[^"]*"/, `tagline: "${escapeTs(tagline)}"`)
    .replace(
      /defaultDescription:\s*\n?\s*"[^"]*"/,
      `defaultDescription:\n    "Offizielle Website von ${escapeTs(cfg.name)} – schnell, barrierefrei und DSGVO-konform."`
    )
    .replace(/addressRegister:\s*"(?:Sie|Du)"/, `addressRegister: "${cfg.register}"`)
    .replace(/domain:\s*"[^"]*"/, `domain: "${escapeTs(cfg.domain)}"`)
    .replace(/contactEmail:\s*"[^"]*"/, `contactEmail: "${escapeTs(cfg.email)}"`)
    .replace(/companyName:\s*"[^"]*"/, `companyName: "${escapeTs(cfg.name)}"`);
  writeLf("src/config/site.ts", siteTs, cfg.dryRun);

  const faqStarter = [
    {
      id: "ablauf",
      question: "Wie läuft die Zusammenarbeit typischerweise ab?",
      answer:
        cfg.register === "Du"
          ? "[Antwort vor Go-Live anpassen] Beschreibe hier in zwei bis drei klaren Sätzen die ersten Schritte von der Anfrage bis zum Ergebnis."
          : "[Antwort vor Go-Live anpassen] Beschreiben Sie hier in zwei bis drei klaren Sätzen die ersten Schritte von der Anfrage bis zum Ergebnis.",
      order: 1,
      locale: "de-DE",
    },
    {
      id: "zeitrahmen",
      question: "Mit welchem Zeitrahmen sollten wir planen?",
      answer:
        cfg.register === "Du"
          ? "[Antwort vor Go-Live anpassen] Nenne hier realistische Durchlaufzeiten oder Reaktionszeiten für deine Kundinnen und Kunden."
          : "[Antwort vor Go-Live anpassen] Nennen Sie hier realistische Durchlaufzeiten oder Reaktionszeiten für Ihre Kundinnen und Kunden.",
      order: 2,
      locale: "de-DE",
    },
  ];
  writeLf("src/data/faq.json", JSON.stringify(faqStarter, null, 2), cfg.dryRun);

  const brief = fs
    .readFileSync(path.join(ROOT, "docs", "BRIEF.md"), "utf8")
    .replace(
      /- \*\*Client \/ Project Name:\*\* `.+`/,
      `- **Client / Project Name:** \`${cfg.name}\``
    )
    .replace(/- \*\*Production Domain:\*\* `.+`/, `- **Production Domain:** \`${cfg.domain}\``)
    .replace(
      /- \*\*German Address Register:\*\* `(?:Sie|Du)`/,
      `- **German Address Register:** \`${cfg.register}\``
    );
  writeLf("docs/BRIEF.md", brief, cfg.dryRun);

  writeLf(
    "memory/PROJECT_STATE.md",
    `# Project State (\`memory/PROJECT_STATE.md\`)

- **Project Slug:** \`${cfg.slug}\`
- **Display Name:** ${cfg.name}
- **Production Domain:** \`${cfg.domain}\` (\`addressRegister: "${cfg.register}"\`)
- **Stack:** Astro 7 (\`output: "static"\`), React 19 Islands, Tailwind CSS v4 (\`@theme inline\` over \`--site-*\`), TypeScript strict, self-hosted fonts
- **Asset Pipeline:** Higgsfield MCP / CLI + Nano Banana 3 (\`assets/manifest.json\`)
- **Last Verified:** ${today} (\`[BB-001]\`)`,
    cfg.dryRun
  );

  writeLf(
    "memory/MILESTONES.md",
    `# Milestones (\`memory/MILESTONES.md\`)

## Website Delivery Checklist

- [x] Initialize repository metadata via \`npm run kickoff\` (\`${cfg.name}\`, \`${cfg.domain}\`, \`${cfg.register}\`)
- [ ] Complete \`docs/BRIEF.md\` and define custom brand tokens in \`DESIGN.md\` & \`src/styles/tokens.css\`
- [ ] Approve Higgsfield credit budget and generate initial \`1K\`/\`2K\` Nano Banana 3 assets
- [ ] Build pages and interactive React 19 islands using \`--site-*\` tokens
- [ ] Replace all remaining legal placeholders (\`npm run check:launch\` passes)
- [ ] Pass \`npm run verify:all\` and \`npm run ui:verify\` (0 WCAG 2.1 AA violations)
- [ ] Deliver production build (\`docs/HANDOVER.md\`)`,
    cfg.dryRun
  );

  writeLf(
    "memory/BLACKBOX.md",
    `# Engineering Blackbox (\`memory/BLACKBOX.md\`)

Append-only engineering log (newest entry first). Keep file \`<= 650\` lines; rotate older entries to \`memory/archive/\` when exceeded.

---

## [BB-001] ${today} — Project Kickoff (${cfg.name})

- **Scope:** Initialized client project \`${cfg.slug}\` (\`${cfg.domain}\`, salutation register \`${cfg.register}\`) from \`Blueprint: Website\` via \`npm run kickoff\`.
- **Next Steps:** Complete \`docs/BRIEF.md\`, define custom brand palette and typography in \`DESIGN.md\` + \`src/styles/tokens.css\`, and replace remaining legal address placeholders before \`npm run check:launch\`.`,
    cfg.dryRun
  );

  const prefix = cfg.dryRun ? "[DRY-RUN] Would initialize" : "OK: Initialized";
  console.log(
    `${prefix} '${cfg.name}' (slug: ${cfg.slug}, mark: ${cfg.mark}, domain: ${cfg.domain}, register: ${cfg.register}, email: ${cfg.email}).`
  );
}

main().catch((err) => {
  console.error(`ERROR: ${err.message}`);
  process.exit(1);
});
