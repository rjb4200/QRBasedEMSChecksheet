# Proposal

## Why

Supervisors can see each unit's status for the *current* day, but nothing tells them how long a unit has gone without a complete (or mostly complete) checkoff. A unit that has been skipped for several days looks no different from one checked yesterday. A per-unit "days since last complete" signal closes that gap and surfaces units that are falling behind on readiness.

## What Changes

- Add a per-unit "last complete" indicator to the Fleet Matrix card, showing how many days have passed since the unit's most recent checkoff day where at least 85% of its required actions were completed (the crew-confirmation action counts toward the total).
- Compute the metric on read from the surviving completion evidence (`daily_checkoff_targets`, `compartment_checks`, `daily_unit_crews`); do not add a new persistence table.
- Include out-of-service units in the indicator (a long gap is still meaningful).
- Present the value as a neutral count with the label `Last complete: N days ago` (or `Today` for zero days), and `—` when no qualifying day exists in the surviving evidence.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `fleet-dashboard`: Add a per-unit "days since last ≥85% complete checkoff" indicator to the Fleet Matrix card.

## Impact

- `src/lib/fleet.ts` (`getFleetStatus`) or a new sibling read helper: derive per-unit last-complete days from the completion ledger evidence and merge into the fleet status result.
- `src/components/fleet-matrix.tsx`: render the neutral `Last complete` line on each unit card.
- Tests: unit tests for the last-complete derivation and the card presentation.
- No database schema change; no external APIs or dependencies.

### Out of scope

- Persistent per-unit completion storage or backfill of pre-cutover history.
- Color-coded or threshold-based warnings; the indicator is a neutral count.
- Automatic pruning or changes to record-rotation behavior.
