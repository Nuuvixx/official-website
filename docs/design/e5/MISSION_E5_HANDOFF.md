# Mission E5 handoff: design refinement and release verification

Branch `feat/cinematic-experience`. Commits d0d45dd to 34d502a, plus the commit that adds this file. Not pushed, not merged, not deployed.

1. **Scope delivered.** Type system, navbar, search, footer, service-page template, work page, Labs status labels, an honesty sweep of the copy, the validator palette, and a 12px floor for text across shared styles. The E4 homepage scene and composition are unchanged; on the homepage only type sizes and the chapter rail's touch targets changed.

2. **Typography.** Geist and Geist Mono are kept. Both are OFL, self-hosted and variable from 100 to 900, so they add no payload.
   - Rejected: Instrument Sans tops out at weight 700. Bricolage Grotesque is too quirky for the brand. Mona Sans is almost identical to Geist and is associated with GitHub. Funnel Display's weight range is limited. Satoshi and General Sans have unclear redistribution terms under the ITF FFL.
   - Founder comparison page: `docs/design/e5/font-preview.html`. Open it locally; it loads the candidates from Google Fonts only when opened.

3. **Type scale.** Tokens in `src/app/globals.css`:
   - Sizes: display 52–100px, plus title, h2, h3, h4, lead, body, body-lg, small, caption, label (12px floor), nav and button. All except the floor are fluid.
   - Also tokens for line-height, tracking, weight, measure (64ch), radius, surfaces and motion.
   - Headings use `text-wrap: balance`, body text uses `pretty`, and numbers use tabular figures.

4. **Navigation.** Follows the WAI-ARIA disclosure pattern.
   - Desktop: Studio and Labs open dropdowns, with an underline marking the active section.
     - Hover intent applies only on fine pointers.
     - Escape closes a menu and returns focus to its button; arrow keys move between links.
     - Menus close when a link is clicked or the route changes.
   - Mobile drawer: grouped links, scroll lock, focus on open, Escape to close.
   - The logo and wordmark are unchanged.

5. **Search.** The fake "Ask AI" streaming answer is removed. Search is now a native dialog with combobox and listbox semantics, an empty state and focus restore.
   - The dialog's code loads on demand: 17 scripts load before it opens.
   - framer-motion is no longer shipped on every route.

6. **Services.** `ServicePage.tsx` holds one data-driven template. Each of the five services keeps its own tone (secure lavender, commerce amber, creative rose, trade ivory, bids copper).
   - Shared sections: overview, demo, scope with a boundary note, process, pricing, FAQ (only one answer open at a time) and intake.
   - Pricing is unchanged. Removed as unsupported: the 24h, 48h and 3–5 day turnarounds, "Zero-Trust Guarantee", "100% royalty-free" and "real-world municipal".

7. **Work and Labs.** Every demo on /studio/work is labelled "Synthetic sample". Labs chips give each project's actual state: public site, public source, research repository or concept.

8. **Route matrix.** 24 routes × 8 widths (320, 375, 390, 768, 1024, 1280, 1440, 1920) = 192 page checks, **0 failures**. Each page was checked for status, horizontal overflow, a single visible h1, h1 clipping, text under 12px, targets under 24px and nav mode.
   - Routes: / · /studio · /studio/launch-rescue · /studio/secure · /studio/commerce · /studio/creative · /studio/trade · /studio/bids · /studio/work · /studio/contact · /labs · /projects · /products · /open-source · /research · /about · /manifesto · /roadmap · /contact · /blog · /careers · /community · /contributors · 404.

9. **Functional checks (`tests/e5-verify.mjs`).** All pass:
   - Desktop nav: disclosure, keyboard, hover, active section, sticky bar.
   - Mobile drawer.
   - Search: Ctrl+K, filter, empty state, Enter, Escape.
   - Service-page structure and claims.
   - Back and forward navigation.
   - System Core: deferred load, chapters forward and in reverse, pinning, reduced motion, and the poster fallback without WebGL.

10. **Regression suites.** All pass:
    - E1 smoke at 1440, 820 and 390, including inquiry and no-JS checks.
    - E4 axe: 48 route×width checks, 0 violations, keyboard flow intact.
    - Commerce: 48/48. Before this mission it was failing.
    - `tsc` and `eslint` are clean; `next build` succeeds.

11. **Lighthouse.** Local production build, Lighthouse 12, headless Chromium.

    | Run | Perf | A11y | BP | SEO | LCP sim / observed | TBT | CLS |
    |---|---|---|---|---|---|---|---|
    | Home mobile, before | 82 | 100 | 100 | 100 | 4741 / 915 ms | 75 | 0 |
    | Home mobile, after | 83 | 100 | 100 | 100 | 4586 / 874 ms | 87 | 0 |
    | Home desktop, before | 98 | 100 | 100 | 100 | 1059 / 1191 ms | 53 | 0 |
    | Home desktop, after | 95 | 100 | 100 | 100 | 1450 / 1021 ms | 2 | 0 |
    | /studio/secure mobile, before | 85 | 99 | 100 | 100 | 4268 / 490 ms | 68 | 0 |
    | /studio/secure mobile, after | 86 | 99 | 100 | 100 | 4061 / 552 ms | 102 | 0 |

    Script transfer on mobile home fell from 225 KB to 183 KB.

12. **Targets missed.** Mobile performance is 83 and 86 against a target of 90, and simulated mobile LCP is 4.1–4.6s against a target of 2.5s.
    - The LCP element is the robot image, which loads with high priority and has no load delay. Lighthouse's simulation adds about 4.1s of render delay because of the JavaScript the page runs.
    - The LCP measured during the same runs is 0.5–0.9s.
    - The E4 baseline had the same gap. Closing it means reducing hydration on the frozen homepage, which needs founder approval.
    - The desktop score of 95 is on target; the drop from 98 is run-to-run LCP variance (observed LCP improved).

13. **Debt.**
    - About 69 inline styles remain in `CommerceRescueValidator.tsx`.
    - The homepage pipeline card uses 10.5–11.5px text. It is decorative and hidden from assistive technology (`aria-hidden`), so it is documented as an exception to the 12px floor.
    - The local `.env` sets the contact email to the Gmail fallback, so E1 runs with `NUUVIXX_EXPECTED_EMAIL=nuuvixx@gmail.com`. hello@nuuvixx.com stays the primary address once delivery is confirmed.

14. **Tools and evidence.**
    - Agent Desktop is not installed (`where.exe` found nothing). It was not installed globally and was not used; Playwright did the checks instead.
    - No screenshots, recordings or galleries were made. Evidence is in `docs/design/e5/verify.json` and `docs/design/e4/axe-keyboard.json`; the Lighthouse JSON stays outside the repo in `scratch/lh/`.
    - Icons stay with Phosphor, which the project already uses.

15. **Founder checklist.** Launch with `npm run build; npx next start -p 3002`, then open http://127.0.0.1:3002.
    - Display and heading rhythm on /, /studio/secure and /about.
    - Nav dropdowns and the mobile drawer at phone width.
    - The tone of each service page.
    - Labs status chips.
    - The search dialog (Ctrl K).
    - Footer.
    - Fonts: open `docs/design/e5/font-preview.html` if you want to compare alternatives.

16. **Verdict: READY FOR FOUNDER VISUAL REVIEW.** Release caveat: mobile Lighthouse performance (83–86) is below the 90 target, as in the E4 baseline (item 12).
