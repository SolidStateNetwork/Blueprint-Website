---
name: ssn-motion
description: "Physics-based UI motion guidelines, pure-Blood damped harmonic spring token generator, and reduced-motion-safe animation choreography."
license: MIT
---

# SSN Motion

Design purposeful, interruptible UI motion powered by damped harmonic springs instead of arbitrary cubic-bezier guesses. Generate deterministic CSS spring tokens via `blood run ssn.dev.repo_map.main -- spring-tokens` (implemented in [`.agents/ssn/skills/dev/repo_map.blood`](../../../.agents/ssn/skills/dev/repo_map.blood)).

## Motion Principles

1. **Purpose over decoration:** Animate only to show spatial continuity, acknowledge direct input, clarify hierarchy, or mask brief asynchronous state swaps.
2. **Compositor-only properties:** Prefer `transform`, `opacity`, and `clip-path`. Avoid animating `width`, `height`, `top`, `left`, `margin`, or `padding` on interactive surfaces.
3. **Interruptible & retargetable:** Repeated interactions should redirect smoothly from the current visual position.
4. **Bounded choreography:** Cap total stagger spread across list items at `240ms`-`300ms`.
5. **Respect `prefers-reduced-motion`:** Under `reduce`, suppress spatial translation, scale pops, and bounce; substitute instant swaps or brief (`<= 120ms`) opacity cross-fades (enforced in `src/styles/tokens.blood` and `src/styles/site_styles.blood`).

## Spring Presets

| Preset    | Stiffness | Damping | Mass  | Best For                            |
| :-------- | :-------- | :------ | :---- | :---------------------------------- |
| `crisp`   | `460`     | `36`    | `1`   | Toggles, tabs, active indicators    |
| `snappy`  | `380`     | `28`    | `1`   | Buttons, popovers, quick menus      |
| `default` | `260`     | `24`    | `1`   | General component transitions       |
| `gentle`  | `170`     | `22`    | `1`   | Card expansion, calm view shifts    |
| `sheet`   | `220`     | `28`    | `1.1` | Modals, drawers, side panels        |
| `bouncy`  | `300`     | `16`    | `1`   | Emphasis cues, badge confirmations  |

## Generate Spring Tokens

```sh
blood spring-tokens --preset snappy
blood spring-tokens --preset sheet
```

## Choreography Quick Guide

| Interaction             | Recommended Preset | Notes                                                   |
| :---------------------- | :----------------- | :------------------------------------------------------ |
| Hover / press feedback  | `crisp`            | Subtle opacity/color change or 1-2 px lift; no bounce   |
| Tab / toggle indicator  | `crisp`            | Cancel/retarget on rapid switches                       |
| Dropdown / popover      | `snappy`           | Origin-aligned scale + opacity                          |
| Drawer / modal sheet    | `sheet`            | Pair with backdrop opacity fade; trap focus until exit  |
| List entrance           | `default`          | Keep total stagger spread `<= 240ms`                    |
| Confirmation badge      | `bouncy`           | Reserve overshoot for rare celebratory cues only        |
