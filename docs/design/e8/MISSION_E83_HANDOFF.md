# Mission E8.3 handoff: System Core 2.0, the anatomy of reliable software

**Verdict: READY FOR FOUNDER REVIEW.** Every required engineering check passes. Whether the model looks premium is for you to judge: nothing here was checked visually (no screenshots, video or AI visual review).

1. **Baseline and branch.**
   - Branch `feat/system-core-detailing`, local only: not pushed, merged or deployed.
   - It is stacked on the unmerged E8.2 branch (HEAD 06d1114), which sits on `origin/main` 5552d96 (PR #6). The E8.2 work must merge first, or the two branches are reviewed together.

2. **Tools used.**
   - Native Claude Code file, search and shell tools.
   - Playwright, for structured measurement.
   - three.js 0.185 utilities already installed: `ExtrudeGeometry`, `LatheGeometry`, `mergeGeometries`, `Line2`.
   - Not used: Blender, a glTF pipeline, React Three Fiber, Drei, GSAP or Motion, external agents. No new dependencies and no purchases.

3. **Modelling approach.**
   - **Procedural catalogue.** `src/components/core/core-components.ts` builds every assembly in code from a small kit: bevelled rounded-rectangle extrusions, panels, frames, lathe profiles, rings, hex bolts and status lights.
   - **Six material roles.** Each assembly splits into body, titanium, copper, glass, recess and light.
   - **Merging.** Static parts are merged per role per layer, which costs one draw call per material per layer.
   - **Findings** (the faulty assemblies the story moves) keep their own meshes and materials.
   - **Payload.** No model files are downloaded, and the scene still loads on demand.

4. **Components per layer.** Findings per layer are unchanged: 1, 2, 0, 1, 1.
   - **Interface:**
     - browser and dashboard console displays, and the checkout display (the finding);
     - a phone in a cradle;
     - three control trays.

     Each display has a hinged, tilted screen showing a text-free interface.
   - **Integrations:**
     - API gateway (finned, with four service ports);
     - payment processor (the finding: a chip package with leads, unseated from its socket);
     - message queue (stacked trays with a relay mast);
     - webhook relay (hook receiver);
     - data exchange (coupled endpoints);
     - external connector (the finding: a plug, absent from its socket).
   - **Access** (no findings):
     - the trust-boundary rail;
     - authentication module (a recessed shield with a keyway);
     - vault (banded drum, dial and handle);
     - access gate;
     - permission switch bank.
   - **Data:**
     - primary database (three machined drums);
     - replica (two drums);
     - recovery store (the logged risk, with a snapshot clamp);
     - backup reel in a cradle.
   - **Delivery:**
     - CI/CD track with build (gear), test (probe pins) and release (lever) stages;
     - three-blade server rack;
     - monitoring display;
     - deploy rail;
     - production bridge (the finding: a hub with an open bore on the central axis).

5. **Industrial detailing.**
   - Micro-bevelled housings, recessed screens and ports, vent slots, titanium footings, contact leads and pins, bands and grooves.
   - **Plates:**
     - an inset titanium edge band, side seams and six hex fasteners;
     - titanium-ringed sockets top and bottom at both conduit columns and the central port;
     - copper traces that join each layer's assemblies to each other and to the conduits.
   - **"Lite" model (phones):** fewer segments, fewer leads and fins, and the finest hardware dropped (port contacts, individual vents, dial ticks, track sleepers).

6. **Materials and lighting.**
   - **Housings:** graphite, standard material.
   - **Titanium and copper:** brushed titanium and copper are matcaps generated in code (two 256px textures). They read as polished metal without the 550 ms environment map that was rejected earlier.
   - **Screens:** smoked-glass screens are glossy dark surfaces with one 1024×512 interface texture.
   - **Recesses:** dark recess material.
   - **Status lights:** unlit.
   - **Scene lights:** unchanged.

7. **Animation of components.** It runs on the existing timeline, with no new loop. Assemblies that aren't findings dim during Scope, as before.

   | Stage | What happens |
   |---|---|
   | The gap | The checkout display hangs off the plate and the payment processor sits rotated and lifted out of its socket. The connector and the bridge are missing, leaving empty sockets. |
   | Assess | As the scan reveals each finding it lifts slightly off its seat. Its housing runs hot (copper) and its contacts and status light turn amber. |
   | Scope | Brackets close in around the findings. |
   | Repair | Findings reseat in order. Missing parts appear above their sockets and are lowered in. Lights cool to ivory. |
   | Verify | Lights turn lavender. |
   | Hand over | Lights turn amber. The recovery store stays flagged as the logged risk. |

8. **Golden signal.**
   - The route and its 28 points are unchanged.
   - On Interface, the signal now runs along a copper trace from the entry port to column A. The control trays were moved off that line, because the old row stood in its path.
   - A per-frame allocation in the signal update was removed.
   - The model check confirms:
     - no assembly stands within 0.09 of a conduit column;
     - nothing but the bridge comes within 0.1 of the central axis;
     - the bridge's bore keeps 0.055 clear for the handover drop.
   - `e81-signal` and `e82-signal` pass: one journey, joins ≤ 4.19px, reverses.

9. **Launch & Rescue.** It shares the engine and inherits the model; phones get the lighter model. The handover ring check in `e81-signal` passes at 1440, 860, 390 and 320. The route layout is unchanged.

10. **Before and after.**
    - **Desktop and phone** (RTX 3050 Ti laptop, `tests/e83-core.mjs`; records in `core-baseline.json` and `core.json`):

      | | Before | After, desktop | After, phone (lite) |
      |---|---|---|---|
      | Draw calls (worst chapter) | 26 | 69 | 69 |
      | Triangles | 12.9k | 56k | 28k |
      | Geometries / textures / programs | 16 / 4 / 14 | 59 / 7 / 15 | 59 / 7 / 15 |
      | Scene build | 30 ms | 98 ms | 72 ms |
      | Shader compile | 142 ms | 133 ms | 23 ms |
      | First frame | 252 ms | 288 ms | 155 ms |
      | On-demand script | 143 KB | 158 KB | 158 KB |
      | Scrolling p95 | 16.7 ms | 16.7 ms | 16.7 ms |

      Budgets: 140 calls / 220k triangles desktop, 120 / 120k phone. Both have 0 frames over 33 ms.
    - **Weak device** (no GPU, 4× CPU, `e82-performance`).
      - At first, the full model doubled long frames entering the Core.
      - The engine now detects a software rasteriser (unmasked renderer string) and uses the lite model.
      - Core entry: 6–7 frames over 50 ms (E8.2 record: 9). Core exit: 2–5 (E8.2: 3).
      - Landscape, ring and footer stretches stay at 0.

11. **Responsive and fallbacks.**
    - Detail is chosen at load: "lite" at ≤ 730px or on a software renderer.
    - **Framing check (projected silhouettes):** the new assemblies never take the model out of the canvas, or past where the bare plates already reach.
      - The close handover framing already crops 7–9px off the top plate's back-right corner, and did before E8.3.
      - The screens were tilted back and the phone moved to the front so nothing extends that crop.
    - Reduced motion, no WebGL and no JavaScript are verified by `e5-verify`, `e82-signal` and `mission-e1-smoke`.

12. **Build and regression.** All pass:
    - `tsc`, `eslint`, `next build`;
    - `e83-core` (new), `e81-signal`, `e82-signal`, `e82-performance`;
    - `e4-scene`, `e4-axe` (0 violations), `e5-verify` (192 pages, 0 failures);
    - `e6-layout`, `e7-experience`, `e71-motion`, `e7-seo` (22 routes), `e8-release`;
    - `mission-e1-smoke` (fresh server), commerce 48/48.

    No existing assertion was changed.

13. **Files changed.**
    - `src/components/core/core-components.ts` (new).
    - `src/components/core/core-engine.ts`.
    - `src/components/core/SystemCore.tsx` and `ProcessCore.tsx`: one line each, passing the detail level.
    - `tests/e83-core.mjs` (new).
    - `docs/design/e8/core-baseline.json`, `core.json`, `performance.json`.

14. **Scope.** Only the System Core model, its materials, lighting and animation, its in-model signal anchors and its tests changed. The homepage, hero, navigation, typography, palette, backgrounds, Studio/Labs, workbench, page signal, landscape, portal, footer, commerce, routes, inquiry, backend, security and SEO are untouched. Test-run report churn in `docs/design/e7` was reverted, and `AGENTS.md` (regenerated by `next dev`) was left uncommitted.

15. **Remaining limitations.**
    - **Not judged visually.** How the assemblies read at camera distance and whether the materials feel premium are unverified until you look.
    - **Lighting.** Matcap metals don't respond to the scene's lighting changes (the lavender rim while verifying). Housings, glass and lights do.
    - **No-WebGL stills.** The still images used without WebGL show the previous model; they were not regenerated.
    - **Measured on one machine.** Performance figures come from one RTX 3050 Ti laptop and an emulated weak device, not real phones.

16. **Commits.** 0665946 (model), 77e5832 (measurement), plus this handoff.

17. **Draft PR.** Not created, because `gh` is not authenticated and nothing is pushed. Suggested title: "Enhance System Core with precision-modeled software architecture".

18. **Launch.**

    ```powershell
    $env:NEXT_PUBLIC_SITE_URL="https://www.nuuvixx.com"; npm run build; npx next start -p 3002
    ```

    Then open http://127.0.0.1:3002 (System Core on the homepage; Launch & Rescue at /studio/launch-rescue).
