/**
 * Zero-dependency browser Web Animations helper with reduced-motion guard,
 * retargetable transitions, bounded stagger, and exit helpers.
 */

const activeSlots = new WeakMap();
const DEFAULT_EASING = 'cubic-bezier(0.22, 1, 0.36, 1)';
const DEFAULT_DURATION_MS = 280;
const REDUCED_FADE_MS = 100;

export function prefersReducedMotion() {
  if (typeof window === 'undefined' || typeof window.matchMedia !== 'function') {
    return false;
  }
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function getSlotMap(el) {
  let map = activeSlots.get(el);
  if (!map) {
    map = new Map();
    activeSlots.set(el, map);
  }
  return map;
}

function normalizeKeyframes(keyframes) {
  if (Array.isArray(keyframes)) return keyframes;
  if (keyframes && typeof keyframes === 'object') return [keyframes];
  return [];
}

function stripSpatialProps(frames) {
  return frames.map((frame) => {
    const clean = { ...frame };
    delete clean.transform;
    delete clean.translate;
    delete clean.scale;
    delete clean.rotate;
    return clean;
  });
}

function applyFinalFrame(el, frames) {
  const last = frames.at(-1);
  if (!last || !el || !el.style) return;
  for (const [prop, val] of Object.entries(last)) {
    if (prop === 'offset' || prop === 'easing' || prop === 'composite') continue;
    if (prop.startsWith('--')) {
      el.style.setProperty(prop, String(val));
    } else if (prop in el.style) {
      el.style[prop] = String(val);
    }
  }
}

export function cancelMotion(el, slot = 'default') {
  if (!el) return;
  const map = activeSlots.get(el);
  if (!map) return;
  const anim = map.get(slot);
  if (anim) {
    try {
      anim.cancel();
    } catch {
      // Ignore already-canceled animations in older Web Animations implementations.
    }
    map.delete(slot);
  }
}

export function animateElement(el, keyframes, options = {}) {
  const {
    slot = 'default',
    duration = DEFAULT_DURATION_MS,
    delay = 0,
    easing = DEFAULT_EASING,
    fill = 'none',
    reducedFade = true,
  } = options;
  const frames = normalizeKeyframes(keyframes);
  if (!el || frames.length === 0) return Promise.resolve();

  cancelMotion(el, slot);
  const reduced = prefersReducedMotion();
  const canAnimate = typeof el.animate === 'function';
  if (!canAnimate || (reduced && !reducedFade)) {
    if (fill === 'forwards' || fill === 'both') applyFinalFrame(el, frames);
    return Promise.resolve();
  }

  const effectiveFrames = reduced ? stripSpatialProps(frames) : frames;
  const hasVisibleProps = effectiveFrames.some((f) => Object.keys(f).some((k) => !['offset', 'easing', 'composite'].includes(k)));
  if (!hasVisibleProps) {
    if (fill === 'forwards' || fill === 'both') applyFinalFrame(el, frames);
    return Promise.resolve();
  }

  const effectiveDuration = reduced ? Math.min(duration, REDUCED_FADE_MS) : duration;
  const anim = el.animate(effectiveFrames, {
    duration: effectiveDuration,
    delay: reduced ? 0 : delay,
    easing: reduced ? 'linear' : easing,
    fill,
  });
  const map = getSlotMap(el);
  map.set(slot, anim);

  return anim.finished
    .then(() => {
      if (map.get(slot) === anim) map.delete(slot);
    })
    .catch(() => {
      if (map.get(slot) === anim) map.delete(slot);
    });
}

export function retarget(el, toKeyframes, options = {}) {
  if (!el) return Promise.resolve();
  const targetFrames = normalizeKeyframes(toKeyframes);
  const target = targetFrames.at(-1);
  if (!target) return Promise.resolve();

  const canRead = typeof window !== 'undefined' && typeof window.getComputedStyle === 'function';
  const start = {};
  if (canRead && !prefersReducedMotion()) {
    const computed = window.getComputedStyle(el);
    for (const key of Object.keys(target)) {
      if (key === 'offset' || key === 'easing' || key === 'composite') continue;
      if (key === 'transform' || key === 'opacity' || key === 'clipPath' || key === 'filter') {
        start[key] = computed[key];
      }
    }
  }
  const merged = Object.keys(start).length > 0 ? [start, target] : [target];
  return animateElement(el, merged, { fill: 'forwards', ...options });
}

export function staggerIn(elements, keyframes, options = {}) {
  const list = Array.from(elements || []).filter(Boolean);
  if (list.length === 0) return Promise.resolve();
  const {
    staggerStepMs = 35,
    maxSpreadMs = 240,
    ...rest
  } = options;
  const defaultFrames = [
    { opacity: 0, transform: 'translate3d(0, 10px, 0)' },
    { opacity: 1, transform: 'translate3d(0, 0, 0)' },
  ];
  const frames = normalizeKeyframes(keyframes || defaultFrames);
  const step = list.length > 1 ? Math.min(staggerStepMs, maxSpreadMs / (list.length - 1)) : 0;
  return Promise.all(
    list.map((el, idx) =>
      animateElement(el, frames, {
        slot: `stagger-${idx}`,
        delay: Math.round(idx * step),
        fill: 'both',
        ...rest,
      }),
    ),
  );
}

export async function exitElement(el, keyframes, options = {}) {
  if (!el) return;
  const { remove = false, hide = false, ...rest } = options;
  const defaultExit = [
    { opacity: 1, transform: 'translate3d(0, 0, 0)' },
    { opacity: 0, transform: 'translate3d(0, 6px, 0)' },
  ];
  await animateElement(el, keyframes || defaultExit, {
    duration: 180,
    fill: 'forwards',
    ...rest,
  });
  if (remove && typeof el.remove === 'function') {
    el.remove();
  } else if (hide && el.style) {
    el.hidden = true;
  }
}
