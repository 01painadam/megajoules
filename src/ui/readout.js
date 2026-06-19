/**
 * readout.js — the charge interaction + the live MJ counter.
 *
 * Holding the pointer down anywhere over the hero charges the core; releasing
 * lets it bleed away. Reaching a full megajoule fires a discharge: a flash and
 * a brief "DISCHARGE" readout. All page content remains available without ever
 * charging, so this is enhancement, not a gate.
 */

import gsap from "gsap";
import { getState } from "../state.js";

const IGNORE = "a, button, input, label, .panel, .panel-toggle";

export function initReadout(stage) {
  const valueEl = document.querySelector("[data-readout]");
  const fillEl = document.querySelector("[data-charge-fill]");
  const flashEl = document.querySelector(".flash");
  const hintEl = document.querySelector("[data-hint]");

  let holdUntil = 0;
  let hintDismissed = false;

  function inHero() {
    return window.scrollY < window.innerHeight * 0.9;
  }

  function dismissHint() {
    if (hintDismissed || !hintEl) return;
    hintDismissed = true;
    gsap.to(hintEl, { opacity: 0, y: 6, duration: 0.5, ease: "power2.out" });
  }

  function onPointerDown(e) {
    const target = e.target;
    if (target instanceof Element && target.closest(IGNORE)) return;
    if (!inHero()) return;
    stage.startCharge();
    dismissHint();
  }

  function onPointerUp() {
    stage.stopCharge();
  }

  window.addEventListener("pointerdown", onPointerDown);
  window.addEventListener("pointerup", onPointerUp);
  window.addEventListener("pointercancel", onPointerUp);
  window.addEventListener("blur", onPointerUp);

  stage.onFrame(({ charge }) => {
    if (fillEl) fillEl.style.right = `${(1 - charge) * 100}%`;
    if (!valueEl) return;
    if (performance.now() < holdUntil) return; // keep "DISCHARGE" visible
    valueEl.textContent = charge.toFixed(3);
    valueEl.classList.remove("is-peak");
  });

  stage.onDischarge(() => {
    holdUntil = performance.now() + 650;
    if (valueEl) {
      valueEl.textContent = "DISCHARGE";
      valueEl.classList.add("is-peak");
    }
    const peak = getState().reducedMotion ? 0.28 : 0.85;
    gsap.fromTo(
      flashEl,
      { opacity: 0 },
      {
        opacity: peak,
        duration: 0.09,
        yoyo: true,
        repeat: 1,
        ease: "power2.out",
      },
    );
  });
}
