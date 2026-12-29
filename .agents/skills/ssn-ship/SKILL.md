---
name: ssn-ship
description: End-to-end GitHub pull request shipping workflow for pre-push verification, branch sync, structural diff and door-reversibility PR bodies, vendor-neutral CheckRun and StatusContext polling, bounded retries, squash/merge/rebase merging, and branch cleanup.
license: MIT
---

# SSN Ship Workflow

Use this skill only when the user explicitly authorizes pushing a branch, opening a pull request, or merging a pull request. Do not push or merge during local-only edits.

## Preconditions

- Confirm explicit authorization to push or merge in the current request.
- Confirm local verification passes (`node verify-governance.mjs`, `arch-seam-audit.mjs --strict`, and the repository test suite) with fresh output.
- Inspect `git status` and `git diff --stat` to ensure no unintended files, diagnostic probes, secrets, or build artifacts are staged.

## Pull Request Body Contract (Structural Visual + Reversibility)

Keep PR descriptions high-signal, plain-English, and aligned with the project's canonical domain glossary:

1. **Compact Structural Summary:** Choose the smallest visual representation that makes the behavioral change immediately clear—a call-tree diff, module/file-tree delta, state-transition sketch, or concise Mermaid diagram (skip prose walls).
2. **Before / After Execution Evidence:** Cite concrete verification proof (failing-then-passing test output, CLI run, or `ssn-visual-audit` screenshot comparison for UI changes).
3. **Reversibility & Blast Radius:**
   - **Door Type:** Classify explicitly as **`Two-Way Door`** (trivially reversible via revert without data or contract migration) or **`One-Way Door`** (irreversible schema/data migration, public contract break, security boundary change, or persisted state format change).
   - **Blast Radius:** Name the exact modules, external consumers, or deployment surfaces affected (avoid vague risk labels without naming the impacted surface).

## Standard Shipping Sequence

1. **Sync with base branch:** Rebase or update cleanly onto the target default branch and re-run verification if commits changed.
2. **Push branch:** Push the feature branch using explicit ref arguments without force-pushing protected branches.
3. **Open PR:** Author the PR body following `.github/PULL_REQUEST_TEMPLATE.md` and the structural/reversibility contract above.
4. **Poll checks and merge:** Run the vendor-neutral GitHub merge helper:

```bash
node .agents/skills/ssn-ship/scripts/pr-merge.mjs --pr 42 --method squash --delete-branch
```

Use `--dry-run` first to verify arguments, check classification, and target merge command without mutating GitHub state.

## Check Classification Rules

The helper inspects both GitHub `CheckRun` (`status`, `conclusion`, `name`) and `StatusContext` (`state`, `context`) entries:

- **pass:** Completed with `success`, `neutral`, or `skipped` (`SUCCESS` for status contexts).
- **pending:** Still `queued`, `in_progress`, or `PENDING`.
- **fail:** Any `failure`, `timed_out`, `cancelled`, `action_required`, `stale`, `startup_failure`, `FAILURE`, or `ERROR`.
- **empty:** No checks reported yet; keep polling until timeout unless dry-run mode inspects current state.

Polling is strictly bounded by `--timeout-sec` and `--poll-sec`. Never bypass failing checks or merge on timeout.

## Cleanup

After a successful merge:

- Confirm the pull request state is `MERGED`.
- Delete the merged remote and local branch when `--delete-branch` is enabled.
- Report the PR number, merge method, door classification, check summary, and cleaned branch name.

## Script

- [pr-merge.mjs](./scripts/pr-merge.mjs) - Vendor-neutral GitHub `gh` check poller, bounded retry merge runner, and branch cleanup helper
