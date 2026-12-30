# E2E Locators, Assertions, and Flow Spec

## Locator Priority

1. **ARIA Role + Accessible Name** (`click_role`, `fill_role`, `wait_role`, `expect_role_visible`) — mirrors user perception and verifies accessibility contracts.
2. **Visible Text** (`click_text`, `wait_text`) — resilient to styling refactors.
3. **Element Ref from `a11y_tree()`** — short, stable handles scoped until navigation.
4. **CSS Selector** (`click`, `fill`, `wait_selector`, `expect_text`) — fallback for unique IDs or structural assertions.

## Four-State Verification (`UX.md`)

Verify every primary view across all four states in `*_e2e_tests.blood`:

- `loading`: transient indicator disappears when data resolves.
- `empty`: actionable empty-state copy and primary CTA render with zero rows.
- `error`: simulated failure shows a visible `role="alert"` message and retry trigger.
- `populated`: representative rows, navigation, and actions match expected DOM/tree assertions.

## Declarative Flow Spec (`--spec flow.json`)

```json
{
  "viewport": "1280x800",
  "steps": [
    { "action": "goto", "url": "http://127.0.0.1:18080/" },
    { "action": "fill_role", "role": "textbox", "name": "Email", "value": "ada@solidstate.network" },
    { "action": "click_role", "role": "button", "name": "Continue" },
    { "action": "wait_role", "role": "heading", "name": "Workspace Ready", "timeoutMs": 5000 },
    { "action": "expect_text", "selector": "#status-badge", "text": "Active" },
    { "action": "screenshot", "path": "dashboard.png" }
  ]
}
```
