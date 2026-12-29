---
name: ssn-dev
description: Engineering workflow for repository mapping, proportional L0-L3 planning, Socratic frontier interviews, architecture seam auditing, TDD red-green-refactor, scientific root-cause debugging, brownfield onboarding with ssn-spec-miner, contract-first interfaces, blast-radius diff review, worktree merge-tree conflict boards, and skill routing evaluation.
license: MIT
---

# SSN Engineering Workflow

Use this skill for code changes, refactors, bug diagnosis, brownfield onboarding, architecture seam audits, diff reviews, and multi-worktree coordination inside the 100% Blood `v0.0.26` workspace.

## 1. Repository Orientation & Ubiquitous Domain Language

Start read-only before changing files:

```sh
./ssn repo-map
./ssn arch-seam-audit --strict
```

- **Brownfield Onboarding:** Pair `ssn-spec-miner` with `./ssn repo-map` and `./ssn arch-seam-audit --strict` to extract live entrypoints, dependency seams, and runtime invariants before populating `.ai/01-architecture.md` through `.ai/05-patterns.md`.
- **Domain Glossary & Rejected-Scope Ledger:** Read `.ai/01-architecture.md` and `docs/DECISIONS.md`. Enforce canonical domain terms consistently and record ADRs only when a choice is **hard to reverse**, **non-obvious without context**, and **born of a genuine trade-off**.

## 2. Proportional L0-L3 Planning & Socratic Frontier Interviews

Scale planning ceremony to blast radius:

- **L0 Discovery (read-only):** Answer questions, trace call paths, and cite exact files and line numbers without mutating disk.
- **L1 Local Change:** Single module, settled contract, low risk. State the edit and verification command inline.
- **L2 Multi-File Feature or Fix:** Look up codebase facts autonomously first (`ssn-explorer`), ask only the unblocked human decision frontier in one round (with a recommended default), then decompose into vertical slices.
- **L3 Architectural or Wide Refactor:** Evaluate candidate module seams via `ssn-architect` (3-constraint parallel interface competition). Route wide renames or signature changes through **Expand -> Batched Migrate -> Contract** so CI stays green at every step.

## 3. Deep Modules & Contract-First Seams

Design deep Blood modules that hide complexity behind narrow public entrypoints (`<= 300` lines per file, explicit types, minimal `caps:` ceilings). External callers and tests cross public package entrypoints. Verify cycle freedom and capability boundaries via `./ssn arch-seam-audit --strict`.

## 4. Public-Seam TDD & 5-Gate Scientific Bug Diagnosis

1. **Vertical-Slice TDD:** Confirm the public seam under test first. Execute one slice at a time (`Red -> Green -> Refactor`) using Blood `test "..."` blocks (`./ssn test`).
2. **5-Gate Scientific Bug Loop (for hard bugs, flakes, and regressions):**
   - **Gate 1 (Observed Red Command):** Reproduce the exact symptom deterministically first.
   - **Gate 2 (Load-Bearing Minimization):** Strip inputs and steps until removing any remaining element turns the loop green.
   - **Gate 3 (Ranked Falsifiable Predictions):** State 3 to 5 ranked hypotheses.
   - **Gate 4 (Single-Variable Tagged Probes):** Test one variable at a time and remove temporary probes before committing.
   - **Gate 5 (Public-Seam Lock):** Convert the minimal repro into a permanent test at the public seam.

## 5. Dual-Axis Diff Review, Worktrees, Routing & Environment Retro

Run repo-pinned checks and blast-radius diff review fresh in the current turn:

```sh
./ssn diff-review --staged
./ssn worktree-board
./ssn eval-routing
```

- **Dual-Axis Review (`ssn-code-reviewer`):** Keep **Axis 1 (Spec & Scope Conformance)** and **Axis 2 (Standards, Seams & Failure Safety)** separate without cross-ranking.
- **Delegation Completion Contract:** Subagent reports must cite modified files, fresh command outputs, open risks, and interface changes.
- **Post-Session Environment Retro:** Convert recurring mechanical slips into deterministic checks (`./ssn verify-governance`, `./ssn arch-seam-audit --strict`, or Blood tests) rather than bloating `AGENTS.md`.

## Companion Modules and References

- [workflows.md](./references/workflows.md) - L0-L3 matrix, Socratic frontier protocol, 5-gate bug loop, expand-contract refactors, and environment retro
- [`tools/ssn_core/seam_audit.blood`](../../../tools/ssn_core/seam_audit.blood) - Package cycle, capability boundary, and CI/dependency auditor
- [`tools/ssn_cli/cmd_dev.blood`](../../../tools/ssn_cli/cmd_dev.blood) - `repo-map`, `diff-review`, `worktree-board`, `eval-routing`, `spring-tokens`, and `diagram-svg`
- [`ssn`](../../../ssn) - Unified POSIX runner for all Blood and governance commands
