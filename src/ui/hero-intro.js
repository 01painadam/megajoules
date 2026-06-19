/**
 * hero-intro.js — the page-load power-up.
 *
 * Splits the wordmark into letters, raises them in, and spins the core up to a
 * full megajoule and back down to rest — the counter follows the core's charge
 * for free via the stage frame callback. Honours reduced motion by jumping to
 * the rested state.
 */

import gsap from 'gsap';

function splitChars() {
  const lines = document.querySelectorAll('[data-split]');
  const chars = [];
  lines.forEach((line) => {
    const text = line.textContent;
    line.textContent = '';
    for (const ch of text) {
      const span = document.createElement('span');
      span.className = 'char';
      span.textContent = ch;
      line.appendChild(span);
      chars.push(span);
    }
  });
  return chars;
}

export function runIntro(stage, { reducedMotion }) {
  const chars = splitChars();
  const readout = document.querySelector('.readout');
  const tagline = document.querySelector('.hero__tagline');
  const hint = document.querySelector('[data-hint]');
  const cue = document.querySelector('.scroll-cue');

  if (reducedMotion) {
    gsap.set([chars, readout, tagline, hint, cue], { clearProps: 'all' });
    gsap.set([readout, tagline, hint, cue], { opacity: 1, y: 0 });
    gsap.set(chars, { opacity: 1, yPercent: 0 });
    document.body.classList.remove('is-loading');
    return;
  }

  // Hide the pieces the timeline will reveal, then drop the loading guard.
  gsap.set(chars, { opacity: 0, yPercent: 115 });
  gsap.set([readout, tagline, hint, cue], { opacity: 0, y: 14 });
  document.body.classList.remove('is-loading');

  stage.setManual(true);
  stage.setCharge(0);

  const charge = { v: 0 };
  const tl = gsap.timeline({ defaults: { ease: 'power3.out' } });

  tl.to(readout, { opacity: 1, y: 0, duration: 0.6 }, 0.1)
    .to(chars, { opacity: 1, yPercent: 0, duration: 0.9, stagger: 0.045 }, 0.15)
    .to(
      charge,
      {
        v: 1,
        duration: 1.6,
        ease: 'power2.inOut',
        onUpdate: () => stage.setCharge(charge.v),
      },
      0.25,
    )
    .to(
      charge,
      {
        v: 0,
        duration: 1.1,
        ease: 'power2.out',
        onUpdate: () => stage.setCharge(charge.v),
        onComplete: () => stage.setManual(false),
      },
      '>-0.1',
    )
    .to(tagline, { opacity: 1, y: 0, duration: 0.7 }, '<0.1')
    .to(hint, { opacity: 1, y: 0, duration: 0.7 }, '<0.15')
    .to(cue, { opacity: 1, y: 0, duration: 0.7 }, '<0.1');
}
