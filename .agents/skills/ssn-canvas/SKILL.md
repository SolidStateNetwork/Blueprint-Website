---
name: ssn-canvas
description: "Offline zero-CDN deterministic SVG architecture and PR-delta diagram generator implemented in pure Blood."
license: MIT
---

# SSN Deterministic SVG Architecture Diagrams

Generate zero-CDN standalone SVG architecture diagrams directly via `blood run ssn.dev.repo_map.main -- diagram-svg` (implemented in [`.agents/ssn/skills/dev/repo_map.blood`](../../../.agents/ssn/skills/dev/repo_map.blood)).

## 1. CLI Workflow

```sh
blood diagram-svg [output.svg]
```

### Design & Security Guarantees

1. **Zero external resources:** Generated SVGs contain pure vector primitives with zero external fonts, scripts, or network calls.
2. **Deterministic output:** Same workspace layout produces identical SVG markup for clean diffing and review.
3. **Offline-safe:** Runs 100% locally via pure Blood with zero external runtimes or remote diagram services.
