---
name: typescript
description: "SolidStateNetwork TypeScript and Node.js 22+ rules for strict typing, boundary validation, and zero-bloat modules."
paths:
  - "**/*.ts"
  - "**/*.tsx"
  - "**/*.mts"
  - "**/*.cts"
  - "**/*.astro"
---

# TypeScript & Node.js 22+ Stack Rules

## Compiler & Module Standards

- Target **Node.js 22+** and native ES modules (`import` / `export`, explicit `node:` specifier prefix for built-ins such as `node:fs`, `node:path`, `node:sqlite`, `node:test`).
- Keep `strict: true`, `noUncheckedIndexedAccess: true`, and `exactOptionalPropertyTypes: true` active; never silence compiler diagnostics with `as any` or `@ts-ignore`.
- Keep modules cohesive and within the `300`-line recommended ceiling by extracting focused pure functions rather than deep class hierarchies.

## Type Design & Boundary Validation

- Parse untrusted inputs (`unknown`) fail-closed at I/O boundaries (HTTP payloads, CLI argv, JSON files, environment variables, database rows) before passing typed domain values inward.
- Model finite states with discriminated unions (`{ ok: true; value: T } | { ok: false; error: string }`) and exhaustive `switch` checks (`satisfies never`) instead of nullable boolean flag bags.
- Prefer `readonly` properties, `ReadonlyArray<T>`, and immutable object returns (`{ ...prev, updated }`) across module boundaries.

```typescript
export type ParseResult<T> =
  | { readonly ok: true; readonly value: T }
  | { readonly ok: false; readonly reason: string };

export function parsePort(raw: unknown): ParseResult<number> {
  const num = typeof raw === 'number' ? raw : Number(raw);
  if (!Number.isInteger(num) || num < 1 || num > 65535) {
    return { ok: false, reason: 'Port must be an integer between 1 and 65535' };
  }
  return { ok: true, value: num };
}
```

## Async, Subprocess & Security Hygiene

- Narrow caught values explicitly (`err instanceof Error ? err.message : String(err)`); never leave empty `catch {}` blocks or unhandled floating promises.
- Pass explicit `AbortSignal.timeout(ms)` on outbound `fetch` and bounded byte limits on request/stream readers.
- Spawn child processes strictly via `execFile` / `spawn` with array arguments, `shell: false`, and `windowsHide: true`; normalize file paths across Windows and POSIX cleanly.
- In UI components (`.tsx`), enforce semantic HTML elements, keyboard focus management, and explicit loading, empty, error, and populated view states aligned with `DESIGN.md` and `UX.md`.

## Testing Discipline

- Write deterministic behavioral tests (`node:test` + `node:assert/strict` or the repo-pinned test runner in `AGENTS.md`) asserting real input/output contracts and error branches before editing production logic.
