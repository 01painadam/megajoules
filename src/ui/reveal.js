/**
 * reveal.js — scroll-triggered reveals + the "for scale" count-ups.
 * Uses IntersectionObserver (no GSAP scroll plugin needed).
 */

import gsap from 'gsap';
import { getState } from '../state.js';

function format(value, decimals) {
  return value.toFixed(decimals);
}

function countUp(scope) {
  const targets = scope.querySelectorAll('[data-count]');
  const reduced = getState().reducedMotion;
  targets.forEach((node) => {
    const end = parseFloat(node.dataset.count);
    const decimals = parseInt(node.dataset.decimals || '0', 10);
    if (Number.isNaN(end)) return;
    if (reduced) {
      node.textContent = format(end, decimals);
      return;
    }
    const proxy = { v: 0 };
    gsap.to(proxy, {
      v: end,
      duration: 1.4,
      ease: 'power2.out',
      onUpdate: () => {
        node.textContent = format(proxy.v, decimals);
      },
    });
  });
}

export function initReveal() {
  const els = document.querySelectorAll('[data-reveal]');
  if (!('IntersectionObserver' in window)) {
    els.forEach((el) => el.classList.add('in'));
    return;
  }
  const io = new IntersectionObserver(
    (entries) => {
      for (const entry of entries) {
        if (!entry.isIntersecting) continue;
        entry.target.classList.add('in');
        countUp(entry.target);
        io.unobserve(entry.target);
      }
    },
    { threshold: 0.2, rootMargin: '0px 0px -10% 0px' },
  );
  els.forEach((el) => io.observe(el));
}
