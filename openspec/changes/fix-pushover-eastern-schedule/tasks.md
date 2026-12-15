# Tasks

## 1. Dispatch Claim

- [x] 1.1 Add the `pushover_alert_runs` migration with an atomic unique claim per operational date and reminder type, RLS, and service-role-only access. Verify in local or development Supabase that competing claims admit one writer, public roles cannot claim, and another date or alert type can claim independently.

## 2. Scheduled Reminder Route

- [x] 2.1 Use authenticated schedule metadata and the production environment to select the reminder and operational date; remove wall-clock hour guessing. Test both slots in standard and daylight time, transition dates, the 15-minute boundary, early and stale invocations, missing or unknown metadata, preview requests, and missing or invalid credentials.
- [x] 2.2 Claim the dispatch before sending and log scheduling outcomes. Use mocked Pushover delivery to verify duplicate and concurrent requests, fail-closed database errors, suppression of replay after a partial send, and independent follow-up behavior. Keep regression coverage for the above-85% rule, recipient filters, and the admin test notification.

## 3. Hosting Configuration and Verification

- [x] 3.1 Replace the two Pushover UTC cron jobs with named Eastern-time Vercel Schedules and preserve all other cron entries. Verify schedule names, expressions, timezone, and path against the Vercel build output when available, and document the migration-before-promotion order and rollback in the applicable admin scheduling notes.
- [x] 3.2 Run `npm run lint`, `npm run typecheck`, and `npm test`. Run `npm run build` when the required development environment values are available; use mocked delivery without sending a fleet notification.

## Workflow follow-up

- With separate production approval, apply the migration before promoting the new deployment. Confirm both new schedules are active, the two legacy Pushover jobs are gone, and the next natural runs report the expected slot and outcome.
