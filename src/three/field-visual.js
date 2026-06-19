/**
 * field-visual.js — curl-noise plasma.
 *
 * A volume of additive points advected by a divergence-free curl-noise field
 * computed on the GPU, so it churns endlessly like contained plasma. Charge
 * stretches the flow; discharge scatters it.
 */

import * as THREE from "three";
import { GLSL_NOISE, GLSL_CURL } from "./glsl-noise.js";

const BASE_COUNT = 14000;

export function createFieldVisual() {
  const geometry = new THREE.BufferGeometry();
  const positions = new Float32Array(BASE_COUNT * 3);
  const scales = new Float32Array(BASE_COUNT);

  for (let i = 0; i < BASE_COUNT; i++) {
    // Uniform-ish distribution inside a sphere of radius ~3.2
    const u = Math.random();
    const v = Math.random();
    const theta = u * Math.PI * 2;
    const phi = Math.acos(2 * v - 1);
    const r = 3.2 * Math.cbrt(Math.random());
    const sinP = Math.sin(phi);
    positions[i * 3] = r * sinP * Math.cos(theta);
    positions[i * 3 + 1] = r * sinP * Math.sin(theta);
    positions[i * 3 + 2] = r * Math.cos(phi);
    scales[i] = 0.5 + Math.random() * 1.5;
  }

  geometry.setAttribute("position", new THREE.BufferAttribute(positions, 3));
  geometry.setAttribute("aScale", new THREE.BufferAttribute(scales, 1));

  const uniforms = {
    uTime: { value: 0 },
    uCharge: { value: 0 },
    uDischarge: { value: 0 },
    uSize: { value: 20 },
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
      ${GLSL_CURL}
      void main(){
        vec3 base = position;
        float t = uTime * 0.12;
        vec3 c = curlNoise(base * 0.32 + vec3(0.0, t, 0.0));
        float reach = 0.7 + uCharge * 0.9 + uDischarge * 2.2;
        vec3 pos = base + c * reach;
        float speed = length(c);
        vMix = clamp(speed * 0.9 + uCharge * 0.2, 0.0, 1.0);
        vGlow = 0.35 + speed * 0.5 + uCharge * 0.5 + uDischarge;
        vec4 mv = modelViewMatrix * vec4(pos, 1.0);
        gl_PointSize = uSize * aScale * uPixelRatio * (1.0 / -mv.z);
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
        col = mix(col, uColorC, smoothstep(0.7, 1.0, vMix));
        gl_FragColor = vec4(col * vGlow, soft * (0.4 + vGlow * 0.5));
      }
    `,
  });

  const points = new THREE.Points(geometry, material);

  const target = {
    a: new THREE.Color("#19E3FF"),
    b: new THREE.Color("#FF2E9A"),
    c: new THREE.Color("#FFC53D"),
  };
  let chargeSmooth = 0;

  return {
    object3d: points,

    configureCamera(camera) {
      camera.position.set(0, 0, 7);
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
      uniforms.uSize.value = 14 + value * 16;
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

      points.rotation.y += dt * 0.06 * speed;
      const tiltX = ctx.pointer.y * 0.4;
      points.rotation.x += (tiltX - points.rotation.x) * Math.min(1, dt * 1.5);
      points.position.x +=
        (ctx.pointer.x * 0.6 - points.position.x) * Math.min(1, dt * 2);
      points.position.y +=
        (ctx.pointer.y * 0.4 - points.position.y) * Math.min(1, dt * 2);
    },

    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
