# Catmax Design Studio: independent concept

An interactive 3D cat-enclosure configurator and supporting website, prepared by **ANEN Builds** as a
concept for CATMAX Australia. It is **not** an official CATMAX product, quotation or order, and it
transmits nothing to anyone.

## Run it

```bash
npm install
npx playwright install chromium     # only needed for e2e / render capture
npm run dev                         # http://localhost:3000
# production check
npm run build && npm start
```

| Command | What it does |
| --- | --- |
| `npm run typecheck` / `npm run lint` | TypeScript (strict) and ESLint |
| `npm test` | 54 Vitest unit tests (geometry, rules, accessories, quote, serialisation, PDF) |
| `npm run test:e2e` | 36 Playwright tests (needs a build; starts `next start` on :3101) |
| `npm run assets` | Re-downloads the CC0 textures, HDRI and models |
| `npm run renders` | Regenerates `public/renders/*` from the live 3D scenes (server on :3100, or `BASE_URL=…`) |
| `npm run perf` | Prints JS/page weight and time-to-3D |

## Routes

`/` · `/enclosures` · `/enclosures/{backyard,patio,balcony,caboodle}` · `/accessories` · `/gallery` · `/about` · `/contact` · `/faq` · `/demo` (client presentation) · `/configurator` · `/quote`

Configurator deep links: `?kind=backyard|patio|balcony|caboodle`, `?preset=<id>`, `?d=<versioned share token>`.

## Architecture

```
src/lib/units.ts            mm everywhere; metres only at the render boundary
src/lib/catalog/            verified products, accessories, rates (single pricing module), sources
src/lib/config/             types, demo constraints, defaults/presets, normalize (one pipeline), validate, zod schema, serialize
src/lib/geometry/           pure model builder: dims, frames, members, nets, slots, placement/collision
src/lib/quote/              quote engine, request schema, summary, submission seam
src/lib/export/             PDF (jsPDF, lazy) and downloads
src/lib/store/              Zustand store (history, persistence, saved designs), memoised derive()
src/components/scene/       React Three Fiber: instanced frame, net shader, accessories, world, camera rig
src/components/configurator UI panels, viewport (WebGL detection, context loss, fallback), quote flow
```

The UI and 3D scene consume **one** authoritative `DesignConfig`. Every change runs through
`finalizeConfig()` (clamp, repair, reconcile accessory slots), then `buildModel()` → `validateDesign()` →
`buildQuote()` (memoised per config). Tests assert the geometry that was actually built in the three.js
graph, not just the state.

### Look and motion

* **Real CC0 assets** from [Poly Haven](https://polyhaven.com) (credits in `public/assets/CREDITS.md`, reproducible with `node scripts/fetch-assets.mjs`): PBR textures for lawn, render, slate, pavers, fence, metal roof and concrete; a daytime HDRI sky for lighting and reflections; photoscanned glTF planters, plants, bench, outdoor table set, watering can and a concrete cat statue used as a cat-sized scale reference. Two tree models were tried and dropped (96-205 MB each).
* **Realism pass** (`src/components/scene/Effects.tsx`, `Lawn.tsx`): screen-space ambient occlusion (N8AO), SMAA, filmic tone-mapping and a faint vignette; a procedural lawn (mowing stripes, tiling break-up in the shader) with ~2,200 instanced grass tufts; 4096 shadow maps. Effects switch on automatically only on real GPUs: software renderers (SwiftShader, as in headless CI) and touch devices skip them. Override with `?fx=on|off`.
* **GSAP** (ScrollTrigger + SplitText, `src/lib/gsap.ts`, `src/components/motion/`, `src/components/home/`): a pinned, scroll-scrubbed 3D hero where the enclosure builds itself as you scroll, a pinned horizontal-scroll collection, masked line reveals, scrubbed word highlighting, counters, parallax and magnetic buttons. All of it falls back to static content under `prefers-reduced-motion`, without WebGL, and without JavaScript.

Netting is a fragment shader (physical-mm diamond mesh, derivative anti-aliasing) on one quad per
panel; the whole frame is ≤ 8 instanced draw calls.

## Status and limits (read this)

Verified in this repo: the commands above pass (lint, typecheck, build, 54 unit, 36 e2e on desktop
Chromium and a Pixel 7 profile), including all 8 required widths without horizontal overflow.
**Not verified:** real GPUs/devices (headless Chromium uses software WebGL, so frame rates are not
representative), Safari/Firefox, real iOS/Android touch hardware, screen readers, automated contrast audit.
Dark mode was checked by eye on two screens only.

Things CATMAX would need to supply or approve: see `/demo` and `docs/DATA-SOURCES.md`. In short: real
engineering limits, custom-enclosure pricing, confirmed Caboodle dimensions/GST, imagery and 3D models, an
authorised submission endpoint (`src/lib/quote/submit.ts` is the seam; it is off unless
`NEXT_PUBLIC_CATMAX_QUOTE_ENDPOINT` **and** `NEXT_PUBLIC_CATMAX_QUOTE_AUTHORISED=yes` are set).

Known limitations: no demonstration cat model; shadcn/ui's CLI was not used (components are hand-written
on Radix primitives in the same style); accessory placement is slot-based (click snap points), not free
drag; custom enclosures use a rectangular footprint only; the house, yard and fence are generic.

---

## Author & maintainer

**Enis Gjini** — Full-Stack Engineer & founder of [ANEN Builds](https://anenbuilds.com)  
Kosovo · Available worldwide

I build software for products that don't fit into templates — real-time 3D configurators, custom commerce platforms, business software and AI-powered tools — from the first interface to the infrastructure behind it.

**Catmax Design Studio — 3D Cat Enclosure Configurator** is part of my project portfolio. It is built with Next.js, React, Three.js, Tailwind, TypeScript. See [AUTHOR.md](AUTHOR.md) for my full profile.

[GitHub](https://github.com/enisgjinii) · [Portfolio](https://enis-gjini.framer.website/) · [ANEN Builds](https://anenbuilds.com) · [LinkedIn](https://linkedin.com/in/enisgjinii) · [hello@enis.dev](mailto:hello@enis.dev)
