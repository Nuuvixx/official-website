# Mission E7.1 handoff: motion craftsmanship and cinematic continuity

**Verdict: READY FOR FINAL FOUNDER REVIEW.** Every required engineering check passes. The look and feel of the motion is yours to judge.

1. **Branch.** `feat/immersive-brand-experience`. E7 is not merged, so work continued on it. Baseline 409ead3; local only, not pushed.

2. **System Core.**
   - The rail and progress line are gone (item 3).
   - The ground now spans the whole section (item 4).
   - Motion is continuous (item 5).
   - The section background is now a wide, low horizon field instead of a spotlight, matching the page above and below.
   - The text-side shading is softer, so the ground reads continuously under the copy.
   - The fallback stills were re-rendered from the new scene.

3. **Stage navigation.**
   - The numbered rail and progress meter are removed from view, along with the 7rem they reserved.
   - The chapter links remain in the accessibility tree: `aria-current` marks the current chapter and they jump between chapters.
   - They appear as a compact list only while focused.
   - The "Illustrative model · not a client system" disclosure stays visible.

4. **Section-wide ground.**
   - The 5.4-unit polar disc and the 11-unit light pool are replaced by one 90-unit plane.
   - Its shader draws a 0.9-unit grid, polar rings near the system and a warm pool. All of it fades to transparent between 5 and 30 units, so the floor dissolves into the CSS horizon instead of ending at a disc or the canvas edge.
   - The model's proportions are unchanged.
   - It runs on the existing canvas and clock; no new loop.

5. **Motion.**
   - Before, each chapter used a smoothstep with holds, so speed dropped to zero at every chapter and the final segment spun 138°.
   - Now a smooth time remap slows to 35% of the average speed at each chapter centre, never stopping. A monotone cubic passes through the keyframes without overshoot. Rotation is one even turn of about 72° per chapter.
   - Verified numerically: yaw velocity is identical on both sides of every chapter (largest mismatch 3×10⁻⁷), and explode and misalign stay within their keyframe ranges.
   - The remap is strictly increasing, so reverse scrolling retraces the same path.
   - The rim light cools toward lavender while verifying, and the key light warms at handover.

6. **Closing scene.**
   - Removed: the rotating SVG rings, the pulsing core, the radial "dawn", the beam and the infinite mist drift.
   - The portal is now lit from the artwork itself: small windows onto the same image, brightened and masked to the ring (centre at 57.75%, 55%), the aperture and the pathway, all measured from its pixels.
   - Sequence: the landscape emerges from the dark, light climbs both sides of the ring from its lit base, the aperture warms, the horizon answers, and light runs down the path. Everything settles at p = 0.9, while the scene is still pinned.
   - States: emerging → igniting → lit → settled, identical in reverse.
   - Registration error is 0.02px at 390, 768, 1440 and 1920px.
   - The windows request the artwork only when the section is reached.

7. **Cause of the footer lag** (profiled with no GPU and 4× CPU throttle). The boundary had 50ms frames and two long animation frames (55 and 62ms), with only about 2ms of style and layout, so the cost was paint and compositing. The sources:
   - a full-stage `mix-blend-mode` layer;
   - a full-scene mask;
   - mist layers repainting as the scroll position changed;
   - four infinite animations (the hero scroll cue, the gate pulse and two mist drifts) still running with the footer on screen;
   - about 34vh of pinned scrolling after the scene had already finished, which read as a hesitation.

8. **Fix and evidence.**
   - Only `opacity` and `transform` change, on small promoted layers.
   - No blend modes, scene masks or infinite animations remain.
   - The pin is 50vh instead of 70vh, and the scene settles before it releases.
   - The scene ends in the footer's colour, and the footer's top rule is hidden on the homepage.
   - The scroll cue stops after the first scroll. The thread's travelling glow is reduced to a quiet point.
   - Same profile, three runs: 0 frames over 40ms (longest 33–34ms), 0 long animation frames, and nothing running at the footer.
   - With the GPU on: wheel scrolling at 16.8ms per frame (95th percentile).

9. **Responsive and reduced motion.**
   - Every width uses the wide artwork with a computed crop focus, so the portal stays centred on phones. The separate mobile image is no longer used.
   - Reduced motion: no pin and no camera movement; the scene is shown settled, with nothing animating.
   - No JavaScript: the painting with full content.

10. **Tests.** All pass:
    - `tsc`, `eslint`, `next build`.
    - `e71-motion` (new), `e7-experience`, `e6-layout`, `e7-seo` (22 routes), `e5-verify` (192/0), `e4-axe` (0 violations), `e4-scene` (no page errors), `mission-e1-smoke`, commerce 48/48.
    - Tests changed in step with the design, with the same intents:
      - The axe check now operates the chapter navigation by keyboard.
      - E7 and E6 use the new closing state names and layers.
      - E6 checks the gradient fade instead of the removed mask.

11. **Limitations.**
    - On a no-GPU, throttled device, the boundary still misses single refreshes (33ms frames): software compositing of a full-screen moving image.
    - The painting itself is not depth-separated; depth comes from the ridge and mist layers.
    - `public/cinema/horizon-mobile.webp` is now unused.
    - Fallback stills are about 10 KB larger each; only the current one is ever fetched.
    - No screenshots of the scene were supplied with the brief, so the work follows its written description.

12. **Commits.** 0dd9e5f (System Core), b607793 (closing scene and footer), plus this handoff.

13. **Launch.** `$env:NEXT_PUBLIC_SITE_URL="https://www.nuuvixx.com"; npm run build; npx next start -p 3002`, then open http://127.0.0.1:3002.
