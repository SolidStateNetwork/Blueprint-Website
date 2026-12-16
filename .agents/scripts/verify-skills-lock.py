#!/usr/bin/env python3
"""Verify that .agents/skills/*/SKILL.md matches skills-lock.json SHA-256 digests."""

from __future__ import annotations

import hashlib
import json
import sys
from pathlib import Path

ROOT = Path(__file__).resolve().parents[2]
SKILLS_DIR = ROOT / ".agents" / "skills"
LOCK_FILE = ROOT / "skills-lock.json"


def sha256_file(path: Path) -> str:
    return hashlib.sha256(path.read_bytes()).hexdigest()


def collect_skills() -> dict[str, str]:
    skills: dict[str, str] = {}
    if not SKILLS_DIR.is_dir():
        return skills
    for skill_md in sorted(SKILLS_DIR.glob("*/SKILL.md")):
        name = skill_md.parent.name
        skills[name] = sha256_file(skill_md)
    return skills


def main() -> int:
    actual = collect_skills()
    if "--update" in sys.argv:
        payload = {"version": 1, "skills": actual}
        LOCK_FILE.write_text(json.dumps(payload, indent=2) + "\n", encoding="utf-8")
        print(f"Updated {LOCK_FILE.relative_to(ROOT)} with {len(actual)} skills.")
        return 0

    if not LOCK_FILE.is_file():
        print("ERROR: skills-lock.json is missing.", file=sys.stderr)
        return 1

    expected = json.loads(LOCK_FILE.read_text(encoding="utf-8")).get("skills", {})
    if actual != expected:
        print("ERROR: skills-lock.json is out of sync with .agents/skills/.", file=sys.stderr)
        missing = sorted(set(expected) - set(actual))
        extra = sorted(set(actual) - set(expected))
        changed = sorted(k for k in set(actual) & set(expected) if actual[k] != expected[k])
        if missing:
            print(f"  Missing skills: {', '.join(missing)}", file=sys.stderr)
        if extra:
            print(f"  Unlocked skills: {', '.join(extra)}", file=sys.stderr)
        if changed:
            print(f"  Digest mismatch: {', '.join(changed)}", file=sys.stderr)
        return 1

    print(f"OK: skills-lock.json verified ({len(actual)} skills).")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
