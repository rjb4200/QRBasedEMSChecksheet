## Why

The checkoff form starts a new autosave every 700 ms and only guards UI feedback against stale responses, so multiple saves can be in flight at once. A slow earlier write can land after a newer write and restore older item values, and an in-flight autosave can overwrite a completed submission's item data because the database only protects the status column.

## What Changes

- Make a completed check terminal for autosave in `save_compartment_check_atomic`: an `in_progress` write against an existing `completed` row must not change status, item data, time on page, or completion metadata.
- Make page-load check creation insert-only so opening a stale tab cannot write the snapshot it read over a newer saved snapshot.
- Serialize client autosaves with at most one request in flight, keeping only the latest edited snapshot and sending it as soon as the in-flight request finishes.
- Flush the pending debounced snapshot when the form unmounts so an edit made within the final debounce window is not discarded.
- Extract the save queue into a pure, injectable helper so ordering, coalescing, failure, and flush behavior can be tested with `vitest` in the existing node environment.
- Add database-level pgTAP coverage for the completed-row and create-only protections.
- Leave multi-device revision/conflict handling, durable drafts across reloads, and section-comment autosave out of scope; they are tracked as follow-ups on issue #138.

## Capabilities

### New Capabilities
- `checkoff-save-sequencing`: Client-side ordering, coalescing, navigation flush, and truthful save feedback for compartment and kit checkoff autosaves.

### Modified Capabilities
- `atomic-checkoff-saves`: Completed checks become terminal for autosave writes, and page-load creation no longer overwrites existing check data.

## Impact

- `src/app/checkoff/[unitId]/[compartmentId]/checkoff-form.tsx`
- `src/app/checkoff/[unitId]/[compartmentId]/page.tsx`
- `src/app/checkoff/[unitId]/[compartmentId]/actions.ts` (unchanged signature, still calls the RPC)
- `supabase/migrations/20260718181000_activate_live_daily_checkoff_summary.sql` superseded by a new migration
- New `src/lib/checkoff/save-queue.ts` and its unit tests
- New pgTAP test under `supabase/tests`
- Kit flow shares the same form, so it inherits the client changes with no separate page change
