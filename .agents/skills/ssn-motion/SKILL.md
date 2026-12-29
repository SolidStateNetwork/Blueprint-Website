---
name: ssn-motion
description: "Physics-based UI motion guidelines, zero-dependency 10-stack damped harmonic spring token solver, and reduced-motion-safe Web Animations runtime helpers."
license: MIT
---

# SSN Motion

Design purposeful, interruptible UI motion powered by damped harmonic springs instead of arbitrary cubic-bezier guesses. This skill ships two zero-dependency modules:

- **Token solver (Node.js CLI & module):** [scripts/spring-tokens.mjs](scripts/spring-tokens.mjs)
- **Browser Web Animations helper:** [assets/ssn-motion.mjs](assets/ssn-motion.mjs)

## Motion Principles

1. **Purpose over decoration:** Animate only to show spatial continuity, acknowledge direct input, clarify hierarchy, or mask brief asynchronous state swaps.
2. **Compositor-only properties:** Prefer `transform`, `opacity`, and `clip-path`. Avoid animating `width`, `height`, `top`, `left`, `margin`, or `padding` on interactive surfaces.
3. **Interruptible & retargetable:** Repeated clicks or drags must redirect smoothly from the element's current visual position instead of snapping back to the origin.
4. **Bounded choreography:** Cap total stagger spread across list items at `240ms`-`300ms` so dense views remain immediately usable.
5. **Respect `prefers-reduced-motion`:** Under `reduce`, suppress spatial translation, scale pops, and bounce; substitute instant swaps or brief (`<= 120ms`) opacity cross-fades.

## Spring Presets

All presets derive from `fromPhysics({ stiffness, damping, mass })` inside [scripts/spring-tokens.mjs](scripts/spring-tokens.mjs):

| Preset | Stiffness | Damping | Mass | Best For |
| --- | --- | --- | --- | --- |
| `crisp` | `460` | `36` | `1` | Toggles, tabs, active indicators |
| `snappy` | `380` | `28` | `1` | Buttons, popovers, quick menus |
| `default` | `260` | `24` | `1` | General component transitions |
| `gentle` | `170` | `22` | `1` | Card expansion, calm view shifts |
| `sheet` | `220` | `28` | `1.1` | Modals, drawers, side panels |
| `bouncy` | `300` | `16` | `1` | Emphasis cues, badge confirmations |

Validate spring inputs explicitly: `stiffness` and `mass` must be finite positive numbers (`> 0`), and `damping` must be finite and non-negative (`>= 0`).

## Supported Target Stacks (10)

`css`, `tailwind`, `framer`, `waapi`, `gsap`, `vue`, `svelte`, `swiftui`, `compose`, `flutter`

Generate tokens from the command line:

```bash
node .agents/skills/ssn-motion/scripts/spring-tokens.mjs --preset snappy --stack css
node .agents/skills/ssn-motion/scripts/spring-tokens.mjs --stiffness 320 --damping 26 --mass 1 --stack all
node .agents/skills/ssn-motion/scripts/spring-tokens.mjs --duration 380 --bounce 0.15 --stack swiftui
node .agents/skills/ssn-motion/scripts/spring-tokens.mjs --preset sheet --json
```

Or import programmatically:

```js
import { PRESETS, fromPhysics, spring, formatSpring } from './scripts/spring-tokens.mjs';

const spec = spring({ stiffness: 380, damping: 28, mass: 1 });
console.log(formatSpring(spec, 'tailwind'));
```

## Browser Runtime Helper

Copy or import [assets/ssn-motion.mjs](assets/ssn-motion.mjs) into frontend projects for zero-dependency Web Animations control:

- `prefersReducedMotion()` — Safe media-query guard (returns `false` outside browsers).
- `animateElement(el, keyframes, options)` — Runs an animation with reduced-motion fallback and slot-based cancellation.
- `retarget(el, toKeyframes, options)` — Captures current computed `transform`/`opacity` mid-flight and transitions smoothly to the new target.
- `staggerIn(elements, keyframes, options)` — Applies bounded stagger delays across collections.
- `exitElement(el, keyframes, options)` — Plays an exit transition and optionally hides or removes the element on completion.
- `cancelMotion(el, slot)` — Safely cancels active motion on an element.

## Choreography Quick Guide

| Interaction | Recommended Preset | Notes |
| --- | --- | --- |
| Hover / press feedback | `crisp` | Subtle scale (`0.98`) or 1-2 px lift; no bounce |
| Tab underline / toggle thumb | `crisp` | Cancel/retarget on rapid switches |
| Dropdown / tooltip | `snappy` | Origin-aligned scale + opacity |
| Drawer / modal sheet | `sheet` | Pair with backdrop opacity fade; trap focus until exit settles |
| List entrance | `default` | `staggerStepMs: 30`, `maxSpreadMs: 240` |
| Confirmation badge | `bouncy` | Reserve overshoot for rare celebratory cues only |
