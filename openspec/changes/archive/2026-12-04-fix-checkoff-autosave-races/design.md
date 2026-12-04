## Context

The checkoff form saves whole snapshots of `values` 700 ms after each change. `runAutoSave` increments `autoSaveRequestRef`, but that counter only prevents stale responses from overwriting the status label; it does not prevent multiple writes from being in flight. The server RPC `save_compartment_check_atomic` resolves conflicts with `ON CONFLICT DO UPDATE` and protects `status` from `completed` to `in_progress`, but still applies `item_data = coalesce(p_item_data, existing)` unconditionally. The compartment page also seeds `item_data` during page-load creation, which lets a stale tab write what it read. The kit page never creates a row on load; its first autosave creates it.

See `proposal.md` for motivation, `specs/atomic-checkoff-saves/spec.md` for server behavior, and `specs/checkoff-save-sequencing/spec.md` for client behavior.

## Goals / Non-Goals

**Goals:**
- Guarantee that an older write cannot overwrite a newer edit from the same form session.
- Guarantee that a completed check's item data cannot be changed by autosave.
- Prevent page-load creation from writing a stale snapshot.
- Preserve edits made in the final debounce window on navigation.
- Keep the existing single-save workflow, feedback states, and retry control.

**Non-Goals:**
- Cross-tab or cross-device conflict detection (a `revision` compare-and-set).
- A conflict-resolution UI.
- Durable local drafts across reloads, hard tab close, or app termination.
- Autosaving section comments.
- Item-level merge or patch writes.

## Decisions

### Serialize saves with a trailing latest snapshot

Replace the "start a save on every debounce" behavior with a queue that holds at most one in-flight request. A new edit updates a `pending` snapshot; if no request is in flight and the debounce elapses, the pending snapshot is sent. If a request is in flight, the pending snapshot waits and is sent immediately when the request completes.

```
onChange ──▶ pending = snapshot
                │
      debounce  ▼
          inFlight? ──yes──▶ wait
                │no
                ▼
            send(pending)
                │
             success
                │
        pending changed? ──yes──▶ send immediately
                │no
                ▼
              saved
```

This makes write order equal request order, so a slow earlier response cannot leave older values stored. The previous request-ID guard for UI status becomes unnecessary.

### Completed is terminal for autosave in the RPC

Extend the existing upsert with a predicate on the update branch:

```sql
on conflict (unit_id, target_type, target_id, shift_date, shift_period)
do update set ...
where public.compartment_checks.status <> 'completed'
   or p_status = 'completed'
```

An `in_progress` write against a completed row matches no row and changes nothing. An explicit submission still updates the row so resubmits remain possible. This is preferable to an application-side pre-read because it closes the race at the same statement that writes.

### Page-load creation becomes create-only

Add `p_create_only boolean default false` to `save_compartment_check_atomic`. When true, the function performs `insert ... on conflict do nothing` using `p_item_data` only for the insert branch, then returns. The compartment page passes `true`; save and submit paths pass `false` (or omit it). The RPC still calls `start_daily_checkoff_summary`, preserving the day-initialization side effect that a direct client insert would skip.

Seeding a new row with the previous-shift snapshot is retained: the insert branch stores `initialItemData`, but an existing row is never touched. The kit page needs no change because it does not create on load.

### Flush on unmount and on visibility loss

The form registers cleanup that cancels the debounce timer and calls `queue.flush()`. If a request is in flight, the pending snapshot is sent when it resolves; the promise closure outlives the component. A `visibilitychange` handler also flushes when the document becomes hidden, covering mobile backgrounding. This is best-effort: a hard tab close or OS kill can still cancel the request. Durable local drafts are deliberately deferred.

### Submission waits for the in-flight save

On submit, the form cancels the timer, sets the submitting guard, awaits the queue becoming idle, then sends the latest visible values and section comment. If the in-flight save fails, submission is blocked with the existing failure state and retry control, so a crew cannot complete with values known not to be saved. The existing "Submit blocked while saving/failed/offline" behavior is preserved.

### Test the queue as a pure module

`src/lib/checkoff/save-queue.ts` exports a factory that accepts `save(snapshot)`, `onStatus(status)`, and a debounce interval. It owns the timer, pending snapshot, in-flight promise, and `idle()`/`flush()` methods. The React component only wires values and status text to it.

Tests use `vitest` fake timers and a controllable `save` promise. The repo runs `vitest` under `environment: "node"` and has no React DOM testing library, so this avoids adding a new test stack.

```
src/lib/checkoff/save-queue.ts
  createSaveQueue({ save, onStatus, debounceMs = 700 })
    push(snapshot): void
    flush(): void
    idle(): Promise<void>
    dispose(): void
```

Server behavior is covered by a pgTAP test under `supabase/tests`, matching the existing `daily_checkoff_completion_ledger.test.sql` style.

## Risks / Trade-offs

- **Flush can still lose a save on hard close** → Explicit non-goal; the follow-up is a local draft restored on next open.
- **Serialization adds at most one request of latency** → The trailing snapshot sends immediately on completion, so the delay is bounded by the in-flight request, not by another debounce.
- **`ON CONFLICT ... DO UPDATE ... WHERE` returns no row** → Callers ignore the returned ID today; no caller behavior changes.
- **Create-only rows start empty for kits** → Kits never created on load; compartments insert `initialItemData` so first render matches the database.
- **Two devices can still overwrite each other** → Out of scope; completed rows are protected from autosave, but an explicit resubmit from another device can still replace a completed snapshot. Follow-up: revision compare-and-set.
- **The deployed RPC is shared by page load, autosave, and submit** → Add the parameter with a default, deploy the migration before the client, and keep old callers valid.

## Migration Plan

1. Add a new migration that replaces `save_compartment_check_atomic` with the terminal-completed predicate and the `p_create_only` branch.
2. Add pgTAP coverage for both protections.
3. Add and test the save queue, then wire it into `CheckoffForm`.
4. Switch compartment page-load creation to create-only.
5. Verify compartment and kit flows under throttled network, rapid edits, submit during save, and navigation inside the debounce window.

Rollback: revert the page and form to the prior client while leaving the new RPC in place. The RPC remains compatible with old callers (`p_create_only` defaults to false), and the terminal-completed predicate only removes invalid writes.
