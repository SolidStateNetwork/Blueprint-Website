---
name: ssn-ship
description: End-to-end GitHub pull request shipping workflow for pre-push verification, branch sync, structural diff and door-reversibility PR bodies, check polling, merge execution, and branch cleanup.
license: MIT
---

# SSN Ship Workflow

Use this skill only when pushing a branch, opening a pull request, or merging a pull request is authorized. Never commit or push directly to `main`, never use `--no-verify`, and never force-push protected branches.

## Preconditions

- Confirm every local gate exits `0` fresh in the current turn:
  - `blood check --all-errors` (`blood check --all-errors`)
  - `blood lint` (`blood lint`)
  - `blood test --all-reaching` (`blood test --all-reaching`)
  - `blood run ssn.verify.main`
  - `blood run ssn.dev.arch_seam_audit.main -- --strict`
  - `blood run ssn.security.audit_deps_ci.main -- --strict`
  - `blood run ssn.ux.validate_ux.main -- UX.md --strict`
  - `blood run ssn.verify.main`
  - `blood run ssn.site.ui_verify.main`
- Inspect `git status` and `git diff --stat` to ensure no unintended files, secrets, or generated `dist/`/`target/`/`test-results/` artifacts are staged.

## Pull Request Body Contract (Structural Summary + Reversibility)

Keep PR descriptions concise, factual, and English:

1. **Compact Structural Summary:** Summarize modules, files, and behavior changes clearly using a file-tree delta or concise table.
2. **Verification Evidence:** Cite exact outputs from `blood run ssn.verify.main` and `blood run ssn.site.ui_verify.main`.
3. **Reversibility & Blast Radius:**
   - **Door Type:** Classify as **`Two-Way Door`** (easily reversible via revert) or **`One-Way Door`** (contract/schema/security boundary migration).
   - **Blast Radius:** Name the exact modules and workflows affected.

## Standard Shipping Sequence

1. **Sync with `main`:** Confirm the feature branch is up to date with `main`.
2. **Push branch:** `git push -u origin <branch>`.
3. **Open PR:** Author the PR body following [`.github/pull_request_template.md`](../../../.github/pull_request_template.md) via `gh pr create` (or REST `gh api repos/<owner>/<repo>/pulls` fallback if GraphQL returns 403).
4. **Wait for green CI:** Poll `gh pr checks <num> --watch` or `gh run watch <run-id>` until every check succeeds. Never bypass failing checks.
5. **Merge & clean up:** Run `gh pr merge <num> --merge --delete-branch`, check out `main`, pull `--ff-only`, and confirm the `main` push CI run completes green.
