## Context

Both QR checkoff pages reject units whose status is not `in_service`. Their form and save paths already share the atomic checkoff RPC. Crew confirmation writes through `src/app/units/[id]/actions.ts`. `toggleUnitStatus` updates the unit and daily snapshot separately, and the current unit's OOS timestamp is cleared on return. Neither the latest unit status nor the last daily snapshot can explain multiple status changes during one operational day.

The daily and shift charts already read the authoritative completion summary. Fleet current progress, Records unit-level progress, `getDailyUnitProgress`, and Provider Analytics also read raw check or crew rows, so changing only the daily summary would let optional work leak into other totals.

## Goals / Non-Goals

- Separate the crew's saved work from its eligibility for reporting.
- Make status, requirement disposition, and live summary changes consistent across overlapping saves, toggles, and retries.
- Reuse existing QR routes, forms, checkoff keys, and daily summary tables. Avoid new crew workflows, policy changes to monthly checks, and retroactive reconstruction of legacy eligibility.

## Decisions

1. **Remove only the status-based page block.** Keep target ownership, archived-unit handling, concurrency behavior, monthly-check policy, and standard save feedback. Continue storing item data, crew names, notes, and exceptions for regular operational use. Raw records can show the work the crew did even when readiness calculations exclude it.

2. **Keep the manifest and track OOS suspension separately from manual excusal.** Use existing target identity and uniqueness. On entering OOS, suspend unfinished eligible targets, leaving already-earned credit intact. On return, reinstate only suspended, unfinished targets; if the unit started the day OOS, seed the current day's targets for that unit, excluding work already completed while OOS. Repeated same-status requests must not create a new transition or duplicate actions. Do not reuse the manual excusal RPC for this: a manual excusal remains in effect after a return to service.

3. **Capture eligibility at the server-side completion write.** Use the unit status that is serialized with the submission, not the status when a form opened or a report renders. Persist OOS completion provenance for kit, compartment, and crew targets, alongside enough eligible completion evidence to preserve earned credit. The current check row can be updated after completion; an OOS edit must not overwrite previously eligible provider attribution, duration, or discrepancy inputs used for statistics. Routine in-service edit and crew unlock behavior still applies to eligible work. A draft or autosave alone earns nothing.

4. **Serialize transitions with affected writes.** Use a server-only database operation for admin changes, obtaining the same per-unit lock used for checkoff and crew writes before reading status or changing dispositions. Initialize the day if needed; update the unit, daily service snapshot, audited transition (actor and timestamp), and live summary in one transaction. Use a consistent lock order with summary maintenance. The admin action retains existing authorization and invalidates Fleet caches after commit. Database operations must explicitly restrict execute privileges and validate active unit/target identity; clients must not supply or change statistical eligibility.

5. **Use eligible progress for statistical readers.** Keep the daily and shift charts on `daily_checkoff_summaries`. Reuse per-unit eligible counts or target evidence in the Fleet Matrix (including Last complete), Records, and the daily progress reader for email and missed-check alerts. An OOS unit remains excluded from missed-check alerts; a returned unit with no eligible work cannot be overdue. Provider Analytics uses eligible submission evidence rather than filtering by current unit status. Operational detail views can still show saved OOS work and its exceptions.

## Risks / Trade-offs

- **Concurrent save and status change:** Serialize at the database so the winning operation determines eligibility once and both paths agree.
- **Raw records diverge from credit:** Keep the eligibility evidence with the same day and target keys; summaries must not recompute credit from mutable raw rows alone. The same-shift return never creates a redo requirement for a completed optional target.
- **Legacy or partial coverage:** Use pre-change evidence for the legacy path and avoid guessing when an old check was submitted OOS. New classification is prospective; preserve finalized and reconstructed summaries. A zero-required-action day or unit has no completion percentage.

## Migration Plan

1. Add transition audit, eligibility data, and server-only database operations in a forward migration. Preserve existing RPC callers during rollout and keep historical reads compatible with rows that lack the new metadata.
2. Deploy the database changes before the corresponding application changes. Verify migration, concurrent writes, status changes, and chart/report reads in local or development Supabase before rollout.
3. For rollback, restore the old application and stop admitting new OOS checkoffs. Preserve raw submissions, eligibility data, and audit history. If the database behavior also needs reverting, use a forward corrective migration and reconcile affected live summaries before resuming writes; do not delete records or recompute frozen days.
