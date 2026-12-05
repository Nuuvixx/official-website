# Nuuvixx production release

Production is `https://www.nuuvixx.com`. Use the existing GitHub to Vercel production integration after founder approval. The draft PR preview is for review.

## Before merging

- Verify the preview’s build, homepage motion and static fallback, navigation, footer, service pages and Commerce Rescue. Run `npm ci`, `npm audit`, `npm run lint`, `npx tsc --noEmit` and `npm run build`. On a fresh isolated `npm run start` instance, run `node tests/e8-release.mjs` and the existing browser and SEO checks. Set `NUUVIXX_TEST_ORIGIN` and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` if needed.
- In Vercel, confirm `NEXT_PUBLIC_SITE_URL=https://www.nuuvixx.com` and `NEXT_PUBLIC_CONTACT_EMAIL=hello@nuuvixx.com`. Confirm HTTPS and the apex redirect. Keep the Gmail contact path until inbound and outbound delivery for the primary mailbox have been verified.
- Confirm `DATABASE_URL` (or `POSTGRES_URL`) uses the existing restricted `nuuvixx_app` role. For Supavisor the username must include `.[PROJECT_REF]`. Confirm the existing RLS and grants for `nuuvixx_app`, no public lead reads, and the trusted CA. Set `DATABASE_CA_CERT` or `DATABASE_CA_FILE` when custom trust is required. Use a high-entropy `LEADS_IP_SALT`. Keep `ALLOW_DEV_LOCAL_STORAGE` unset or `false` in hosting.
- Check the retention workflow’s `RETENTION_DATABASE_URL` and restricted `nuuvixx_cleanup` role independently of the app. The worker redacts the contact identity and brief in resolved or archived rows older than 90 days. Verify that ongoing case handling and any external notification copies follow the intended retention policy.
- If team notifications are enabled, verify the configured HTTPS `LEADS_WEBHOOK_URL` and any `LEADS_WEBHOOK_SECRET` using a test workspace. The legacy `/api/contact` endpoint requires an activated private `CONTACT_FORM_TOKEN` if any off-site client still uses it. Replace the formerly committed provider route token before enabling that integration. Both website forms use `/api/inquire`.
- No database migration is required for E8. If the existing schema or restricted roles are missing, apply the repository’s schema and role setup with separate authorization before accepting inquiries.

## After an approved merge

1. Verify Vercel promoted the intended commit and note the preceding healthy deployment.
2. Check HTTPS, the apex redirect, the homepage and Studio, contact, the Commerce Rescue synthetic sample, `robots.txt`, `sitemap.xml`, the social image endpoint and a missing URL returning 404. Check the browser console and production response headers.
3. With explicit authorization, submit a synthetic inquiry and verify its reference in the UI and database. Confirm optional provider notifications and mailbox delivery separately. Use approved cleanup for the fixture.
4. In Search Console, confirm the founder-owned property, submit `https://www.nuuvixx.com/sitemap.xml`, and inspect the homepage, `/studio/launch-rescue` and `/studio/commerce`. Check field Core Web Vitals once data is available.

## Rollback

Use Vercel’s Instant Rollback on the previous known-good production deployment if a release regression can’t be safely corrected in place. Repeat the read-only smoke checks. Because the preceding build includes security advisories, treat rollback as temporary and promptly promote a patched build. E8 changes no database schema.
