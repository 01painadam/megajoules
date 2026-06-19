/**
 * grid-visual.js — an energy heightfield.
 *
 * A wireframe terrain whose elevation is simplex noise over space and time —
 * energy rendered as landscape. A nod to spatial data: it reads like a live
 * surface model. Charge raises the relief; the pointer pushes a peak around.
 */

import * as THREE from 'three';
import { GLSL_NOISE } from './glsl-noise.js';

const SIZE = 18;
const SEGMENTS = 150;

export function createGridVisual() {
  const geometry = new THREE.PlaneGeometry(SIZE, SIZE, SEGMENTS, SEGMENTS);

  const uniforms = {
    uTime: { value: 0 },
    uCharge: { value: 0 },
    uDischarge: { value: 0 },
    uIntensity: { value: 0.7 },
    uPointer: { value: new THREE.Vector2(0, 0) },
    uColorA: { value: new THREE.Color('#19E3FF') },
    uColorB: { value: new THREE.Color('#FF2E9A') },
    uColorC: { value: new THREE.Color('#FFC53D') },
  };

  const material = new THREE.ShaderMaterial({
    uniforms,
    wireframe: true,
    transparent: true,
    depthWrite: false,
    blending: THREE.AdditiveBlending,
    vertexShader: /* glsl */ `
      uniform float uTime, uCharge, uDischarge, uIntensity;
      uniform vec2 uPointer;
      varying float vH;
      varying float vFade;
      ${GLSL_NOISE}
      void main(){
        vec3 p = position;
        float t = uTime * 0.22;
        float h = snoise(vec3(p.x * 0.18, p.y * 0.18, t));
        h += snoise(vec3(p.x * 0.5, p.y * 0.5, t * 1.3)) * 0.35;
        float amp = (0.7 + uCharge * 1.3 + uDischarge * 2.2) * (0.4 + uIntensity);
        h *= amp;
        float dp = distance(p.xy, uPointer);
        h += exp(-dp * dp * 0.35) * (0.7 + uCharge * 1.5);
        vec3 displaced = vec3(p.x, p.y, h);
        vH = clamp(h * 0.45 + 0.35, 0.0, 1.0);
        vec4 mv = modelViewMatrix * vec4(displaced, 1.0);
        vFade = clamp(1.0 - (-mv.z - 3.0) / 18.0, 0.0, 1.0);
        gl_Position = projectionMatrix * mv;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform vec3 uColorA, uColorB, uColorC;
      varying float vH;
      varying float vFade;
      void main(){
        vec3 col = mix(uColorA, uColorB, vH);
        col = mix(col, uColorC, smoothstep(0.62, 1.0, vH));
        gl_FragColor = vec4(col, vFade * 0.85);
      }
    `,
  });

  const mesh = new THREE.Mesh(geometry, material);
  mesh.rotation.x = -Math.PI / 2; // lay the plane flat; local +z becomes world up

  const target = {
    a: new THREE.Color('#19E3FF'),
    b: new THREE.Color('#FF2E9A'),
    c: new THREE.Color('#FFC53D'),
  };
  let chargeSmooth = 0;

  return {
    object3d: mesh,

    configureCamera(camera) {
      camera.position.set(0, 4.6, 8);
      camera.lookAt(0, 0.2, -2);
    },

    setPalette(field) {
      target.a.set(field.a);
      target.b.set(field.b);
      target.c.set(field.c);
    },

    setIntensity(value) {
      uniforms.uIntensity.value = value;
    },

    update(dt, ctx) {
      const speed = ctx.reducedMotion ? 0.18 : 1;
      uniforms.uTime.value += dt * speed;
      chargeSmooth += (ctx.charge - chargeSmooth) * Math.min(1, dt * 6);
      uniforms.uCharge.value = chargeSmooth;
      uniforms.uDischarge.value = ctx.discharge;

      // Map screen pointer into plane space (plane spans roughly ±SIZE/2).
      const px = ctx.pointer.x * (SIZE * 0.4);
      const py = -ctx.pointer.y * (SIZE * 0.4);
      uniforms.uPointer.value.x += (px - uniforms.uPointer.value.x) * Math.min(1, dt * 3);
      uniforms.uPointer.value.y += (py - uniforms.uPointer.value.y) * Math.min(1, dt * 3);

      uniforms.uColorA.value.lerp(target.a, Math.min(1, dt * 3));
      uniforms.uColorB.value.lerp(target.b, Math.min(1, dt * 3));
      uniforms.uColorC.value.lerp(target.c, Math.min(1, dt * 3));

      mesh.rotation.z += (ctx.pointer.x * 0.12 - mesh.rotation.z) * Math.min(1, dt * 1.5);
    },

    dispose() {
      geometry.dispose();
      material.dispose();
    },
  };
}
