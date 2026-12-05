**Title:** Experience 2.0: one continuous homepage, shared motion clock and technical SEO (E7)

This rebuilds the homepage as one continuous story, puts every scroll effect on a single motion clock, gives every route canonical metadata and factual structured data, and carries the same signature through the internal pages. Details and measurements: `docs/design/e7/MISSION_E7_HANDOFF.md`.

## What changes
- **Homepage: "The Thread".** One line of light runs from the robot's light, through the System Core, past every Studio service and Labs project, and ends at the gate in the closing landscape.
  - Studio is now a typographic index with prices. Labs is a horizontal run of projects showing their real release state.
  - The closing scene is pinned briefly while its depth layers move. The painted portal is lit from the artwork itself: light climbs the ring, the aperture warms, then the light runs down the path. It moves through four states (emerging, igniting, lit, settled), in both directions, and settles before the footer (E7.1).
  - The System Core has no visible chapter rail. Its floor now spans the whole section, and its motion is continuous between chapters (E7.1).
  - Without JavaScript or with reduced motion, the closing scene shows its composed final state.
- **Motion.** One `requestAnimationFrame` loop drives Lenis, the DOM scene progress and the System Core renderer in the same frame.
  - Lenis runs only with a fine pointer and motion allowed. Touch, keyboard and reduced motion stay native.
  - A scroll jump Lenis did not make itself is adopted immediately instead of being eased back.
- **Fix (already in production).** After any `#anchor` link, Back from another page changed the URL but kept the old page on screen. `HashHistory` gives those history entries router state.
- **SEO.** Every route now has a canonical URL, Open Graph and Twitter cards, and a social image.
  - Structured data: Organization and WebSite on every route; BreadcrumbList and Service on service pages, with no ratings or reviews.
  - The canonical origin defaults to `www.nuuvixx.com`. The sitemap lists exactly the 22 canonical routes.
- **Design system.** Instrument Serif italic (OFL) for accent words. Uppercase eyebrows are retired. Internal heroes end in the thread line. Editorial pages read as a single column.
- **Removed.** 16 dead components, plus framer-motion, gsap, @react-three/fiber and @react-three/drei.

## Verification
All run against a local production build; no screenshots were taken.
- **Pass:** `tsc`, `eslint`, `next build`, `tests/e7-experience.mjs`, `tests/e7-seo.mjs`, `tests/e6-layout.mjs` (updated to the new structure, same intents), `tests/e5-verify.mjs` (192/0), `tests/e4-axe.mjs` (0 violations), `tests/e4-scene.mjs`, `tests/mission-e1-smoke.mjs`, commerce 48/48.
- **Lighthouse not demonstrated:** the targets could not be shown on the development machine, which was under heavy outside load. Re-measure on the Vercel preview.

## Before merging
- Set `NEXT_PUBLIC_SITE_URL=https://www.nuuvixx.com` in Vercel production. Today the live sitemap lists URLs on the redirecting apex host, with a stray newline in them.
- Do the founder's visual review (checklist in the handoff).

🤖 Generated with [Claude Code](https://claude.com/claude-code)
