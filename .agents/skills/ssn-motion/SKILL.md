---
name: ssn-motion
description: "Physics-based UI motion guidelines, pure-Blood damped harmonic spring token generator, and reduced-motion-safe animation choreography."
license: MIT
---

# SSN Motion

Design purposeful, interruptible UI motion powered by Blood's first-party `pkg/motion` (`motion.Spring`, `motion.Token`, `motion.segment`, `motion.pose`, and `motion.Ease`). Generate deterministic CSS spring tokens via `blood run ssn.motion.spring_tokens.main` (implemented in [`.agents/ssn/skills/motion/spring_tokens.blood`](../../../.agents/ssn/skills/motion/spring_tokens.blood)).

## Motion Principles

1. **Purpose over decoration:** Animate only to show spatial continuity, acknowledge direct input, clarify hierarchy, or mask brief asynchronous state swaps.
2. **Compositor-only properties:** Prefer `transform`, `opacity`, and `clip-path`. Never animate `width`, `height`, `top`, `left`, `margin`, or `padding` on interactive surfaces (`HoverLayoutShift` is enforced by `validate_stylesheet`).
3. **Interruptible & retargetable:** Repeated interactions should redirect smoothly from the current visual position (`motion.segment` + `motion.pose`).
4. **Bounded choreography:** Cap total stagger spread across list items at `240ms`-`300ms`.
5. **Respect `prefers-reduced-motion`:** Under `reduce`, suppress spatial translation, scale pops, and bounce; substitute instant swaps or brief (`<= 120ms`) opacity cross-fades (enforced in `src/styles/tokens.blood` and `src/styles/site_styles.blood`).

## Spring & Ease Presets (`pkg/motion`)

| Preset    | Stiffness | Damping | Mass  | `pkg/motion` Mapping          | Best For                           |
| :-------- | :-------- | :------ | :---- | :---------------------------- | :--------------------------------- |
| `crisp`   | `460`     | `36`    | `1`   | `motion.SWIFT` / `Ease.crisp` | Toggles, tabs, active indicators   |
| `snappy`  | `380`     | `28`    | `1`   | `motion.SNAP` / `Ease.snap`   | Buttons, popovers, quick menus     |
| `default` | `260`     | `24`    | `1`   | `motion.SETTLE`               | General component transitions      |
| `gentle`  | `170`     | `22`    | `1`   | `motion.REFLOW`               | Card expansion, calm view shifts   |
| `sheet`   | `220`     | `28`    | `1.1` | `motion.GLIDE`                | Modals, drawers, side panels       |
| `bouncy`  | `300`     | `16`    | `1`   | `motion.POP` / `motion.MORPH` | Emphasis cues, badge confirmations |

The canonical CSS arrival curve emitted by `src/styles/tokens.blood` is `--site-ease-snap: cubic-bezier(0.16, 1, 0.3, 1)` (matching `motion.Ease.snap()`).

## Generate Spring Tokens

```sh
blood run ssn.motion.spring_tokens.main -- --preset snappy --css
blood run ssn.motion.spring_tokens.main -- --preset snap --blood
blood run ssn.motion.spring_tokens.main -- --preset sheet --json
```

Supported presets include `crisp`, `snappy`, `default`, `gentle`, `sheet`, `bouncy`, `smooth`, and the canonical `pkg/motion` names `instant`, `snap`, `settle`, `reflow`, `glide`, `morph`, `pop`, and `swift`.

## Choreography Quick Guide

| Interaction             | Recommended Preset | Notes                                                   |
| :---------------------- | :----------------- | :------------------------------------------------------ |
| Hover / press feedback  | `crisp`            | Subtle opacity/color change; zero layout geometry shift |
| Tab / toggle indicator  | `crisp`            | Cancel/retarget on rapid switches                       |
| Dropdown / popover      | `snappy`           | Origin-aligned scale + opacity                          |
| Drawer / modal sheet    | `sheet`            | Pair with backdrop opacity fade; trap focus until exit  |
| List entrance           | `default`          | Keep total stagger spread `<= 240ms`                    |
| Confirmation badge      | `bouncy`           | Reserve overshoot for rare celebratory cues only        |
