/**
 * core-visual.js — the signature: a particle reactor core.
 *
 * Thousands of additive points form a breathing sphere. Charge expands and
 * heats it; discharge blows it outward in a burst. Colours come from the
 * active palette and are lerped smoothly on palette change.
 */

import * as THREE from "three";
import { GLSL_NOISE } from "./glsl-noise.js";

const BASE_COUNT = 11000;
const GOLDEN = Math.PI * (3 - Math.sqrt(5));

export function createCoreVisual() {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(BASE_COUNT * 3);
  const scales = new Float32Array(BASE_COUNT);

  for (let i = 0; i < BASE_COUNT; i++) {
    const t = i / BASE_COUNT;
    const inclination = Math.acos(1 - 2 * t);
    const azimuth = GOLDEN * i;
    const sinI = Math.sin(inclination);
    const dir = new THREE.Vector3(
      sinI * Math.cos(azimuth),
      sinI * Math.sin(azimuth),
      Math.cos(inclination),
    );
    // Bias toward the centre so additive blending blooms a bright core,
    // with a thinner halo of particles fading outward.
    const radius = 0.65 + Math.pow(Math.random(), 1.9) * 1.85;
    positions[i * 3] = dir.x * radius;
    positions[i * 3 + 1] = dir.y * radius;
    positions[i * 3 + 2] = dir.z * radius;
    scales[i] = 0.5 + Math.random() * 1.6;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));

  const uniforms = {
    uTime: { value: 0 },
    uCharge: { value: 0 },
    uDischarge: { value: 0 },
    uSize: { value: 22 },
    uPixelRatio: { value: Math.min(window.devicePixelRatio, 2) },
    uColorA: { value: new THREE.Color("#19E3FF") },
    uColorB: { value: new THREE.Color("#FF2E9A") },
    uColorC: { value: new THREE.Color("#FFC53D") },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uCharge, uDischarge, uSize, uPixelRatio;
      attribute float aScale;
      varying float vMix;
      varying float vGlow;
      ${GLSL_NOISE}
      void main(){
        vec3 dir = normalize(position);
        float r = length(position);
        float t = uTime * 0.28;
        float n = snoise(dir * 1.6 + t);
        float amp = 0.10 + uCharge * 0.55 + uDischarge * 1.1;
        float turb = snoise(dir * 4.2 + t * 1.8) * (0.05 + uCharge * 0.28 + uDischarge * 0.6);
        float radius = r + n * amp + turb;
        vec3 pos = dir * radius;
        vMix = clamp(n * 0.5 + 0.5 + uCharge * 0.25, 0.0, 1.0);
        vGlow = 0.4 + uCharge * 0.7 + uDischarge * 1.2;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        float size = uSize * aScale * (1.0 + uCharge * 0.8 + uDischarge * 1.6);
        gl_PointSize = size * uPixelRatio * (1.0 / -mv.z);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA, uColorB, uColorC;
      varying float vMix;
      varying float vGlow;
      void main(){
        vec2 uv = gl_PointCoord - 0.5;
        float d = length(uv);
        if (d > 0.5) discard;
        float soft = smoothstep(0.5, 0.0, d);
        vec3 col = mix(uColorA, uColorB, vMix);
        col = mix(col, uColorC, smoothstep(0.62, 1.0, vMix));
        float alpha = soft * (0.45 + vGlow * 0.55);
        gl_FragColor = vec4(col * vGlow, alpha);
      }
    `,
  });

  const points = new THREE.Points(geometry, material);

  // Smooth palette transitions: lerp current uniform colours toward targets.
  const target = {
    a: new THREE.Color("#19E3FF"),
    b: new THREE.Color("#FF2E9A"),
    c: new THREE.Color("#FFC53D"),
  };

  let chargeSmooth = 0;

  return {
    object3d: points,

    configureCamera(camera) {
      camera.position.set(0, 0, 5.4);
      camera.lookAt(0, 0, 0);
    },

    setPalette(field) {
      target.a.set(field.a);
      target.b.set(field.b);
      target.c.set(field.c);
    },

    setIntensity(value) {
      const count = Math.floor(BASE_COUNT * (0.35 + value * 0.65));
      geometry.setDrawRange(0, count);
      uniforms.uSize.value = 16 + value * 16;
    },

    update(dt, ctx) {
      const speed = ctx.reducedMotion ? 0.18 : 1;
      uniforms.uTime.value += dt * speed;
      chargeSmooth += (ctx.charge - chargeSmooth) * Math.min(1, dt * 6);
      uniforms.uCharge.value = chargeSmooth;
      uniforms.uDischarge.value = ctx.discharge;

      uniforms.uColorA.value.lerp(target.a, Math.min(1, dt * 3));
      uniforms.uColorB.value.lerp(target.b, Math.min(1, dt * 3));
      uniforms.uColorC.value.lerp(target.c, Math.min(1, dt * 3));

      points.rotation.y += dt * 0.1 * speed;
      const tiltX = ctx.pointer.y * 0.35;
      const tiltY = ctx.pointer.x * 0.35;
      points.rotation.x += (tiltX - points.rotation.x) * Math.min(1, dt * 2);
      points.rotation.z += (tiltY - points.rotation.z) * Math.min(1, dt * 2);
    },

    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
