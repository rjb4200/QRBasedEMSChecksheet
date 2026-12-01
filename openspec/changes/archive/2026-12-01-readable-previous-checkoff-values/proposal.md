# Proposal

## Why

GitHub issue #141 identifies raw condition JSON beneath equipment names on crew checkoff cards. Crews need readable historical values to compare with the current check without interpreting storage formats.

## What Changes

- Replace `Prev:` and raw serialization with `Previous:` and type-aware readable text on the shared crew checkoff form.
- Show condition status and optional value, numeric quantities, and meaningful checkbox labels.
- Handle absent, malformed, and recognizable legacy values safely without modifying saved data.
- Keep long reference text readable at 320, 375, and 390px viewport widths.
- Add formatter and rendered-form regression coverage for compartment and shared-kit use.

In scope: the previous-value reference line and its wrapping, plus focused tests.

Out of scope: current controls, defaults, warning semantics, autosave, submissions, previous-record queries, database migrations, report/export formatting, and unrelated legacy spec cleanup.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `compartment-checkoff`: Clarify readable previous-value presentation for all item types on compartment and shared-kit checkoff cards, superseding the older literal `Par: X | Prev: Y` example.

## Impact

- Shared renderer: `src/app/checkoff/[unitId]/[compartmentId]/checkoff-form.tsx`.
- Proposed isolated formatter and tests under `src/lib/`; focused form rendering tests as needed.
- Both compartment and kit routes benefit through the existing shared `CheckoffForm`.
- No API, database, authorization, production service, or dependency changes are expected.
- Proposed wording assumption for review: checkbox history uses `Done` / `Not done`, matching the existing control label.
