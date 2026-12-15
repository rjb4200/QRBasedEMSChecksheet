# Design

## Context

The shipped gate checks today's scheduled date at entry and accepts acknowledgement only for that date. A local follow-up draft already adds a database lookup for outstanding dates and overdue UI. Its initial cutoff must be replaced by the agreed December 20 cutoff, with the original same-day behavior retained before then.

## Goals / Non-Goals

**Goals:** Share one pending-date decision between the three entry routes and the write path. Keep original dates linked to later acknowledgements. Enable testing and staff review before production.

**Non-Goals:** Backfill missed dates before December 20, change monthly schedule administration, or track completion of the physical form.

## Decisions

- Use the existing local calendar and short-month schedule rules. Today's due date remains eligible on any date; past dates are eligible only from December 20, 2026 and never before the unit's creation date.
- Reuse the existing per-unit, per-due-date acknowledgement and crew-lock validation. The server-only pending lookup supplies the original due date and overdue status to the gate, and the write uses the same lookup to prevent stale submissions for dates that are no longer eligible.
- The gate uses the existing form links and acknowledgement wording adapted to the original due date. After acknowledgement, refresh the route to check whether another date is pending.

## Risks / Trade-offs

- The current configured monthly day determines the schedule. A changed monthly day can change which dates are eligible; this change does not introduce schedule history.
- Validate the December 19–21 behavior using controlled dates in a test environment. Apply the database migration before the new app so the lookup is available. Production deployment requires approval after staff review.
- Roll back by restoring the previous app and same-day acknowledgement function behavior; retain all saved acknowledgement rows for audit.
