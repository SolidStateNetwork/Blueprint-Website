#!/usr/bin/env node
/**
 * Zero-dependency damped harmonic spring solver and 10-stack token formatter.
 * Exports PRESETS, fromPhysics, spring, and formatSpring.
 */
import path from 'node:path';
import { fileURLToPath } from 'node:url';

export const PRESETS = Object.freeze({
  crisp: Object.freeze({ stiffness: 460, damping: 36, mass: 1 }),
  snappy: Object.freeze({ stiffness: 380, damping: 28, mass: 1 }),
  default: Object.freeze({ stiffness: 260, damping: 24, mass: 1 }),
  gentle: Object.freeze({ stiffness: 170, damping: 22, mass: 1 }),
  sheet: Object.freeze({ stiffness: 220, damping: 28, mass: 1.1 }),
  bouncy: Object.freeze({ stiffness: 300, damping: 16, mass: 1 }),
});

const STACKS = ['css', 'tailwind', 'framer', 'waapi', 'gsap', 'vue', 'svelte', 'swiftui', 'compose', 'flutter'];
const MAX_SETTLE_SEC = 4.0;
const EPS = 0.001;

const round = (n, digits = 4) => Number(n.toFixed(digits));

function validatePhysics(stiffness, damping, mass) {
  if (!Number.isFinite(stiffness) || stiffness <= 0) {
    throw new RangeError(`Spring stiffness must be a finite number > 0 (got ${stiffness}).`);
  }
  if (!Number.isFinite(mass) || mass <= 0) {
    throw new RangeError(`Spring mass must be a finite number > 0 (got ${mass}).`);
  }
  if (!Number.isFinite(damping) || damping < 0) {
    throw new RangeError(`Spring damping must be a finite number >= 0 (got ${damping}).`);
  }
}

function sampleDisplacement(t, omega0, zeta) {
  if (t <= 0) return 0;
  if (Math.abs(zeta - 1) < 1e-6) {
    return 1 - Math.exp(-omega0 * t) * (1 + omega0 * t);
  }
  if (zeta < 1) {
    const wd = omega0 * Math.sqrt(1 - zeta * zeta);
    const decay = Math.exp(-zeta * omega0 * t);
    return 1 - decay * (Math.cos(wd * t) + ((zeta * omega0) / wd) * Math.sin(wd * t));
  }
  const root = Math.sqrt(zeta * zeta - 1);
  const r1 = -omega0 * (zeta - root);
  const r2 = -omega0 * (zeta + root);
  return 1 - (r2 * Math.exp(r1 * t) - r1 * Math.exp(r2 * t)) / (r2 - r1);
}

function findSettleSec(omega0, zeta, damping) {
  if (damping === 0) {
    return Math.min(MAX_SETTLE_SEC, (2 * Math.PI) / omega0);
  }
  const dt = 0.002;
  let lastMoving = 0;
  for (let t = dt; t <= MAX_SETTLE_SEC; t += dt) {
    const x = sampleDisplacement(t, omega0, zeta);
    const xPrev = sampleDisplacement(t - dt, omega0, zeta);
    const v = (x - xPrev) / dt;
    if (Math.abs(1 - x) > EPS || Math.abs(v) > EPS) {
      lastMoving = t;
    } else if (t - lastMoving > 0.04) {
      return Math.max(0.05, lastMoving);
    }
  }
  return MAX_SETTLE_SEC;
}

export function fromPhysics({ stiffness, damping, mass = 1, name = 'custom' } = {}) {
  validatePhysics(stiffness, damping, mass);
  const omega0 = Math.sqrt(stiffness / mass);
  const zeta = damping / (2 * Math.sqrt(stiffness * mass));
  const regime = damping === 0 ? 'undamped' : Math.abs(zeta - 1) < 1e-6 ? 'critical' : zeta < 1 ? 'underdamped' : 'overdamped';
  const settleSec = findSettleSec(omega0, zeta, damping);
  const steps = 24;
  const samples = [];
  let maxX = 1;
  for (let i = 0; i <= steps; i += 1) {
    const frac = i / steps;
    const x = i === 0 ? 0 : i === steps && damping > 0 ? 1 : sampleDisplacement(frac * settleSec, omega0, zeta);
    if (x > maxX) maxX = x;
    samples.push(round(x, 4));
  }
  const durationMs = Math.round(settleSec * 1000);
  const cssLinear = `linear(${samples.join(', ')})`;
  return {
    name: String(name || 'custom').replace(/[^a-zA-Z0-9_-]/g, '-'),
    stiffness: round(stiffness, 3),
    damping: round(damping, 3),
    mass: round(mass, 3),
    zeta: round(zeta, 4),
    omega0: round(omega0, 4),
    regime,
    durationMs,
    settleMs: durationMs,
    overshootPct: round(Math.max(0, (maxX - 1) * 100), 2),
    samples,
    cssLinear,
  };
}

export function spring(input = 'default') {
  if (typeof input === 'string') {
    const preset = PRESETS[input];
    if (!preset) {
      throw new RangeError(`Unknown spring preset "${input}". Valid presets: ${Object.keys(PRESETS).join(', ')}.`);
    }
    return fromPhysics({ ...preset, name: input });
  }
  if (input && typeof input === 'object' && 'durationMs' in input) {
    const durationMs = Number(input.durationMs);
    if (!Number.isFinite(durationMs) || durationMs <= 0) {
      throw new RangeError(`durationMs must be a finite number > 0 (got ${input.durationMs}).`);
    }
    const bounce = Math.min(0.95, Math.max(-0.5, Number(input.bounce ?? 0)));
    const omega0 = (2 * Math.PI) / (durationMs / 1000);
    const zeta = Math.max(0.05, 1 - bounce);
    const mass = Number(input.mass ?? 1);
    return fromPhysics({ stiffness: omega0 * omega0 * mass, damping: 2 * zeta * omega0 * mass, mass, name: input.name || 'perceptual' });
  }
  return fromPhysics(input || {});
}

export function formatSpring(input, stack = 'css') {
  const spec = input && typeof input === 'object' && 'cssLinear' in input ? input : spring(input);
  const key = String(stack || 'css').toLowerCase();
  if (key === 'all') {
    return STACKS.map((s) => `/* ${s} */\n${formatSpring(spec, s)}`).join('\n\n');
  }
  const svelteStiff = round(Math.min(1, spec.stiffness / 500), 3);
  const svelteDamp = round(Math.min(1, spec.zeta * 0.65), 3);
  const formatters = {
    css: () => `:root {\n  --ssn-ease-${spec.name}: ${spec.cssLinear};\n  --ssn-duration-${spec.name}: ${spec.durationMs}ms;\n}`,
    tailwind: () => `@theme {\n  --ease-ssn-${spec.name}: ${spec.cssLinear};\n  --duration-ssn-${spec.name}: ${spec.durationMs}ms;\n}`,
    framer: () => JSON.stringify({ type: 'spring', stiffness: spec.stiffness, damping: spec.damping, mass: spec.mass }, null, 2),
    waapi: () => JSON.stringify({ duration: spec.durationMs, easing: spec.cssLinear }, null, 2),
    gsap: () => `{ duration: ${round(spec.durationMs / 1000, 3)}, ease: "${spec.cssLinear}" }`,
    vue: () => `const transition${spec.name[0].toUpperCase()}${spec.name.slice(1)} = {\n  transitionTimingFunction: "${spec.cssLinear}",\n  transitionDuration: "${spec.durationMs}ms",\n};`,
    svelte: () => `// Normalized svelte/motion approximation for k=${spec.stiffness}, c=${spec.damping}, m=${spec.mass}\n{ stiffness: ${svelteStiff}, damping: ${svelteDamp} }`,
    swiftui: () => `Animation.interpolatingSpring(mass: ${spec.mass}, stiffness: ${spec.stiffness}, damping: ${spec.damping})`,
    compose: () => `spring(dampingRatio = ${round(spec.zeta, 3)}f, stiffness = ${spec.stiffness}f)`,
    flutter: () => `SpringDescription(mass: ${spec.mass}, stiffness: ${spec.stiffness}, damping: ${spec.damping})`,
  };
  if (!Object.hasOwn(formatters, key)) {
    throw new RangeError(`Unknown stack "${stack}". Valid stacks: ${STACKS.join(', ')}, all.`);
  }
  return formatters[key]();
}

function getArg(args, flag) {
  const idx = args.indexOf(flag);
  return idx >= 0 && idx + 1 < args.length ? args[idx + 1] : undefined;
}

function runCli(argv) {
  const args = argv.slice(2);
  if (args.includes('--help') || args.includes('-h')) {
    console.log('Usage: node spring-tokens.mjs [--preset <name>] [--stiffness <n> --damping <n> --mass <n>] [--duration <ms> --bounce <n>] [--stack <name|all>] [--json]');
    console.log(`Presets: ${Object.keys(PRESETS).join(', ')}`);
    console.log(`Stacks: ${STACKS.join(', ')}, all`);
    return 0;
  }
  try {
    const stack = getArg(args, '--stack') || 'css';
    const asJson = args.includes('--json');
    let spec;
    if (getArg(args, '--stiffness') !== undefined || getArg(args, '--damping') !== undefined) {
      spec = fromPhysics({
        stiffness: Number(getArg(args, '--stiffness')),
        damping: Number(getArg(args, '--damping')),
        mass: Number(getArg(args, '--mass') ?? 1),
        name: getArg(args, '--name') || 'custom',
      });
    } else if (getArg(args, '--duration') !== undefined) {
      spec = spring({
        durationMs: Number(getArg(args, '--duration')),
        bounce: Number(getArg(args, '--bounce') ?? 0),
        mass: Number(getArg(args, '--mass') ?? 1),
        name: getArg(args, '--name') || 'perceptual',
      });
    } else {
      spec = spring(getArg(args, '--preset') || args.find((a) => !a.startsWith('-')) || 'default');
    }
    if (asJson) {
      const tokens = stack === 'all' ? Object.fromEntries(STACKS.map((s) => [s, formatSpring(spec, s)])) : { [stack]: formatSpring(spec, stack) };
      console.log(JSON.stringify({ spec, tokens }, null, 2));
    } else {
      console.log(formatSpring(spec, stack));
    }
    return 0;
  } catch (err) {
    console.error(`Error: ${err.message}`);
    return 1;
  }
}

const isMain = process.argv[1] && path.resolve(process.argv[1]) === path.resolve(fileURLToPath(import.meta.url));
if (isMain) process.exitCode = runCli(process.argv);
