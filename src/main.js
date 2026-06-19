/**
 * main.js — bootstrap.
 *
 * Applies settings to both the page (CSS custom properties) and the three.js
 * stage, reacting to the store. Settings changes are diffed so dragging the
 * intensity slider never rebuilds the whole visual.
 */

import { createStage } from './three/stage.js';
import { initPanel } from './ui/panel.js';
import { initReadout } from './ui/readout.js';
import { runIntro } from './ui/hero-intro.js';
import { initReveal } from './ui/reveal.js';
import { getState, subscribe } from './state.js';
import { getPalette } from './config/palettes.js';

const root = document.documentElement;

function applyPalette(palette) {
  for (const [key, value] of Object.entries(palette.css)) {
    root.style.setProperty(key, value);
  }
  const meta = document.querySelector('meta[name="theme-color"]');
  if (meta) meta.setAttribute('content', palette.css['--bg']);
}

function showFallback() {
  const fallback = document.querySelector('.webgl-fallback');
  if (fallback) fallback.hidden = false;
  document.body.classList.remove('is-loading');
}

function setYear() {
  const el = document.querySelector('[data-year]');
  if (el) el.textContent = `© ${new Date().getFullYear()}`;
}

function boot() {
  setYear();
  initReveal();
  initPanel();

  const canvas = document.getElementById('stage');
  let stage = null;
  try {
    stage = createStage(canvas);
  } catch (err) {
    console.warn('[megajoules] energy core disabled:', err.message);
    showFallback();
  }

  // Reactive settings → page + stage. Diffed so each concern updates only
  // when its slice actually changes.
  let prev = null;
  function onState(state) {
    if (!prev || prev.palette !== state.palette) {
      applyPalette(getPalette(state.palette));
      if (stage) stage.setPalette(getPalette(state.palette));
    }
    if (stage) {
      if (!prev || prev.direction !== state.direction) stage.setDirection(state.direction);
      if (!prev || prev.intensity !== state.intensity) stage.setIntensity(state.intensity);
      if (!prev || prev.reducedMotion !== state.reducedMotion) {
        stage.setReducedMotion(state.reducedMotion);
      }
    }
    prev = state;
  }

  onState(getState());
  subscribe(onState);

  if (stage) {
    initReadout(stage);
    try {
      runIntro(stage, { reducedMotion: getState().reducedMotion });
    } catch (err) {
      console.warn('[megajoules] intro skipped:', err.message);
      document.body.classList.remove('is-loading');
    }
  }
}

if (document.readyState === 'loading') {
  document.addEventListener('DOMContentLoaded', boot);
} else {
  boot();
}
