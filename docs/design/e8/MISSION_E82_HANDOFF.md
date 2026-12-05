# Mission E8.2 handoff: seamless cinematic experience and signature signal

**Verdict: READY FOR FOUNDER REVIEW.** Every required engineering check passes. How it looks and moves is for you to judge.

1. **Baseline and branch.** Latest `origin/main` 5552d96 (PR #6), fast-forwarded cleanly. Branch `feat/seamless-signal-experience`, local only: not pushed, merged or deployed.

2. **Why the signal was faint and disconnected.** Codex replaced the single page-long line with four unrelated pieces, each on its own clock:
   - A hero-only SVG that drew with the hero's scroll value.
   - Straight vertical lines in the page gutters: 1.4px at 58% opacity over a 14% guide, partly faded out by masks. These were the "almost invisible line beside the website".
   - A 3-point, 1px WebGL line in the Core (WebGL lines cannot be thicker).
   - A portal animation keyed to its own scroll thresholds.

   Nothing tied the pieces together in position or in time.

3. **New architecture.**
   - **One timeline** (`src/components/motion/signal.ts`), driven by native scroll. The leading point rides 62% down the viewport.
   - **Four drawing layers.** They exist because each moves differently:
     - the hero layer, which follows the artwork's parallax;
     - the page overlay;
     - the Core stage plus the WebGL model, both pinned;
     - the landscape, which is pinned and has the camera move.
   - **Handover.** Each layer derives its progress from the same scroll windows, so the signal crosses from one layer to the next at the same point and the same instant.
   - **Cost.** Layout is measured only on resize, font load or port changes. Each frame is arithmetic plus changed values only. There are no React state updates and no new loop: everything runs on the existing conductor.
   - **Treatment.** A 2px amber-gold core (#ffc47e), a 7px halo at 20%, constant on-screen width and one leading point. Contrast is at least 9:1 on every background the line crosses.

4. **Hero origin.**
   - The tower's mast was located from the artwork's pixels: wide image (874, 489)→(873, 598), mobile image (133, 374)→(133, 456).
   - The anchor uses the same `object-fit: cover` maths as the image and mirrors the scene's scroll and pointer transform. Registration error is 0px at 390, 768, 1440 and 1920.
   - The beacon brightens once the signal leaves.
   - The hero layer sits above the artwork's shading and beneath the copy.
   - **Phones:** the tower stands behind the "Explore Studio" button. The line leaves through the gap under the buttons, passes beside the inquiry link and goes round the scroll cue. The phone hero scene no longer sinks on scroll (it still dims and scales), so the tower stays above that gap.

5. **System Core integration.** The stage layer carries the line from the top edge to a point above the model's Interface port, re-projected every frame. In the scene, fat lines (three.js `Line2`) follow the model's own conduits, occluded by the slabs they pass behind. The route:
   - **Assess:** down conduit column A with the assessment scan, stopping at the broken conduit under Data (the finding). It waits there through Scope.
   - **Repair:** rides the conduit as it reconnects, through Delivery and across the platform.
   - **Verify:** climbs column B with the verification scan. Each layer's outline and each conduit it has carried light up.
   - **Hand over:** straight down the reassembled stack and out through the release ring. The stage layer then carries it to the bottom edge.
   - **Unchanged:** the platform geometry, chapter states, removed rail and overlays, and the Launch & Rescue model (handover ring check passes).
   - **Reduced motion:** the model shows the whole route.

6. **Studio, Labs and the workbench.** The line runs:
   - down beside the Studio statement;
   - along the index's top rule;
   - down the service spine, where each service's tick lights;
   - along the Labs rule, where each project's status lights;
   - down the right gutter, where the workbench frame warms;
   - into the landscape.

   It crosses no copy or control at any tested width.

7. **Seamless environment.**
   - **Cause.** The landscape's top fade was a `::before` painted *beneath* the opaque artwork, so it never showed. The image's top row (#2d2b30) met the graphite page directly.
   - **Fix.** The workbench section now ends in a shared seam colour (#1e1c22). An eased atmosphere layer inside the scene, above the artwork, continues from it into the painted sky. The veil the landscape emerges from uses the same colour.
   - **Measurement.** The largest jump in mean row luminance across the boundary, with signal layers hidden: the live site measures **26.6**, this branch **1.35**. The other boundaries measure 1.0 to 1.6 (under 2 everywhere).

8. **Ring activation.**
   - The signal crosses the sky to the painted ring's apex, (894, 487) on an ellipse fitted to the ring band: centre (894, 612), radii 115 × 125.
   - Only after it lands does light run down both sides of the actual rim. The ring band and the ground beneath it then warm.
   - The ring settles at p ≈ 0.92, still pinned, and reverses identically. Nothing animates once settled.
   - The removed road light ran behind the closing paragraph. No orb, sun, HUD rings or pulsing remain.
   - **Phones:** the closing copy covers the ring, so it now arrives over the settled scene (p 0.80 to 0.88). Focus shows it at once.

9. **Performance** (no GPU, 4× CPU throttle, wheel through Lenis):
   - Workbench→landscape, ring activation and landscape→footer: p95 17ms, 0 frames over 33ms, no long animation frames, nothing running at the footer. The E7.1 footer check also passes.
   - Hero exit and Core entry show long frames from loading and compiling the WebGL scene. Attribution and counts match the live site under the same profile (cold: 33 vs 34 frames over 50ms).

10. **Responsive, reduced motion, no WebGL, no JavaScript.**
    - **Widths:** 320 to 1920 pass, with no horizontal overflow.
    - **Reduced motion:** the whole route is drawn and still, with no travelling point.
    - **No WebGL:** the stills remain and the stage line meets fixed points.
    - **No JavaScript:** the content and the settled, lit ring are shown.

11. **Build and regression.** All pass:
    - `tsc`, `eslint`, `next build`.
    - `e82-signal` (new), `e82-performance` (new), `e81-signal`, `e7-experience`, `e71-motion`, `e6-layout`.
    - `e5-verify` (192 pages, 0 failures), `e4-axe` (0 violations), `e4-scene`, `e8-release`, `e7-seo` (22 routes).
    - `mission-e1-smoke` (run on a fresh server, since `e8-release` deliberately trips the inquiry rate limit), commerce 48/48.

    Older tests changed in step with the design, with the same intents.

12. **Remaining limitations.**
    - On phones and some tablet crops, the tower stands behind hero copy. The origin is exact but partly hidden there.
    - On phones, the chapter cards scroll over the Core stage line (the line is beneath them).
    - Without WebGL there is no in-model line, and the stills were not regenerated.
    - The landscape painting is still flat; depth comes from the camera move and layers.

13. **Commits.** cfd4bc9 (environment), c611180 (signal), 4ada02f (tests), plus this handoff.

14. **Launch.**

    ```powershell
    $env:NEXT_PUBLIC_SITE_URL="https://www.nuuvixx.com"; npm run build; npx next start -p 3002
    ```

    Then open http://127.0.0.1:3002.
