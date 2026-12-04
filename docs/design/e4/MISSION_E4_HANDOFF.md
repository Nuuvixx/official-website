# Mission E4: Immersive experience handoff

Branch `feat/cinematic-experience`, from `b1c73ab` (main). Nothing was pushed, merged or deployed.

Status legend: **Verified** means measured or observed in a browser on this machine. **Implemented, unverified** means the code exists but was not measured. **Partial**, **Blocked** and **Not done** mean what they say.

## 1. Executive summary

The homepage now has a scroll-driven 3D walkthrough. A procedural five-layer software system rotates, separates, is scanned for findings, scoped, repaired, verified and reassembled. Its six chapters follow the real Launch & Rescue engagement (assess, scope, repair, verify, hand over). Scroll position drives every state, so reverse scrolling replays the same states. The Launch & Rescue page reuses the same model as an interactive step selector.

- **Content without JavaScript or WebGL:** all copy is server-rendered and readable either way. One still per chapter, rendered from the scene, stands in when WebGL is unavailable.
- **Load cost:** three.js never loads with the page. Page-load JS rose 5 KB.
- **Accessibility:** axe reports zero WCAG A/AA violations across 24 routes at 1440 and 390 px. Six routes had violations at baseline; this branch fixes them.
- **Not met:** the Lighthouse targets were not measured, because Lighthouse is not installed (§18).
- **Design score:** an independent reviewer scored the first build **64/100** and the revised build **70/100**. A third round of fixes followed and has not been re-scored (§21).

## 2. Initial baseline (b1c73ab, production build, local)

| Route / width | FCP | LCP | CLS | Page height | Initial JS | Transfer |
|---|---|---|---|---|---|---|
| `/` 1440 unthrottled | 548 ms | 548 ms (hero img) | 0 | 3,208 px | 213 KB | 582 KB |
| `/` 390, 4× CPU, 150 ms RTT, 1.6 Mbps | 996 ms | 1,364 ms | 0.0024 | 4,114 px | 213 KB | 434 KB |

Source: `docs/design/screenshots/e4-baseline/metrics.json` and its screenshots. These are single lab runs, not field data. At baseline, axe found violations on `/studio/work`, `/studio/commerce`, `/studio/secure`, `/studio/creative`, `/studio/trade` and `/studio/bids`: an unlabelled file input, unfocusable scroll regions, and two contrast failures from leftover neon and red inline colours.

## 3. Tools, agents and skills actually used

- **Claude Code:** supervisor and the single design authority.
- **Two subagents:**
  - Creative research (web).
  - Independent design reviewer: two read-only passes.
- **Playwright 1.64:**
  - Chromium with ANGLE/D3D11 on the RTX 3050 Ti Laptop GPU (renderer string recorded in each JSON).
  - SwiftShader as the software-GL proxy for weak devices.
  - Used for all captures, motion benchmarks, videos and keyboard tests.
- **axe-core 4.x:** local package, already in `node_modules`.
- **ImageMagick 7.1:** WebP encoding and contact sheets.
- **Not available, so not used:**
  - Impeccable, UI/UX Pro Max, Unslop.
  - MCP servers: none configured.
  - Blender, FFmpeg on PATH, `gh`.
  - Lighthouse.
- **Generation tools:** no image or video generation was used. Every new image is a render of the procedural scene.

## 4. Creative research references

The research agent's findings, with sources:

- **Native sticky stage plus a custom progress function** ([motion.dev scroll docs](https://motion.dev/docs/scroll), [Builder.io WebGL scroll](https://www.builder.io/blog/webgl-scroll-animation)). Preferred over GSAP `pin`, because `pin` adds spacer DOM and needs refresh bookkeeping ([GSAP ScrollTrigger](https://gsap.com/docs/v3/Plugins/ScrollTrigger/)).
- **Demand rendering** ([three.js manual](https://threejs.org/manual/pages/rendering-on-demand.html)).
- **Exploded view on scroll** with a DPR cap ([iyO case study, Awwwards](https://www.awwwards.com/iyo-case-study-selling-the-worlds-first-audio-computer.html)).
- **Costs of image sequences and video scrubbing** ([CSS-Tricks](https://css-tricks.com/?p=308477), [all-intra video sizes](https://www.hontran.dev/blog/scroll-scrubbed-video-stutters-fix)).
- **CSS scroll-driven animations:** Baseline in Chrome, Edge, Firefox 159 and Safari 26 ([web.dev, Oct 2026](https://web.dev/blog/web-platform-10-2026)).
- **Reduced-motion techniques** C39 and SCR40 ([WCAG 2.3.3](https://w3c.github.io/wcag/understanding/animation-from-interactions)).
- **Not read:** both Codrops 2026 articles in the brief returned HTTP 403.
- **Licences:** three.js MIT, GSAP under the free Standard License, Lenis MIT, Motion MIT. Only three.js is used for the new work.

## 5. Concepts considered

| Concept | Metaphor | Verdict |
|---|---|---|
| A. The intelligent system (robot) | Peel the robot back to reveal its software layers | Rejected. The robot exists only as a flat ImageGen still, with no model, rig or depth. A coherent 3D disassembly would need generated frames, and no generation tool was available. Faking it from one image would look like the "unrelated images" the brief bans. |
| **B. Prototype to production (selected)** | A five-layer system (Interface, Integrations, Access, Data, Delivery) taken apart, inspected, fixed, checked and reassembled | Maps one-to-one onto the real engagement steps and the Launch & Rescue offer. It is buildable procedurally with no assets. Exploded views are the automotive technique the founder referenced. |
| C. The Nuuvixx core (logo) | The Studio and Labs mark as a 3D hub | Rejected as the main scene: a spinning logo explains nothing to a buyer. Kept in a light form: Studio and Labs strands draw into the mark and light per link. |
| D. Release circuit (SVG) | A scroll-drawn circuit from prototype to release | Rejected as the main scene: 2D, and the weakest at "meaningful 3D". The CSS strand drawing reuses its idea. |

## 6. Selected narrative

The homepage acts, as implemented:

1. **Hero (Act I):**
   - The approved composition, unchanged.
   - The release-pipeline card runs once through Assess, Scope, Repair, Verify and Release.
   - Scrolling into the walkthrough sinks and dims the hero.
2. **System Core (Acts II to IV):**
   - Chapter 01, "The gap", is Act II.
   - Chapters 02–06 are the transformation and the engagement process.
3. **Studio and Labs (Acts V and VI):** the existing approved section. One strand per service or project draws in on arrival and lights on hover or focus.
4. **Evidence (Act VII):** the existing sample workbench, already labelled as sample data, unchanged.
5. **Closing (Act VIII):**
   - A slow dolly toward the horizon gate.
   - Customer, collaboration and developer paths: Start a project inquiry, Talk to Nuuvixx, and the new "Developers: build with Labs on GitHub" link.

**Honesty choices:**
- The scene carries an "Illustrative model · not a client system" caption.
- Access deliberately has **no findings**, so the story does not imply that every system has security problems.
- The final copy says release "stays your decision" rather than promising success.

## 7. Technical architecture comparison

| Option | Verdict |
|---|---|
| Real-time three.js, procedural (chosen) | Labels and state come from the same timeline. The only assets are tiny stills. Reversible by construction. The cost is a lazy chunk of about 135 KB transfer. |
| Image sequence | Rejected. About 150 frames per state change are needed, MB-scale payload and decoded memory, and every copy or design change means a re-render. |
| Scroll-scrubbed video | Rejected. All-intra encoding is needed for smooth seeking (8–13 MB at 1280 px), Safari codec caveats apply, and FFmpeg is not on PATH. |
| CSS 3D transforms | Rejected as the main scene: no lighting, depth sorting or emissive states. It is used for the small 2.5D effects. |
| GSAP, R3F, Lenis | Not used for new work. Native sticky plus a damped progress value covers everything without scroll hijacking. R3F would add a second renderer abstraction. |

**Implementation:**

| Module | Role |
|---|---|
| `src/components/core/core-timeline.ts` | Pure functions: chapter position to state, with holds near each chapter centre. |
| `core-engine.ts` | Vanilla three.js: instanced modules with a per-instance emissive attribute, no shadows, no post-processing, no PMREM. Setup is async and yields to the main thread; uses `compileAsync`; full `dispose()` with `forceContextLoss()`. |
| `SystemCore.tsx` | Sticky stage, HUD and chapters. Loads only after the visitor scrolls and the section is within half a screen, at idle time. One on-demand rAF loop stops when settled, pauses offscreen or hidden, steps DPR down adaptively, falls back to the still on context loss, and reacts to resize via ResizeObserver. |
| `ProcessCore.tsx` | The same engine, centred, driven by a radio group. |

## 8. Prototype benchmark: what changed because of measurement

**Load trigger:**
- The first build loaded the engine on page load at 1440, because the section was within one viewport. JS went 213 → 353 KB, with an **869 ms** long task.
- Fixed by gating on first scroll plus `requestIdleCallback`.

**Engine setup:** performance marks located the cost.

| Step | Before | After |
|---|---|---|
| PMREM environment | 554 ms | removed; direct lighting only |
| First frame | 113 ms | — |
| Remaining setup | — | single task of about 83–90 ms |

## 9–10. Assets and licensing

| Asset | Origin | Size | Licence |
|---|---|---|---|
| `public/cinema/core-{gap,assess,scope,repair,verify,release}-wide.webp` (1600×900) | Rendered from the procedural scene by `tests/e4-poster.mjs`, encoded with ImageMagick at q72 | 15–35 KB each | Original, Nuuvixx |
| `public/cinema/core-*-mobile.webp` (780×1558) | Same, at q68 | 9.5–18.6 KB each | Original, Nuuvixx |
| Scene geometry, materials and scan texture | Procedural code in `core-engine.ts` | 0 KB of assets | Original |
| Existing robot, horizon and logo | Mission E3 assets, unchanged | — | See `docs/design/mission-e3-assets.md` |

Only the current chapter's still is fetched, because the others use `display: none` with `loading="lazy"`. Removed: `core-poster-*.webp`, superseded by the per-chapter stills.

**Historical commits:** each was inspected at source; nothing was reused.

| Commit | What it contains | Why not reused |
|---|---|---|
| `1543102` | VisionLayer and the "globe", a CSS radial-gradient sphere | A generic glowing sphere, which the brief bans |
| `b1b6420` | A mousemove canvas grid | Decorative cursor-driven motion |
| `415b4c3` | PixelTrailCursor | A cursor effect, explicitly banned |
| `99f52f8` / `2f7964a` | VoidClockHero: framer-motion parallax plus an animated TelemetryTerminal | Animated terminal output that pretends to be real execution is banned; the palette is the old cold one |

`ThreeUniverse.tsx`, also old, uses neon orbiting spheres with `OrbitControls`. These files remain unused in `src/components/home`, and deleting them is left to the owner.

## 11–12. Signature experience and scroll choreography (Verified)

Six chapters, each 82% of the stage height. In each chapter, the state transition happens in the middle 76% of the scroll between chapter centres, and each centre holds still.

| f | Chapter | Object | Signals |
|---|---|---|---|
| 0 | The gap | Layers misaligned and slightly exploded; one screen floats off its slot | Two broken conduits dangle |
| 0→1 | Assess | Rotates about 60°, explodes, labels appear | Amber scan sweeps top to bottom; findings light copper layer by layer |
| 1→2 | Scope | Camera closes in | Brackets close around the 5 findings; other modules dim |
| 2→3 | Repair | Misplaced and missing modules move or grow into place | Broken conduits extend and connect |
| 3→4 | Verify | Rotates further | Lavender scan sweeps bottom to top; layers flash, then read as verified |
| 4→5 | Hand over | Completes one full revolution while the layers reassemble | Conduits and edges warm; the amber floor ring lights |

**Navigation:**
- A rail of six links with `aria-current="step"` and a progress meter.
- A "Skip the walkthrough" link.
- CTAs on the last chapter.
- A visible "Model" line per chapter that states, in words, what the scene shows.

**Screenshots:**
- Progress states 0/25/50/75/100%, forward and reverse: `docs/design/screenshots/e4-after/core-1440-*.png` and `core-390-*.png`.
- Reduced motion: `reduced/`.
- No WebGL: `no-webgl/`.

**Videos:** `docs/design/e4/video/system-core-desktop-1440.webm` and `system-core-mobile-390.webm`. These are real Playwright recordings of the benchmark runs: wheel-scroll forward and back, fling, resize, and route changes.

## 13. Route-by-route status

| Route | E4 change | Status |
|---|---|---|
| `/` | System Core walkthrough; hero pipeline run; scroll-linked hero depth; strand drawing and per-link highlight; closing dolly; developer path | Verified |
| `/studio/launch-rescue` | Interactive process model (radio group, live legend, sticky on mobile); heading now "From assessment to handover." | Verified |
| `/studio/commerce` | File input labelled | Verified (axe) |
| `/studio/secure`, `/creative`, `/trade`, `/bids`, `/work` | Sample code regions focusable, with visible focus; neon and red inline overrides replaced with brand tokens | Verified (axe), visual spot-check only |
| `/studio`, `/labs`, `/products`, product pages, `/manifesto`, `/about`, `/contact`, `/studio/contact`, `/roadmap`, `/blog`, other info pages, 404 | No change. All pass axe and have no overflow at 1440 and 390 | Verified unchanged; **no new route-specific storytelling** (Not done) |

The brief's route ideas were not built: Secure boundary diagram, Commerce data-flow, Labs ecosystem, product presentations. I prioritised one verified signature scene and its reuse.

## 14–17. Screenshots and recordings

- Baseline: `docs/design/screenshots/e4-baseline/`.
- After: `docs/design/screenshots/e4-after/`, including full pages, scene states and `launch-rescue/`.
- Videos: `docs/design/e4/video/`.

Full-page screenshots cannot show sticky choreography; the per-state viewport captures are the real evidence.

## 18. Performance (lab, this machine, production build)

| Route / width | FCP | LCP | CLS | Initial JS | Page height |
|---|---|---|---|---|---|
| `/` 1440 | 424 ms | 424 ms | 0 | 219 KB (+6) | 6,985 px (baseline 3,208) |
| `/` 390 throttled | 1,056 ms | 1,408 ms | 0.0024 | 219 KB | 7,530 px (baseline 4,114) |
| `/studio/launch-rescue` 1440 | 152 ms | 152 ms | 0 | 234 KB (+21) | 4,046 px |
| `/studio/launch-rescue` 390 throttled | 760 ms | 760 ms | 0.0156 | 234 KB | 5,346 px |

Source: `docs/design/screenshots/e4-after/metrics.json`.

**Motion** (wheel scrolling through the full section; rAF interval distribution):

| Profile | Engine-init long tasks | Forward p50/p95/p99 | > 20 ms | Reverse p95 | State checks |
|---|---|---|---|---|---|
| RTX 3050 Ti, 1440 | 89 ms | 16.7 / 16.8 / 49.9 ms | 1.8% | 16.7 ms | Reverse lands on "gap"; fling and resize consistent; no overflow |
| RTX 3050 Ti, 390 | 80 ms | 16.7 / 16.7 / 33.4 ms | 1.3% | 16.8 ms | Same |
| SwiftShader + 4× CPU, 390 | 108, 63, 282 ms | 16.7 / 33.4 / 50 ms | 13.8% | 33.3 ms | Same |

Source: `docs/design/e4/motion-*.json`. No long tasks occurred during scrolling in any profile.

**Memory:** JS heap after forced GC across five home → studio → back round trips went 6.4 → 7.9 MB (1440), with growth slowing each cycle (+0.5, +0.4, +0.3, +0.2, +0.1). The renderer is disposed with `forceContextLoss()` on unmount. GPU memory was not measured directly, so no-leak is **not proven**.

**Not measured:** Lighthouse scores (**Blocked**: not installed; installing it needs your approval), INP (no field data), and real mobile hardware.

## 19. Accessibility and responsiveness (Verified, automated plus scripted)

- **axe-core, WCAG 2.0/2.1 A and AA:** 0 violations on 24 routes × 2 widths, including the homepage with the scene loaded mid-sequence (`docs/design/e4/axe-keyboard.json`).
- **Keyboard:**
  - The skip link becomes visible on focus and lands on `#studio-labs`.
  - Rail links reach their chapter.
  - The release CTAs become fully visible when focused.
  - In the Launch & Rescue radio group, arrows select and move focus, Home and End jump, and the live legend updates.
- **No horizontal overflow** on any route at 1440 or 390. The motion benchmark also resizes to 1008 px mid-sequence.
- **Reduced motion:** discrete states with no interpolation, no pointer parallax, and copy at full opacity. CSS scroll-driven effects are disabled.
- **No JavaScript:** all chapters, rail anchors and CTAs work (smoke test).
- **No WebGL / Save-Data:** per-chapter stills.
- **Not done:** manual screen-reader testing (NVDA, VoiceOver) and widths between 390 and 1440 beyond the 820 px smoke check.

## 20. Build, lint, type-check and tests

- `npm run build` ✓
- `npx tsc --noEmit` ✓
- `npx eslint src tests/e4-*.mjs` ✓ (0 problems)
- `node tests/mission-e1-smoke.mjs` ✓, run with `NUUVIXX_EXPECTED_EMAIL=nuuvixx@gmail.com`:
  - The local `.env` sets `NEXT_PUBLIC_CONTACT_EMAIL` to the fallback Gmail address. That made the assertion fail at baseline too.
  - The test now reads the expected address from that variable, defaulting to `hello@nuuvixx.com`.
- `node tests/e4-axe.mjs` ✓
- `tests/e4-scene.mjs`, `e4-motion.mjs`, `e4-capture.mjs` and `e4-poster.mjs` are evidence tools rather than pass/fail tests.

## 21. Independent critique

Round 1 scored **64/100**. Its top findings, all addressed in `cc89b14`:

1. Copy dead zones, and text over the rail.
2. The poster contradicted chapter 1.
3. Modules passed through the slabs when assembled.
4. Fault, repaired and released looked alike.
5. The Launch & Rescue heading and steps did not match.
6. Mobile rail and labels.
7. Screen-reader parity.
8. Length and the generic layer-stack motif.

### 21b. Round 2 (cc89b14): **70/100**

| Criterion | Score |
|---|---|
| Originality & brand (15) | 10 |
| Visual storytelling (20) | 14 |
| Motion & choreography (20) | 13 |
| 3D & technical (10) | 8 |
| Colour & art direction (10) | 7 |
| Responsive & accessible (10) | 7 |
| Performance (10, from measured files) | 8 |
| Commercial usability (5) | 3 |

**Status of the round-1 points:**
- Resolved: points 2, 3, 5 and 7.
- Mostly resolved: point 4.
- Partial: points 1, 6 and 8.

**New issues the reviewer raised in round 2:**
- The release ring was too large.
- The Scope chapter said "not every finding is a blocker" while the model fixed all five.
- The rail came after the chapters in the DOM.
- The first frame was not pinned.
- Three step vocabularies were in use.

### 21c. Round 3 (final commit): fixed, but not re-scored

- **Scope story:** one finding (Data) is now logged as a known risk instead of fixed. It keeps a quieter bracket and amber glow, reads "Verified · 1 risk logged", and is carried into the handover copy. The model, labels and copy now agree.
- **Release ring:** radius 2.8 → 2.0, so it sits under the slab footprint; faint on narrow screens.
- **Verify:** the lavender module fill is halved, and the scan sheet is smaller and dimmer.
- **Order and pinning:**
  - The HUD comes before the chapters in reading order.
  - Symmetric chapter padding centres chapter 1 when the stage pins.
- **Reduced motion on mobile:** cards get a solid backing.
- **Step names:**
  - The walkthrough and hero pipeline both end on "Hand over".
  - The walkthrough keeps a separate Verify chapter. In the Launch & Rescue data, verification sits inside Repair, so the two vocabularies still differ by that one step.
- **Launch & Rescue:** the model now accepts WebGL1, like the homepage.

**Points not addressed:**
- **Length:** still about 2.2× the baseline page height. I kept six chapters; merging chapters is a founder content decision.
- **Exploded view:** with clean assembly the take-apart is less dramatic (0.64 → 0.98 spacing).
- **Layer-stack motif:** still a familiar visual.
- **Scan sheet:** still a flat plane, not an edge sweep.

My own estimate for the final build would be speculative, so I don't give one. The last independent score is **70/100**, below the 85 target.

## 22. Refinements after critique

See the `cc89b14` commit message. Additional lab-driven fixes:
- Deferred engine load.
- Removed PMREM.
- Rail link names on mobile: a regression I introduced, which axe caught and I fixed.
- Opaque HUD band under the rail for reduced motion.

## 23. Remaining limitations and risks

- **Not built:** route-specific storytelling beyond Launch & Rescue (Secure, Commerce, Labs, products).
- **Not measured:**
  - Lighthouse.
  - Real mobile devices (iOS Safari sticky and `svh` behaviour in particular) and Firefox/Safari rendering.
  - GPU memory.
- **Weak devices:** p95 is 33 ms on the software-GL proxy. Adaptive DPR helps, but the scene is not guaranteed smooth on low-end Android.
- **No-JS:** visitors see only the "gap" still, because chapter switching needs JS. The text is complete.
- **Dependencies:** `@react-three/fiber`, `drei`, `@splinetool/*`, `@studio-freight/lenis`, `gsap` and `framer-motion` remain in package.json. Most look unused by current routes. An audit is recommended; nothing was removed here.
- **Dead code:** old home components (VoidClockHero, ThreeUniverse, VisionLayer, PixelTrailCursor and others) remain unused in `src/components`.

## 24. Dependencies

None added or removed. three 0.185.1 was already a dependency.

## 25–27. Git

| Commit | Change |
|---|---|
| `a7ab495` | System Core walkthrough |
| `cc89b14` | Critique round |
| (final) | Round-3 fixes, final evidence, handoff document |

- **Author:** `Ritinpaul Singh <148937812+Ritinpaul@users.noreply.github.com>`, the identity used by every prior commit on this repository. It was set per commit; your git config is unchanged.
- **Co-author trailer:** Claude.
- **Not pushed, no PR:** `gh` is not installed and pushing was not authorised. The branch is review-ready locally.
- **Your untracked docs** and the `AGENTS.md` modification were left untouched and unstaged.

## 28. Local launch

```powershell
npm run build
npx next start -p 3002          # then open http://127.0.0.1:3002
# development: npx next dev -p 3003, open http://localhost:3003
# (Next 16 dev blocks 127.0.0.1 as a cross-origin dev host)
```

Evidence scripts expect the production server on port 3002, or `NUUVIXX_TEST_ORIGIN`.

## 29. Release recommendation

**Ready for founder review on a preview deployment. Not yet for production.**

Before merging:
1. Run Lighthouse (mobile and desktop) on a preview URL.
2. Check sticky behaviour and frame rate on one real iPhone and one mid-range Android.
3. Confirm the homepage length and chapter copy with the founder.

The commercial paths (Studio, Launch & Rescue, inquiry, email) are intact and tested.
