# Mission E7 handoff: Experience 2.0

**Verdict: PARTIAL.** Every functional, accessibility, responsive and SEO check passes. The performance targets are not demonstrated: on this machine, under outside load, Lighthouse varies by up to 19 points between runs of the same build (item 14). Visual acceptance belongs to the founder.

1. **Start point.** `origin/main` at f18735b, fast-forwarded locally. Branch `feat/immersive-brand-experience`. The founder's unmerged `origin/feat/cinematic-finishing` (884b865) was merged in as 2a57524. It brought the closing camera, `metadataBase` and `site-origin.ts`. Identity: Ritinpaul Singh (noreply address, as in history).

2. **Reference findings** (landonorris.com, OFF+BRAND, Awwwards, Codrops/Gubrica, rickcreates, save.design; full source list in the session report).
   - The site is built on Webflow, with assets on `cdn.prod.website-files.com`.
   - Headings are real DOM text.
   - It has no sitemap: `/sitemap.xml` returns 404.
   - Accessibility is weak: no reduced-motion handling, unnamed icon links, Awwwards accessibility 7.0.
   - Techniques worth adapting:
     - one clock for scrolling and WebGL;
     - one progress value per section;
     - the DOM owns content and WebGL mirrors it;
     - a single recurring motif;
     - a thin serif set against a heavy sans for accent words;
     - deliberate stillness;
     - the closing scene as the camera's destination.

3. **Verified versus reported.**
   - VERIFIED: Webflow asset host; Rive asset naming; DOM headings; sitemap 404.
   - REPORTED by third parties, not verified (script tags were stripped from fetches): GSAP, Three.js, Lenis on one GSAP ticker, a fluid-simulation mask, Draco-compressed helmet, MSDF text.

4. **Creative direction: "The Thread".** One line of warm light carries the visitor from the robot's light, through the System Core, past every service and project, to the gate on the horizon. It turns lavender through Labs. It says "from prototype to production" without a label.
   - Rejected: a persistent full-page WebGL world. The mobile render cost and the risk to LCP and maintenance were too high.

5. **Continuity.**
   - The homepage is one background field with one light direction, not separately styled sections. Sections only add soft pools of light.
   - Seven acts: hero → System Core (gap, assess, scope, repair, verify, hand over) → Studio index → Labs → workbench → horizon.
   - Compositions vary: a typographic index with prices, a horizontal run of projects, a full-width instrument, a pinned landscape.
   - Every internal route opens the same way: its hero ends in the thread line, which draws in once on load.

6. **Motion architecture.**
   - `conductor.ts` runs the only `requestAnimationFrame` loop. In each frame it advances Lenis, writes `--p` and `data-state` for each scene, then calls the System Core renderer, the thread and the hero parallax.
   - The loop stops when nothing moves.
   - Lenis (MIT) runs only with a fine pointer and no reduced-motion preference. Touch, keyboard, find-in-page and reduced motion stay native, and nothing hijacks scrolling.
   - Fixed: Lenis pulled jumps it did not make back to its old target; they are now adopted immediately.
   - Fixed: a site-wide Next.js App Router gap. After any `#anchor` link, Back from another page changed the URL but kept the old page on screen. The bug is already in production. `HashHistory.tsx` fixes it.
   - Removed: framer-motion, gsap, @react-three/fiber, @react-three/drei and 16 dead components.

7. **Signature interaction.** The thread is drawn from runtime anchors, so it follows the real layout at every width. Each Studio service gains a tick, and each Labs status dot lights, as the light reaches it. It retracts when scrolling up.
   - The System Core exploded-view walkthrough is kept. It now runs on the shared clock with tighter easing, so wheel input is not smoothed twice.

8. **Closing scene.** The original artwork is one flattened image. It is not claimed to have depth layers. The scene is pinned for 170vh, and these independent layers move at different rates:
   - the artwork, with a camera move;
   - two mist bands;
   - an original procedural foreground ridge;
   - dawn light;
   - SVG gate rings aligned to the painted portal through the cover-crop geometry;
   - a light beam.

   It has four observable states, which replay in reverse: dormant → aligning → active → open. Without JavaScript or with reduced motion, it shows the composed open state. The inquiry stays readable throughout.

9. **Typography.**
   - Geist stays for display and UI.
   - Instrument Serif italic is added for accent words only: OFL, self-hosted through `next/font`, 15.7 KB. Geist has no italic, so the old `<em>` was a synthetic slant.
   - The hero headline has one line-mask entrance; there are no generic fade-ups.

10. **Routes.** All 22 public routes plus the 404 are covered.
    - Rebuilt: the homepage.
    - Unified, but not individually recomposed: Studio, the five service pages, Launch & Rescue, Labs, projects, Work, Contact and the editorial pages. They share the thread line, the serif accents and the removal of eyebrows.
    - About, Manifesto, Careers and Community now read as a single column.

11. **Generic patterns removed.**
    - Uppercase eyebrows on the homepage, System Core, service pages, public pages, the systems template, forms, Labs and the process figure.
    - The decorative release-pipeline card, the four-icon capability strip, the scene caption and the diamond labels.
    - Kept: technical metadata in the 3D labels and validator, and truthful status labels ("Synthetic sample", "Research repository").

12. **Technical SEO.** `pageMetadata()` sets the following on every route:
    - a canonical URL;
    - Open Graph and Twitter cards;
    - a social image generated from the page title.

    Structured data:
    - every route: Organization and WebSite;
    - service pages: BreadcrumbList and Service with the published starting price;
    - no ratings, reviews or addresses.

    Other changes:
    - Titles name the work in the words people search with.
    - The canonical origin defaults to `https://www.nuuvixx.com`, because the apex domain 308-redirects there.
    - The sitemap lists exactly the 22 canonical routes. `/products` points its canonical at `/projects`.

13. **Founder actions (need account access).**
    - In Vercel production, set `NEXT_PUBLIC_SITE_URL=https://www.nuuvixx.com`. The live sitemap today lists `https://nuuvixx.com\n/...`: a stray newline, on the redirecting host.
    - After the deploy, in Search Console (www property): resubmit `/sitemap.xml`, run URL Inspection on `/`, `/studio`, `/studio/launch-rescue` and `/labs`, and request indexing.
    - Watch the brand query for confusion with "Nuvix" (an unrelated developer tool). Search does not show nuuvixx.com for its own brand yet.

14. **Performance** (Lighthouse 12, local production build). The machine was under outside load: about 2.5 GB RAM free; CPU benchmark 1384–1650, against 2629 at the end of E5.

    | Run | Before E7 | After E7 |
    |---|---|---|
    | Home, mobile | perf 55 · TBT 2270 ms | perf 51 / 51 · TBT 3164 / 3462 ms |
    | Home, desktop | perf 73 | perf 74 |
    | /studio/secure, mobile | perf 83 | perf 59 / 78 / 66 |

    Accessibility, best practices and SEO are 99–100 in every run, and CLS is 0.

    The large tasks Lighthouse lists without a script source do not reproduce in an unthrottled Chrome trace, where the largest task is 122 ms of initial style and layout. With 4× CPU throttling the homepage totals 0.6–0.7 s of long tasks. Wheel scrolling with Lenis runs at 16.7 ms per frame at the 95th percentile.

    Mobile home transfer: script +4.3 KB, CSS +1.3 KB, font +15.7 KB. Lenis is not downloaded on touch devices.

    The mobile ≥90 and desktop ≥95 targets are not demonstrated. Re-measure on a Vercel preview with PageSpeed Insights.

15. **Responsive and accessibility.**
    - E5 matrix: 24 routes × 8 widths = 192 checks, 0 failures.
    - Axe: 48 route×width checks, 0 violations; skip link and keyboard flow intact.
    - E7 checks touch at 390 px, reduced motion, no JavaScript, anchors, and Back in both cases (plain, and after a hash).

16. **Results.** All pass: `tsc`, `eslint`, `next build`, `e7-experience`, `e7-seo` (22 routes), `e6-layout` (updated to the new structure with the same intents), `e5-verify`, `e4-axe`, `e4-scene`, `mission-e1-smoke` and commerce 48/48. No screenshots or videos were made.

17. **Dependencies and licences.**
    - Added: `lenis` 1.3 (MIT); Instrument Serif (SIL OFL 1.1, self-hosted).
    - Removed: framer-motion, gsap, @react-three/fiber, @react-three/drei.
    - The ridge, rings and thread are original code. No third-party artwork was added.

18. **Limitations.**
    - The closing artwork is still a single image. Its depth comes from the added layers, not from separating the painting.
    - Internal routes are unified rather than individually recomposed.
    - Lab performance is unproven (item 14).
    - After a hash link, Back returns to the anchor rather than the exact earlier position. Plain Back restores the exact position.
    - The `/studio/secure` Lighthouse runs are not comparable across the mission.
    - `public/robot_bg.png` (723 KB) is unreferenced.
    - Agent Desktop is not installed and was not used.

19. **Commits** (local only; not pushed, no PR):
    - 2a57524 merge of the founder branch
    - 7afe2bd dead code
    - dcbba77 SEO metadata
    - 6ec3647 motion clock and Back fix
    - a7d93c5 homepage
    - 6d1c7e6 route unification
    - b519c47 SEO suite
    - plus this handoff

    The PR description is in `docs/design/e7/PR_DESCRIPTION.md`.

20. **Launch.** `$env:NEXT_PUBLIC_SITE_URL="https://www.nuuvixx.com"; npm run build; npx next start -p 3002`, then open http://127.0.0.1:3002.

21. **Founder checklist.**
    - Scroll the homepage slowly with a mouse wheel, then with a trackpad: does the thread feel like one story?
    - Does the closing gate visibly wake and open, and is the copy still readable?
    - The serif accents in the hero and closing.
    - The Studio index and Labs on a phone.
    - One service page and About.
    - Reduced motion (OS setting).
    - Back after the hero's "From prototype to production" link.
