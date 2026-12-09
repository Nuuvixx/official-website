# Nuuvixx production release

Production is `https://www.nuuvixx.com`. Use the existing GitHub to Vercel production integration after founder approval. The draft PR preview is for review.

## Before merging

- Verify the preview’s build, homepage motion and static fallback, navigation, footer, service pages and Commerce Rescue. Run `npm ci`, `npm audit`, `npm run lint`, `npx tsc --noEmit` and `npm run build`. On a fresh isolated `npm run start` instance, run `node tests/e8-release.mjs` and the existing browser and SEO checks. Set `NUUVIXX_TEST_ORIGIN` and `PLAYWRIGHT_CHROMIUM_EXECUTABLE` if needed.
- Confirm `NEXT_PUBLIC_SITE_URL=https://www.nuuvixx.com`, HTTPS and the apex redirect. Leave `NEXT_PUBLIC_CONTACT_EMAIL_VERIFIED` unset or false until the founder approves public mailbox migration after the checks below. The build falls back to Gmail.
- Confirm `DATABASE_URL` (or `POSTGRES_URL`) uses the existing restricted `nuuvixx_app` role. For Supavisor the username must include `.[PROJECT_REF]`. Confirm the existing RLS and grants for `nuuvixx_app`, no public lead reads, and the trusted CA. Set `DATABASE_CA_CERT` or `DATABASE_CA_FILE` when custom trust is required. Use a high-entropy `LEADS_IP_SALT`. Keep `ALLOW_DEV_LOCAL_STORAGE` unset or `false` in hosting.
- Check the retention workflow’s `RETENTION_DATABASE_URL` and restricted `nuuvixx_cleanup` role independently of the app. The worker redacts the contact identity and brief in resolved or archived rows older than 90 days. Assign a queue owner for triage and closure. Keep the cleanup identity distinct from intake. Review the sanitized failure stage and category and confirm the pooler project, region, user provisioning, restricted grants and CA with the owner. Deletion rules for provider or mailbox copies are separate.
- If team notifications are enabled, verify the configured HTTPS `LEADS_WEBHOOK_URL` and any `LEADS_WEBHOOK_SECRET` using a test workspace. Confirm the receiver expects only event, reference, service and time, and the operator can open the restricted lead store independently. An optional webhook is not a mailbox or delivery receipt. The legacy `/api/contact` endpoint requires an activated private `CONTACT_FORM_TOKEN` if any off-site client still uses it. Replace the formerly committed provider route token before enabling that integration. Both website forms use `/api/inquire`.
- No database migration is required for E8. If the existing schema or restricted roles are missing, apply the repository’s schema and role setup with separate authorization before accepting inquiries.

## After an approved merge

1. Verify Vercel promoted the intended commit and note the preceding healthy deployment.
2. Check HTTPS, the apex redirect, the homepage and Studio, contact, the Commerce Rescue synthetic sample, `robots.txt`, `sitemap.xml`, the social image endpoint and a missing URL returning 404. Check the browser console and production response headers.
3. Use the controlled procedure below with separate explicit approval for all live actions.
4. In Search Console, confirm the founder-owned property, submit `https://www.nuuvixx.com/sitemap.xml`, and inspect the homepage, `/studio/launch-rescue` and `/studio/commerce`. Check field Core Web Vitals once data is available.

## Rollback

Use Vercel’s Instant Rollback on the previous known-good production deployment if a release regression can’t be safely corrected in place. Repeat the read-only smoke checks. Because the preceding build includes security advisories, treat rollback as temporary and promptly promote a patched build. E8 changes no database schema.

## Mailbox verification before public migration

1. In the existing Zoho Mail Admin Console, open **Domains**, select the company domain and confirm it is verified. Confirm the intended mailbox or alias is active and assigned to the named owner. Confirm that the owner can open the existing Gmail fallback and that vacation and backup coverage are assigned for both. No mailbox settings change is needed for this inspection.
2. In Zoho’s domain settings, compare the expected data-center MX, SPF and DKIM configuration with the current verified status. Have the authorized DNS owner resolve any discrepancy under separate approval. Use the records shown in the existing tenant. See [Zoho MX guidance](https://www.zoho.com/mail/help/adminconsole/configure-email-delivery.html) and [Zoho DKIM guidance](https://www.zoho.com/mail/help/adminconsole/dkim-configuration.html).
3. With separate approval for live email, start one unique synthetic thread from a controlled non-company mailbox to the Zoho address. Confirm arrival and reply from Zoho, confirm receipt and reply in the original thread, and check the sender and authentication results. Repeat direct inbound and outbound checks for the existing Gmail address. Record only timestamps, result and responsible operator. Keep both mailboxes directly accessible and monitored.
4. After the founder approves the public migration, set `NEXT_PUBLIC_CONTACT_EMAIL=hello@nuuvixx.com` and `NEXT_PUBLIC_CONTACT_EMAIL_VERIFIED=true` for the approved build. Check that the primary is used consistently and that Contact, Studio Contact, and form errors preserve the fallback. Disabling the verification flag and rebuilding restores the fallback as primary. The website does not need access to Zoho or Gmail credentials.

## Controlled inquiry and retention verification

1. Start on approved isolated staging with a disposable database and restricted app and cleanup roles. Leave existing production credentials and records untouched. Prepare synthetic data with a unique marker and a controlled reply address. Enable only an approved staging notification destination.
2. From the normal project-inquiry CTA, confirm the service, submit without consent and verify the reachable validation message. Submit once with consent. Record the reply reference, then verify exactly one matching synthetic row through the authorized staging operator. Repeat with the same brief within the same deduplication bucket. Expect the same reference and one record. A new brief should get a distinct reference. Verify the failure state and Gmail fallback against an isolated server without storage.
3. Check the staging alert contains only reference, service and time, arrives in a watched queue and has an owner. Confirm the operator can triage the fixture and draft a reply. Only run an actual mail delivery check after separate authorization. Confirm the team has a manual queue review process if optional alerts are unavailable.
4. Confirm cleanup on older resolved, older archived, partially redacted, recent and active disposable fixtures. Only old resolved and archived records qualify. A repeat should redact zero records, retained non-PII metadata should stay in place, and the cleanup role must remain restricted. Verify the applicable schedule or run manually only in approved staging. A production smoke, schedule action or database change requires separate approval and a named cleanup owner.
