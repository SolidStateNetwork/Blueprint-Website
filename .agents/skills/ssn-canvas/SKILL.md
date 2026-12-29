---
name: ssn-canvas
description: "Offline zero-CDN deterministic SVG architecture and PR-delta diagram generator implemented in pure Blood."
license: MIT
---

# SSN Deterministic SVG Architecture Diagrams

Generate zero-CDN standalone SVG architecture diagrams directly via the pure-Blood CLI runner [`ssn`](../../../ssn) (implemented in [`tools/ssn_cli/cmd_dev.blood`](../../../tools/ssn_cli/cmd_dev.blood)).

## 1. CLI Workflow

```sh
./ssn diagram-svg [output.svg]
```

### Design & Security Guarantees

1. **Zero external resources:** Generated SVGs contain pure vector primitives with zero external fonts, scripts, or network calls.
2. **Deterministic output:** Same workspace layout produces identical SVG markup for clean diffing and review.
3. **Offline-safe:** Runs 100% locally via pure Blood with zero external runtimes or remote diagram services.
