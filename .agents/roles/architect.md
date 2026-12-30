---
role: architect
version: "1.0"
status: active
---

# Domain Glossary & Architectural Seam Contract

## 1. Bounded Contexts & Ownership

Define each cohesive subsystem, the state it owns exclusively, and its public entrypoints:

| Context | Root Path | Public Entrypoints | Owned State & Invariants |
| :--- | :--- | :--- | :--- |
| `core` | `app/core/` | `namespace app.core` (`pub` items) | Domain entities and pure state transitions |

## 2. Canonical Domain Terms & Avoided Synonyms

Use canonical domain terms consistently across identifiers, specs, tests, and user copy. Never substitute terms listed under **Avoid**:

| Canonical Term | Precise Domain Definition (No Implementation Details) | Avoid (Disallowed Synonyms) |
| :--- | :--- | :--- |
| **Workspace** | An isolated project directory governed by one `.ai/` contract set and `workspace.blood`. | repo folder, container, tenant |

## 3. Layer & Entrypoint Seam Rules

Cross-module callers and test suites must call modules strictly through their declared `pub` namespace entrypoints, never reaching into `priv` helpers or private `internal/` / `private/` subfolders. Synchronize machine-checked layer rules with `.ai/02-blackbox-rules.md` (`## Layer & Entrypoint Rules`) and verify with `blood run ssn.dev.arch_seam_audit.main -- --strict`.

- **Two-Adapter Seam Rule**: Introduce an abstract port/interface seam only when at least two concrete adapters exist (for example, production I/O adapter plus deterministic in-memory test adapter).
- **Module Deletion Test**: Every module must absorb real complexity behind a narrow interface; merge shallow pass-through wrappers back into their owning module.

## 4. Rejected-Scope & Non-Goals Ledger

Record deliberately rejected features or abstractions with durable architectural rationale so future sessions and pull requests do not re-litigate settled scope boundaries:

| Concept | Decision | Durable Technical or Product Rationale | Prior References |
| :--- | :--- | :--- | :--- |
| *Example: Runtime plugin loader* | `out-of-scope` | Violates zero-dependency deterministic startup and static verification guarantees. | `ADR-0001` |
