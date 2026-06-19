/**
 * panel.js — the "Appearance" control deck.
 *
 * Data-driven from the palette and direction configs. Reads and writes the
 * settings store; everything else (the page CSS, the three.js stage) reacts
 * to that store, so this module only concerns itself with input + reflecting
 * current state.
 */

import { PALETTES } from '../config/palettes.js';
import { DIRECTIONS } from '../config/directions.js';
import { getState, setState, subscribe } from '../state.js';

function el(tag, attrs = {}, children = []) {
  const node = document.createElement(tag);
  for (const [k, v] of Object.entries(attrs)) {
    if (k === 'class') node.className = v;
    else if (k === 'text') node.textContent = v;
    else if (k.startsWith('on')) node.addEventListener(k.slice(2).toLowerCase(), v);
    else node.setAttribute(k, v);
  }
  for (const child of [].concat(children)) {
    if (child) node.appendChild(child);
  }
  return node;
}

export function initPanel() {
  const toggle = el('button', {
    class: 'panel-toggle',
    'aria-expanded': 'false',
    'aria-controls': 'appearance-panel',
    onclick: () => setOpen(!isOpen),
  }, [
    el('span', { class: 'panel-toggle__dot', 'aria-hidden': 'true' }),
    el('span', { text: 'Appearance' }),
  ]);

  // ---- Palette swatches ----
  const swatchButtons = PALETTES.map((p) =>
    el('button', {
      class: 'swatch',
      type: 'button',
      'data-palette': p.id,
      'aria-pressed': 'false',
      'aria-label': `${p.name} palette`,
      onclick: () => setState({ palette: p.id }),
    }, [
      el('span', { class: 'swatch__chips' }, [
        el('span', { class: 'swatch__chip', style: `background:${p.field.a}` }),
        el('span', { class: 'swatch__chip', style: `background:${p.field.b}` }),
        el('span', { class: 'swatch__chip', style: `background:${p.field.c}` }),
      ]),
      el('span', { class: 'swatch__name', text: p.name }),
    ]),
  );

  const paletteField = el('div', { class: 'field' }, [
    el('div', { class: 'field__label' }, [el('span', { text: 'Palette' })]),
    el('div', { class: 'swatches' }, swatchButtons),
  ]);

  // ---- Direction segments ----
  const segmentButtons = DIRECTIONS.map((d, i) =>
    el('button', {
      class: 'segment',
      type: 'button',
      'data-direction': d.id,
      'aria-pressed': 'false',
      onclick: () => setState({ direction: d.id }),
    }, [
      el('span', { class: 'segment__id', text: String(i + 1).padStart(2, '0') }),
      el('span', { class: 'segment__body' }, [
        el('span', { class: 'segment__name', text: d.name }),
        el('span', { class: 'segment__desc', text: d.desc }),
      ]),
    ]),
  );

  const directionField = el('div', { class: 'field' }, [
    el('div', { class: 'field__label' }, [el('span', { text: 'Visual' })]),
    el('div', { class: 'segments' }, segmentButtons),
  ]);

  // ---- Intensity slider ----
  const intensityValue = el('span', { class: 'field__value', text: '70%' });
  const intensityInput = el('input', {
    class: 'range',
    type: 'range',
    min: '0',
    max: '100',
    step: '1',
    'aria-label': 'Intensity',
    oninput: (e) => setState({ intensity: Number(e.target.value) / 100 }),
  });
  const intensityField = el('div', { class: 'field' }, [
    el('div', { class: 'field__label' }, [
      el('span', { text: 'Intensity' }),
      intensityValue,
    ]),
    intensityInput,
  ]);

  // ---- Motion toggle ----
  const motionSwitch = el('button', {
    class: 'toggle__switch',
    type: 'button',
    'aria-pressed': 'false',
    'aria-label': 'Reduced motion',
    onclick: () => setState({ reducedMotion: !getState().reducedMotion }),
  });
  const motionField = el('div', { class: 'toggle' }, [
    el('div', {}, [
      el('div', { class: 'toggle__text', text: 'Reduced motion' }),
      el('div', { class: 'toggle__hint', text: 'Calm the field' }),
    ]),
    motionSwitch,
  ]);

  // ---- Assemble ----
  const closeBtn = el('button', {
    class: 'panel__close',
    type: 'button',
    'aria-label': 'Close appearance panel',
    text: '✕',
    onclick: () => setOpen(false),
  });

  const panel = el('aside', {
    id: 'appearance-panel',
    class: 'panel',
    role: 'dialog',
    'aria-label': 'Appearance',
    'aria-modal': 'false',
  }, [
    el('div', { class: 'panel__head' }, [
      el('div', {}, [
        el('h2', { class: 'panel__title', text: 'Appearance' }),
        el('p', { class: 'panel__sub', text: 'tune the field' }),
      ]),
      closeBtn,
    ]),
    paletteField,
    directionField,
    intensityField,
    motionField,
    el('div', { class: 'panel__footer' }, [
      el('span', { text: 'Settings persist on this device.' }),
    ]),
  ]);

  document.body.append(toggle, panel);

  // ---- Open / close ----
  let isOpen = false;
  function setOpen(next) {
    isOpen = next;
    panel.classList.toggle('is-open', next);
    toggle.setAttribute('aria-expanded', String(next));
    if (next) closeBtn.focus();
    else toggle.focus();
  }

  document.addEventListener('keydown', (e) => {
    if (e.key === 'Escape' && isOpen) setOpen(false);
  });
  document.addEventListener('pointerdown', (e) => {
    if (isOpen && !panel.contains(e.target) && !toggle.contains(e.target)) {
      setOpen(false);
    }
  });

  // ---- Reflect store state ----
  function render(state) {
    for (const btn of swatchButtons) {
      const on = btn.dataset.palette === state.palette;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    for (const btn of segmentButtons) {
      const on = btn.dataset.direction === state.direction;
      btn.classList.toggle('is-active', on);
      btn.setAttribute('aria-pressed', String(on));
    }
    const pct = Math.round(state.intensity * 100);
    intensityInput.value = String(pct);
    intensityValue.textContent = `${pct}%`;
    motionSwitch.setAttribute('aria-pressed', String(state.reducedMotion));
  }

  render(getState());
  subscribe(render);
}
