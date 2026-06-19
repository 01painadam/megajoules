# Megajoules.dev — project guide

Personal landing page and lab for **Megan** (frontend) and **AJ** (GIS / spatial
dataviz). Energy-themed; the domain is a pun on the SI unit of energy. It will
grow to host small experiments and their résumés.

This is a **personal project** that happens to live under the WRI workspace — it
is not a WRI/client initiative, so the workspace artifact/naming conventions in
`../../CLAUDE.md` do not apply here.

## Stack & hard constraints

- **No build step.** Static site: native ES modules with `three` and `gsap`
  loaded from a **pinned CDN import map** in `index.html`.
- Must be served over HTTP (`python3 -m http.server 8123`) — ES modules won't
  load from `file://`.
- Keep it deployable to any static host (Netlify / Vercel / Cloudflare Pages /
  GitHub Pages) with **no build command**. Don't introduce a bundler without a
  good reason; if you do, vendor `three`/`gsap` and drop the import map.

## Architecture

- `src/state.js` — immutable settings store (palette, direction, intensity,
  reduced-motion), persisted to localStorage. **Per-frame render state** (charge,
  pointer, time) lives in the render loop in `src/three/stage.js`, *not* the
  store, so subscribers aren't notified 60×/second.
- `src/config/palettes.js` — each palette drives **both** the page CSS custom
  properties **and** the shader uniforms. Keep those two in sync.
- `src/three/` — `stage.js` owns the renderer/camera/loop and the charge
  "physics"; each visual is a self-contained factory.
- `src/ui/` — `panel.js` (Appearance deck, data-driven), `readout.js` (charge
  interaction + MJ counter), `hero-intro.js` (GSAP load sequence), `reveal.js`.

## Conventions

- Many small, focused files; immutable updates (no in-place mutation of shared
  objects — the per-frame loop context is the deliberate exception).
- Always preserve the quality floor: `prefers-reduced-motion` handling, visible
  keyboard focus, the `<noscript>` reveal, and the WebGL-unavailable fallback.

## Adding things

- **Palette** → add an entry to `src/config/palettes.js` (auto-appears in panel).
- **Visual direction** → a factory in `src/three/` implementing
  `{ object3d, configureCamera?, setPalette, setIntensity, update, dispose }`,
  registered in `FACTORIES` (`src/three/stage.js`) and `src/config/directions.js`.
- **Copy / links** → `index.html`. Placeholders awaiting real content: both
  `Résumé →` links (`href="#"`) and the three experiment slots.

## Verifying visuals

Shaders can be smoke-tested headlessly: Chrome `--headless=new` with
`--use-gl=angle --use-angle=swiftshader --enable-unsafe-swiftshader` +
`--remote-debugging-port`, driven over CDP (Node 22 has a built-in `WebSocket`).
`Page.captureScreenshot` returns a PNG you can inspect.

See `README.md` for full run / deploy / customize docs.
