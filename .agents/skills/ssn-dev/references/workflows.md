# SSN Development Reference Workflows

Companion playbook for `ssn-dev` in the 100% Blood `v0.0.28` workspace.

## 1. L0-L3 Proportional Planning Matrix

| Level  | Scope                                 | Required Pre-Edit Alignment                    | Verification Gate                                            |
| :----- | :------------------------------------ | :--------------------------------------------- | :----------------------------------------------------------- |
| **L0** | Read-only trace, audit, research      | State question and target modules              | Cite exact files, lines, and command outputs                 |
| **L1** | Single-module localized fix           | 1-2 line contract summary inline               | `blood test --all-reaching` plus `blood run ssn.verify.main`                  |
| **L2** | Multi-file feature, fix, or refactor  | Socratic frontier check + slice DAG            | `blood run ssn.verify.main`, `blood diff-review`, `blood run ssn.dev.arch_seam_audit.main -- --strict` |
| **L3** | Architecture, schema, or wide refactor| 3-constraint seam competition, ADR, migration  | `blood run ssn.verify.main`, `blood run ssn.site.ui_verify.main`, and `docs/DECISIONS.md` sync |

## 2. Socratic Frontier Interview Protocol (`L2`/`L3`)

1. **Fact Lookup First:** Never ask the user a factual question the repository already answers. Dispatch `ssn-explorer` or run `blood repo-map` first.
2. **Unblocked Decision Frontier:** Ask only the unblocked frontier questions in the current round with a recommended default per question.
3. **Inline ADR Capture:** Record ADRs in `docs/DECISIONS.md` only when a choice is hard to reverse, non-obvious, and a genuine trade-off.

## 3. Brownfield Onboarding Protocol

1. Run `blood repo-map` and `blood run ssn.dev.arch_seam_audit.main -- --strict`.
2. Dispatch `ssn-spec-miner` (read-only) to extract behaviors and invariants anchored to source and test files.
3. Populate `.ai/01-architecture.md` through `.ai/05-patterns.md` only during target project initialization.

## 4. Tracer-Bullet Slicing vs Expand-Contract Wide Refactors

- **Default (Tracer-Bullet Vertical Slices):** Cut narrow, end-to-end slices with public-seam tests.
- **Wide-Refactor Exception (Expand -> Batched Migrate -> Contract):** Introduce new interfaces alongside legacy ones, migrate callers in green batches, then remove legacy forms once zero callers remain.

## 5. Five-Gate Scientific Bug Diagnosis & Regression Bisect

1. **Red Signal Gate:** Construct one fast deterministic command (`blood test --all-reaching`, CLI run, or `git bisect run`) reproducing the exact symptom.
2. **Minimize:** Strip non-essential inputs until every remaining element is load-bearing.
3. **Hypothesize (3-5 Ranked):** Formulate falsifiable predictions before instrumenting code.
4. **Single-Variable Probes:** Instrument one boundary at a time, then remove all temporary probes before committing.
5. **Seam Regression Lock:** Turn the minimal repro into a permanent Blood `test "..."` regression lock.

## 6. Post-Green Simplify Pass & Environment Retro

1. **Simplify:** Flatten nesting, keep cohesive `.blood` modules `<= 300` lines, remove unused code, and re-run `blood check --all-errors`, `blood lint`, `blood test --all-reaching`, and `blood diff-review`.
2. **Environment Retro:** Promote recurring mechanical checks into `blood run ssn.verify.main`, `blood run ssn.dev.arch_seam_audit.main -- --strict`, or Blood unit tests rather than bloating `AGENTS.md`.
