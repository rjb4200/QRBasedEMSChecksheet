# Design

## Context

`vercel.json` currently declares two fixed UTC jobs that hit the same Pushover route. The route guesses the reminder type from the hour of invocation in New York. Vercel's timezone-aware Schedules are in beta and available on Hobby, with start times spread over a 15-minute window and possible late or repeated delivery. The existing email run tables check for previously sent reports, but that read-before-send pattern does not prevent simultaneous Pushover sends.

## Goals / Non-Goals

**Goals:** Keep the two Eastern-time slots stable year-round, explicitly identify the occurrence that arrived, and prevent concurrent or repeated sends of the same slot.

**Non-Goals:** No guarantee of exact-minute delivery, no automatic replay of a partially sent batch, and no migration of the other Vercel cron jobs.

## Decisions

1. **Use two named static Vercel Schedules.** In `vercel.json`, replace only the current Pushover cron entries with `pushover-missed-checkoff-initial` (`30 9 * * *`) and `pushover-missed-checkoff-follow-up` (`0 13 * * *`), each with `timezone: America/New_York`, targeting the existing GET route. Keep the other entries in `crons`. Compared with paired UTC jobs, timezone-aware schedules need no seasonal gating and offer a narrower delivery window on Hobby.
2. **Check the declared occurrence before evaluating progress.** Preserve the existing `CRON_SECRET` check as the first request check, and allow scheduled dispatch only when the Vercel deployment identifies itself as production. Read the documented `ce-vssschedulename` and `ce-vssscheduledat` headers after authorization. Match the name to the configured Eastern slot, confirm that the timestamp actually represents that slot, and admit deliveries only when the current time is between the scheduled instant and 15 minutes later, inclusive. Use the occurrence's Eastern operational date and its named reminder type for the existing progress and recipient queries. Reject missing metadata rather than guessing a type from the wall clock. The separate admin test endpoint does not use this check.
3. **Claim the date and type atomically before sending.** Add a service-only `pushover_alert_runs` table with a unique key on operational date and reminder type and fields for claim time and optional scheduler execution ID. After loading progress and recipients and preparing the message, use one insert with conflict handling to determine whether this invocation owns the batch. Return an explicit duplicate skip if the slot already exists; fail closed if the claim cannot be recorded. An in-memory flag or a read of the system log would not protect separate serverless instances. Keep the current send-result log and include the scheduled time, slot, and relevant skip reasons without recording credentials.

## Risks / Trade-offs

- **The beta scheduler may start late or miss an occurrence** → Record the scheduled and actual times for operations. Skip stale runs rather than dispatching a morning reminder at the follow-up hour or on the next day.
- **A worker can fail after claiming or during delivery** → The claim intentionally blocks automatic replay, prioritizing duplicate prevention over retrying recipients with unknown delivery status. Record send outcomes when available; a claim without a result is evidence of an interrupted attempt, not of successful delivery.
- **There can be a brief cutover between deployment and scheduler updates** → Replace the two legacy jobs in the same deployment. Reject legacy requests without schedule metadata even if one reaches the new route during cutover. Prefer cutover outside both reminder windows.

## Migration Plan

Prove the unique claim against local or development Supabase, including concurrent requests. Prepare Vercel build verification that both new schedules and the unchanged cron entries are registered, and confirm the Vercel environment identity is available to the route. After separate production approval, apply the additive migration before promoting the new application because the new route fails closed without the claim table. Verify the production schedule definitions and inspect the next natural dispatch results without manually invoking the fleet reminder. Roll back the app and schedule configuration together if necessary; the additive table can remain in place and rollback restores the old timing limitation. Use the [Vercel migration guide](https://vercel.com/docs/schedules/migrate-from-cron-jobs) to verify removal of the legacy entries.
