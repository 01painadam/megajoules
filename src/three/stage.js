/**
 * stage.js — the three.js runtime.
 *
 * Owns the renderer, camera, animation loop and the charge "physics".
 * Visuals are swappable: each direction id maps to a factory that returns
 * { object3d, configureCamera?, setPalette, setIntensity, update, dispose }.
 *
 * Charge/pointer are per-frame render state and live here (not in the
 * settings store) so we never notify subscribers at 60fps.
 */

import * as THREE from "three";
import { createCoreVisual } from "./core-visual.js";
import { createFieldVisual } from "./field-visual.js";
import { createGridVisual } from "./grid-visual.js";

const FACTORIES = {
  core: createCoreVisual,
  field: createFieldVisual,
  grid: createGridVisual,
};

const CHARGE_TIME = 2.2; // seconds of holding to reach a full megajoule
const DECAY_TIME = 1.6; // seconds to bleed back to zero when released
const DISCHARGE_TIME = 0.9; // seconds for the burst to fade

export function createStage(canvas) {
  // Keep neon colours exactly as authored — no sRGB working-space shift.
  THREE.ColorManagement.enabled = false;

  let renderer;
  try {
    renderer = new THREE.WebGLRenderer({
      canvas,
      antialias: true,
      alpha: false,
      powerPreference: "high-performance",
    });
  } catch (err) {
    throw new Error("WebGL unavailable: " + err.message);
  }
  if (!renderer.getContext())
    throw new Error("WebGL context could not be created");

  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
  renderer.setSize(window.innerWidth, window.innerHeight);

  const scene = new THREE.Scene();
  const camera = new THREE.PerspectiveCamera(
    55,
    window.innerWidth / window.innerHeight,
    0.1,
    100,
  );
  camera.position.set(0, 0, 5.4);

  const clock = new THREE.Clock();

  const engine = {
    pointer: { x: 0, y: 0 },
    pointerTarget: { x: 0, y: 0 },
    charge: 0,
    charging: false,
    locked: false, // true between full charge and release, blocks re-charge
    discharge: 0,
    intensity: 0.7,
    reducedMotion: false,
    introHold: false, // intro drives charge directly; pause auto physics
  };

  const frameSubs = new Set();
  const dischargeSubs = new Set();

  let active = null;
  let currentField = null;

  function mount(directionId) {
    const factory = FACTORIES[directionId] || FACTORIES.core;
    const next = factory();
    if (active) {
      scene.remove(active.object3d);
      active.dispose();
    }
    active = next;
    scene.add(active.object3d);
    if (active.configureCamera) active.configureCamera(camera);
    if (currentField) active.setPalette(currentField);
    active.setIntensity(engine.intensity);
  }

  function triggerDischarge() {
    engine.discharge = 1;
    engine.charge = 0;
    engine.charging = false;
    engine.locked = true;
    dischargeSubs.forEach((fn) => fn());
  }

  function stepCharge(dt) {
    if (engine.introHold) return; // intro is driving charge directly
    if (engine.charging && !engine.locked) {
      engine.charge += dt / CHARGE_TIME;
      if (engine.charge >= 1) {
        engine.charge = 1;
        triggerDischarge();
      }
    } else if (!engine.charging) {
      engine.charge = Math.max(0, engine.charge - dt / DECAY_TIME);
    }
    if (engine.discharge > 0) {
      engine.discharge = Math.max(0, engine.discharge - dt / DISCHARGE_TIME);
    }
  }

  function render() {
    const dt = Math.min(clock.getDelta(), 0.05);

    // Smooth the pointer for gentle parallax.
    engine.pointer.x +=
      (engine.pointerTarget.x - engine.pointer.x) * Math.min(1, dt * 4);
    engine.pointer.y +=
      (engine.pointerTarget.y - engine.pointer.y) * Math.min(1, dt * 4);

    stepCharge(dt);

    if (active) active.update(dt, engine);

    frameSubs.forEach((fn) =>
      fn({ charge: engine.charge, discharge: engine.discharge }),
    );

    renderer.render(scene, camera);
  }

  function handleResize() {
    const w = window.innerWidth;
    const h = window.innerHeight;
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2));
    renderer.setSize(w, h);
  }

  function handlePointerMove(e) {
    engine.pointerTarget.x = (e.clientX / window.innerWidth) * 2 - 1;
    engine.pointerTarget.y = -((e.clientY / window.innerHeight) * 2 - 1);
  }

  window.addEventListener("resize", handleResize, { passive: true });
  window.addEventListener("pointermove", handlePointerMove, { passive: true });

  renderer.setAnimationLoop(render);

  return {
    setDirection(id) {
      mount(id);
    },
    setPalette(palette) {
      currentField = palette.field;
      renderer.setClearColor(new THREE.Color(palette.field.bg), 1);
      if (active) active.setPalette(palette.field);
    },
    setIntensity(value) {
      engine.intensity = value;
      if (active) active.setIntensity(value);
    },
    setReducedMotion(value) {
      engine.reducedMotion = value;
    },
    startCharge() {
      if (engine.introHold) return;
      engine.charging = true;
    },
    stopCharge() {
      engine.charging = false;
      engine.locked = false;
    },
    setCharge(value) {
      engine.charge = Math.min(1, Math.max(0, value));
    },
    setManual(on) {
      engine.introHold = on;
      if (on) {
        engine.charging = false;
        engine.locked = false;
      }
    },
    onFrame(fn) {
      frameSubs.add(fn);
      return () => frameSubs.delete(fn);
    },
    onDischarge(fn) {
      dischargeSubs.add(fn);
      return () => dischargeSubs.delete(fn);
    },
    destroy() {
      renderer.setAnimationLoop(null);
      window.removeEventListener("resize", handleResize);
      window.removeEventListener("pointermove", handlePointerMove);
      if (active) {
        scene.remove(active.object3d);
        active.dispose();
      }
      renderer.dispose();
    },
  };
}
