---
name: ssn-ux
description: "Author and validate 12-section UX.md v1 structural UI/UX specifications covering app shells, page archetypes, route graphs, 4-state view matrices, layout primitives, and responsive breakpoint reflow."
license: MIT
---

# SSN UX (`UX.md` v1)

Define application structure, navigation, states, and layout mechanics in `UX.md` before styling components. Visual tokens (colors, typography, radii, shadows) live in `DESIGN.md` (`ssn-design`); motion timing lives in `ssn-motion`.

## When to Use

- Designing a multi-view app, dashboard, or workflow before writing frontend code.
- Reviewing an existing frontend to surface missing routes, states, or breakpoint rules.
- Validating a `UX.md` specification offline with [scripts/validate-ux.mjs](scripts/validate-ux.mjs).

Do not use this skill for visual color/type systems (use `ssn-design`) or backend API schemas alone.

## Frontmatter Contract

Start every `UX.md` with strict YAML frontmatter (no duplicate keys, no block scalars, quote strings containing `: `):

```yaml
---
title: "Workspace Console UX Specification"
version: "1.0"
status: "draft"
---
```

Recommended keys: `title`, `version`, and `status` (`draft`, `review`, or `approved`).

## 12 Required Sections

Use exact numbered level-2 headings (`## 1.` through `## 12.`):

1. `## 1. Product Scope & User Roles` — Target tasks, primary/secondary personas, permission boundaries, and non-goals.
2. `## 2. Information Architecture & Route Graph` — Canonical route inventory (leading `/` paths), parent-child hierarchy, auth gates, and redirect rules.
3. `## 3. Application Shell & Persistent Chrome` — Top bar, sidebar, command area, footer, scroll containers, and collapsible rails.
4. `## 4. Page Archetypes & Composition Rules` — Reusable view templates (overview, list/index, detail, settings, wizard, split-pane) and slot order.
5. `## 5. Primary User Flows` — Step-by-step entry, mutation, confirmation, cancel, and recovery sequences referencing declared routes.
6. `## 6. 4-State View Matrix` — Explicit handling for `loading`, `empty`, `error`, and `populated` on every data-backed route.
7. `## 7. Layout Primitives & Spatial Grammar` — Stack, grid, split, cluster, scroll region, and sticky slot rules without visual brand hex values.
8. `## 8. Responsive Breakpoint Reflow` — Exact transformations across `320px` (phone), `768px` (tablet), `1024px` (laptop), and `1280px+` (desktop).
9. `## 9. Forms, Validation & Mutation Patterns` — Inline vs submit validation, optimistic vs confirmed saves, dirty-state exit guards, and undo behavior.
10. `## 10. Feedback, Modals, Drawers & Notifications` — When to use inline alerts, toasts, drawers, or blocking dialogs, plus Escape/focus-return rules.
11. `## 11. Keyboard Navigation & Accessibility Structure` — Landmark tree, heading hierarchy, skip link, roving tabindex, and screen-reader announcements.
12. `## 12. Open Risks, Telemetry & Verification Matrix` — Edge cases, unresolved UX questions, measurable events, and manual/automated checks.

## 4-State View Matrix Example

Keep Section 6 structured as a table so every route accounts for all four runtime states:

| Route | `loading` | `empty` | `error` | `populated` |
| --- | --- | --- | --- | --- |
| `/projects` | Skeleton cards matching row height | Clear guidance + primary create action | Inline alert + retry trigger | Filterable list with status badges |
| `/projects/:id` | Sectioned shimmer placeholders | Not-found message + link to `/projects` | Failure banner keeping header visible | Split detail view + edit controls |

## Offline Validation

Run the zero-dependency validator from the repository root:

```bash
node .agents/skills/ssn-ux/scripts/validate-ux.mjs path/to/UX.md
node .agents/skills/ssn-ux/scripts/validate-ux.mjs path/to/UX.md --json
```

The validator checks strict YAML frontmatter, all 12 numbered `## 1.`..`## 12.` sections (ignoring fenced code blocks), Section 6 coverage of `loading`/`empty`/`error`/`populated`, and route consistency between Section 2 and Sections 5-6.

## Authoring Rules

- Reference every route consistently using lowercase leading-`/` paths (parameters like `:id` or `[id]` are supported).
- Keep Section 5 flows and Section 6 matrix rows aligned with routes declared in Section 2.
- State concrete recovery actions for every `error` and `empty` state rather than generic placeholders.
- Keep `UX.md` free of brand colors and font families so visual styling can change in `DESIGN.md` without rewriting flows.
