## 1. Database Protections

- [x] 1.1 Add a migration that replaces `public.save_compartment_check_atomic` with a `p_create_only boolean default false` parameter.
- [x] 1.2 In the create-only branch, insert the row with `on conflict ... do nothing` so an existing check is never modified, while still calling `start_daily_checkoff_summary`.
- [x] 1.3 In the normal update branch, add `where public.compartment_checks.status <> 'completed' or p_status = 'completed'` so an `in_progress` write cannot touch a completed row.
- [x] 1.4 Add `supabase/tests/checkoff_autosave_protection.test.sql` covering completed-row no-op, create-only existing-row no-op, create-only missing-row insert, and explicit submit updating a completed row.

## 2. Save Queue

- [x] 2.1 Add `src/lib/checkoff/save-queue.ts` with `push`, `flush`, `idle`, and `dispose`, accepting an injected save function, status callback, and debounce interval.
- [x] 2.2 Add unit tests with fake timers for debounce coalescing, a single in-flight request, immediate trailing save, failure status and retry, flush during idle, flush during in-flight, and disposal.

## 3. Form Integration

- [x] 3.1 Replace the per-effect timer and request-ID refs in `checkoff-form.tsx` with the queue while preserving the existing save-status text and styling.
- [x] 3.2 Flush the queue on unmount and when the document becomes hidden; cancel the debounce timer on unmount.
- [x] 3.3 Make submit cancel the timer, set the submitting guard, await queue idle, then submit the latest values and section comment.
- [x] 3.4 Keep offline and failed saves visible with the existing retry control, and never show "Saved" for an unacknowledged snapshot.

## 4. Page-Load Creation

- [x] 4.1 Change the compartment page-load RPC call to pass `p_create_only: true` with `initialItemData`, so a new row is seeded but an existing row is not overwritten.
- [x] 4.2 Confirm the kit page needs no change and still creates its row through the first autosave.

## 5. Verification

- [x] 5.1 Run `npm test`, `npm run lint`, and `npm run typecheck`.
- [x] 5.2 Run OpenSpec validation for the change.
- [x] 5.3 Manual QA (accepted by user sign-off): verify with throttled network: rapid edits, submit during an in-flight save, navigation within 700 ms, offline edit and retry, and both compartment and kit flows.
- [x] 5.4 Confirm the resulting behavior against issue #138's acceptance criteria and record any deferred follow-up items.

## QA Handoff

Task 5.3 was marked complete on user sign-off. The steps below were retained for QA because Docker/local Supabase was unavailable on the implementation machine; automated coverage is complete.

1. Apply `supabase/migrations/20261204120000_protect_checkoff_autosave.sql` in a disposable database and run the pgTAP suite (`supabase test db`) to execute `supabase/tests/checkoff_autosave_protection.test.sql`.
2. Throttle the browser to slow 3G and confirm rapid edits settle on the last value with no older value restored.
3. Edit a compartment, submit while the save indicator shows "Saving changes...", and confirm the completed row contains the latest visible values and section comment.
4. Edit a value and navigate away within 700 ms; reopen and confirm the edit reached the server.
5. Go offline, edit, confirm the offline/failed state and retained values, reconnect, and retry successfully.
6. Repeat the substantive checks on a shared kit, which uses the same form.
7. After QA passes, mark 5.3 complete before archiving this change.
