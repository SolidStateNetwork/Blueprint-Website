---
name: ssn-ux
description: "Author and validate 12-section UX.md v1 structural UI/UX specifications covering app shells, page archetypes, route graphs, 4-state view matrices, layout primitives, and responsive breakpoint reflow."
license: MIT
---

# SSN UX (`UX.md` v1)

Define application structure, navigation, states, and layout mechanics in `UX.md` before styling components. Visual tokens (colors, typography, radii, shadows) live in `DESIGN.md` (`ssn-design`); motion timing lives in `ssn-motion`.

## When to Use

- Designing a multi-view site or workflow before writing frontend code.
- Reviewing an existing frontend to surface missing routes, states, or breakpoint rules.
- Validating `UX.md` offline with `blood run ssn.ux.validate_ux.main -- UX.md --strict` (implemented in [`.agents/ssn/skills/ux/validate_ux.blood`](../../../.agents/ssn/skills/ux/validate_ux.blood)).

## Frontmatter Contract

Start every `UX.md` with strict YAML frontmatter (no duplicate keys, no block scalars, quote strings containing `: `):

```yaml
---
title: "Blueprint: Website Starter UX Specification"
version: "1.0"
status: "approved"
---
```

Recommended keys: `title`, `version`, and `status` (`draft`, `review`, or `approved`).

## 12 Required Sections

Use exact numbered level-2 headings (`## 1.` through `## 12.`):

1. `## 1. Product Scope & User Roles` — Target tasks, primary/secondary personas, permission boundaries, and non-goals.
2. `## 2. Information Architecture & Route Graph` — Canonical route inventory (leading `/` paths), indexing policy, and navigation rules.
3. `## 3. Application Shell & Persistent Chrome` — Header, navigation, main landmark, and footer.
4. `## 4. Page Archetypes & Composition Rules` — Reusable view templates and slot order.
5. `## 5. Primary User Flows` — Step-by-step entry, mutation, confirmation, cancel, and recovery sequences referencing declared routes.
6. `## 6. 4-State View Matrix` — Explicit handling for `loading`, `empty`, `error`, and `populated` on every route.
7. `## 7. Layout Primitives & Spatial Grammar` — Stack, grid, split, and container rules without visual brand hex values.
8. `## 8. Responsive Breakpoint Reflow` — Exact transformations across `320px`, `390px`, `768px`, `1024px`, and `1280px+` (`1440px`).
9. `## 9. Forms, Validation & Mutation Patterns` — Constraints, bot mitigation, success/error handling, and clipboard fallback.
10. `## 10. Feedback, Modals, Drawers & Notifications` — Inline feedback, native `<details>` disclosures, and Escape/focus-return rules.
11. `## 11. Keyboard Navigation & Accessibility Structure` — Landmark tree, heading hierarchy, skip link, and contrast standards.
12. `## 12. Open Risks, Telemetry & Verification Matrix` — Edge cases, telemetry policy, and automated checks.

## Offline Validation & Formal `pkg/verify` Model Checking

Run the pure-Blood validator and formal verification suites from the repository root:

```sh
blood run ssn.ux.validate_ux.main -- UX.md --strict
blood test --all-reaching
```

- `validate_ux --strict` checks strict YAML frontmatter (`title`, `version`, `status`), all 12 numbered `## 1.`..`## 12.` sections in order, 1-to-1 route parity between Section 2 and Section 6 (`loading`, `empty`, `error`, `populated` cells non-empty), documented recovery actions on `error` states and `/404 -> /`, and zero raw `#RRGGBB` hex literals in `UX.md`.
- `src/site_verify_tests.blood` and `.agents/ssn/tests/ux_verify_tests.blood` use Blood's `pkg/verify` (`try_explore`, `try_liveness`, `conform`, `breaks`) to prove reachability, finite recovery paths, zero focus traps (`FocusInHiddenFade` prevention), and 2-click DSGVO consent invariants.

## Authoring Rules

- Reference every route consistently using lowercase leading-`/` paths.
- Keep Section 5 flows and Section 6 matrix rows aligned 1-to-1 with routes declared in Section 2.
- State concrete recovery actions for every `error` and `empty` state.
- Never place focusable controls inside `aria-hidden="true"` or `opacity <= 0.02` subtrees.
- Keep `UX.md` free of brand hex colors and font families so visual styling changes in `DESIGN.md` without rewriting flows.
