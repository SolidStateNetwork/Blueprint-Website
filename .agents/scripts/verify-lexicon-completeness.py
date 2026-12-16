#!/usr/bin/env python3
"""Verify governance completeness, DSGVO self-hosted invariants, LF endings, and clean-room rules."""

from __future__ import annotations

import json
import re
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]

REQUIRED_FILES = [
    "AGENTS.md",
    "GEMINI.md",
    "CLAUDE.md",
    "DESIGN.md",
    "README.md",
    "Dockerfile",
    "docker/nginx.conf",
    "skills-lock.json",
    "assets/manifest.json",
    ".githooks/pre-commit",
    "docs/BRIEF.md",
    "docs/HANDOVER.md",
    "docs/ENVIRONMENTS.md",
    "docs/REPORT_TEMPLATE.md",
    "docs/DECISIONS.md",
    "memory/PROJECT_STATE.md",
    "memory/BLACKBOX.md",
    "memory/MILESTONES.md",
    "src/pages/index.astro",
    "src/pages/impressum.astro",
    "src/pages/datenschutz.astro",
    "src/pages/404.astro",
    "src/styles/tokens.css",
]

FORBIDDEN_EXTERNAL_FONT_RE = re.compile(
    r"https?://(fonts\.googleapis\.com|fonts\.gstatic\.com)", re.IGNORECASE
)
SECRET_RE = re.compile(
    r"(ghp_[A-Za-z0-9]{20,}|sk_live_[A-Za-z0-9]{16,}|AKIA[0-9A-Z]{16}|BEGIN (RSA |EC |OPENSSH )?PRIVATE KEY)"
)
TEXT_EXTS = {".md", ".ts", ".tsx", ".astro", ".css", ".mjs", ".js", ".json", ".py", ".yml", ".yaml"}
SKIP_DIRS = {".git", "node_modules", "dist", ".astro", "test-results", "playwright-report"}


def iter_repo_files() -> list[Path]:
    files: list[Path] = []
    for path in ROOT.rglob("*"):
        if any(part in SKIP_DIRS for part in path.parts):
            continue
        if path.is_file():
            files.append(path)
    return files


def main() -> int:
    errors: list[str] = []

    for rel in REQUIRED_FILES:
        if not (ROOT / rel).is_file():
            errors.append(f"Missing required governance/template file: {rel}")

    manifest_path = ROOT / "assets" / "manifest.json"
    if manifest_path.is_file():
        try:
            data = json.loads(manifest_path.read_text(encoding="utf-8"))
            if not isinstance(data.get("assets"), list):
                errors.append("assets/manifest.json must contain an 'assets' array.")
        except json.JSONDecodeError as exc:
            errors.append(f"Invalid JSON in assets/manifest.json: {exc}")

    blackbox = ROOT / "memory" / "BLACKBOX.md"
    if blackbox.is_file():
        lines = blackbox.read_text(encoding="utf-8").splitlines()
        if len(lines) > 650:
            errors.append(f"memory/BLACKBOX.md exceeds 650 lines ({len(lines)}); rotate old entries.")
        if not any(line.startswith("## [BB-") for line in lines):
            errors.append("memory/BLACKBOX.md must contain at least one [BB-XXX] entry.")

    for path in iter_repo_files():
        rel = path.relative_to(ROOT).as_posix()
        if path.suffix not in TEXT_EXTS:
            continue
        raw = path.read_bytes()
        if b"\r\n" in raw:
            errors.append(f"CRLF line endings found in {rel}; LF is required.")
        text = raw.decode("utf-8", errors="replace")
        if rel.startswith("src/") and FORBIDDEN_EXTERNAL_FONT_RE.search(text):
            errors.append(f"External Google Fonts CDN reference forbidden (DSGVO): {rel}")
        if rel != ".agents/scripts/verify-lexicon-completeness.py" and SECRET_RE.search(text):
            errors.append(f"Potential secret detected in {rel}")
        if rel.startswith("src/") and path.suffix in {".ts", ".tsx", ".astro"}:
            line_count = len(text.splitlines())
            if line_count > 500:
                errors.append(f"Module exceeds 500-line budget ({line_count}): {rel}")

    if errors:
        for err in errors:
            print(f"ERROR: {err}", file=sys.stderr)
        return 1

    print("OK: Lexicon, DSGVO invariants, LF endings, and clean-room checks passed.")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
