# Megajoules.dev

The personal lab of **Megan & AJ** — a bold, energy-themed landing page.

A megajoule is a real SI unit of energy, so the whole page is framed as **an
energy core you charge to exactly `1.000 MJ`**. Hold the pointer down anywhere
over the hero to charge it; reach a full charge and it discharges. The visuals
are three.js; the load sequence and counters are GSAP.

Everything is themeable live from the **Appearance** panel (top-right): six
colour palettes and three visual directions, with intensity and reduced-motion
controls. Your choices persist on the device.

## Run it locally

It uses native ES modules, so it must be served over HTTP (opening
`index.html` from `file://` will not work).

```bash
# any static server works — pick one
python3 -m http.server 8123      # then open http://localhost:8123
npx serve .                      # or http://localhost:3000
```

There is **no build step**. `three` and `gsap` load from a CDN via an
import map in `index.html`.

## Deploy

It's a static site — drop the folder on any static host:

- **Netlify / Vercel / Cloudflare Pages:** point at the repo, no build command,
  publish directory `.`
- **GitHub Pages:** push and enable Pages on the branch root.

> Tip: the CDN versions are pinned (`three@0.160.0`, `gsap@3.12.5`). If you'd
> rather not depend on a CDN in production, vendor those two files locally and
> update the import map.

## How it works

```
index.html            Markup + import map. Content is real HTML (works without JS).
styles/               base · hero · panel · sections  (palette = CSS custom properties)
src/
  main.js             Bootstrap. Applies settings to the page + stage (diffed).
  state.js            Tiny immutable settings store (localStorage-backed).
  config/
    palettes.js       Named colour systems (page tokens + field colours).
    directions.js     The selectable visual directions.
  three/
    stage.js          Renderer, camera, loop, and the charge "physics".
    core-visual.js    Particle reactor core (the signature).
    field-visual.js   Curl-noise plasma.
    grid-visual.js    Wireframe energy heightfield.
    glsl-noise.js     Shared simplex + curl noise (GLSL).
  ui/
    panel.js          The Appearance control deck (data-driven).
    readout.js        Charge interaction + live MJ counter.
    hero-intro.js     GSAP page-load power-up.
    reveal.js         Scroll reveals + "for scale" count-ups.
```

The page and the WebGL field share one source of truth: the `palettes.js`
entry sets both the CSS variables (so the whole page recolours) and the shader
uniforms (so the field recolours), tweened together.

## Make it yours

- **Copy / links:** edit `index.html` — the hero tagline, the two bios, the
  skill tags, and the `Résumé →` links (currently `href="#"`). The experiments
  section has three placeholder slots ready for real projects.
- **A new palette:** add an entry to `src/config/palettes.js`. It shows up in
  the panel automatically.
- **A new visual direction:** create `src/three/your-visual.js` exporting a
  factory with `{ object3d, configureCamera?, setPalette, setIntensity, update,
  dispose }`, register it in the `FACTORIES` map in `src/three/stage.js`, and
  add it to `src/config/directions.js`.

## Notes

- Respects `prefers-reduced-motion` (calmer field, no power-up animation) and
  exposes a manual toggle in the panel.
- Degrades gracefully: if WebGL is unavailable the content still renders and a
  small notice appears; if JS is disabled, a `<noscript>` block reveals
  everything the intro would have animated.
- Keyboard-accessible panel (Esc to close, visible focus rings).
