/**
 * state.js — a tiny immutable store for *settings* (palette, direction,
 * intensity, motion). Per-frame render values (charge, pointer, time) are
 * NOT kept here — they live in the render loop to avoid notifying
 * subscribers 60 times a second.
 *
 * `set` always produces a new object, never mutating the previous state.
 */

import { DEFAULT_PALETTE } from './config/palettes.js';
import { DEFAULT_DIRECTION } from './config/directions.js';

const STORAGE_KEY = 'megajoules.appearance';

const listeners = new Set();

let state = loadInitial();

function loadInitial() {
  const base = {
    palette: DEFAULT_PALETTE,
    direction: DEFAULT_DIRECTION,
    intensity: 0.7, // 0..1 — particle density / motion amount
    reducedMotion: prefersReducedMotion(),
  };
  try {
    const saved = JSON.parse(localStorage.getItem(STORAGE_KEY) || '{}');
    return { ...base, ...sanitize(saved) };
  } catch {
    return base;
  }
}

function sanitize(saved) {
  const out = {};
  if (typeof saved.palette === 'string') out.palette = saved.palette;
  if (typeof saved.direction === 'string') out.direction = saved.direction;
  if (typeof saved.intensity === 'number') {
    out.intensity = Math.min(1, Math.max(0, saved.intensity));
  }
  if (typeof saved.reducedMotion === 'boolean') out.reducedMotion = saved.reducedMotion;
  return out;
}

function prefersReducedMotion() {
  return window.matchMedia('(prefers-reduced-motion: reduce)').matches;
}

function persist(next) {
  try {
    localStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({
        palette: next.palette,
        direction: next.direction,
        intensity: next.intensity,
        reducedMotion: next.reducedMotion,
      }),
    );
  } catch {
    /* storage unavailable (private mode etc.) — non-fatal */
  }
}

export function getState() {
  return state;
}

export function setState(patch) {
  const next = { ...state, ...patch };
  state = next;
  persist(next);
  listeners.forEach((fn) => fn(next));
}

export function subscribe(fn) {
  listeners.add(fn);
  return () => listeners.delete(fn);
}
