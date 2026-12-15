# Proposal

## Why

The Pushover morning job is set to 13:30 UTC, which falls at 8:30 a.m. Eastern during standard time, before the handler accepts morning runs. The fixed UTC follow-up also moves to noon Eastern in winter instead of its intended 1:00 p.m.

## What Changes

- Schedule the initial reminder for 9:30 a.m. and the follow-up for 1:00 p.m. in `America/New_York` year-round. Allow the Vercel Hobby plan's delivery window of up to 15 minutes after each scheduled time.
- Skip stale or duplicate scheduled deliveries so a reminder does not fire late or send twice for the same operational day and alert type.
- Keep the live progress rules, above-85% cutoff, recipient preferences, message layout, and manual admin test behavior. Email and other scheduled jobs, spec housekeeping, and historical archives are outside scope.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pushover-missed-checkoff-alerts`: Use Eastern-time schedule slots, reject stale deliveries, and prevent duplicate dispatch.

## Impact

The change affects the Pushover schedule entries in `vercel.json`, the authenticated reminder route, and a small Supabase migration to record which dispatches have been claimed. It uses Vercel's native timezone-aware Schedules on the existing plan.
