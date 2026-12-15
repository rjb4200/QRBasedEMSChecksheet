# Tasks

## 1. Last-complete derivation

- [x] 1.1 Add a read helper (e.g. `getUnitLastCompleteDays`) that fetches `daily_checkoff_targets`, `compartment_checks`, and `daily_unit_crews` for the visible units and computes each unit's most recent day where completed/required ≥ 85%, counting the crew action; verify it returns `{ unit_id, days }` with `days` null when no qualifying day exists
- [x] 1.2 Add unit tests for the derivation covering the 85% threshold, crew-action counting, below-threshold days not qualifying, zero-required-action days, and the no-qualifying-day fallback; verify they pass with `npm test`

## 2. Fleet status integration and rendering

- [x] 2.1 Merge the last-complete days into `getFleetStatus` so each unit card receives a `lastCompleteDays` field without bypassing the existing 60-second cache; verify typecheck passes
- [x] 2.2 Render a neutral `Last complete` line on the Fleet Matrix card showing `Today` for 0 days, `N days ago` otherwise, and `—` when null, including on out-of-service cards; verify the component renders as expected
- [x] 2.3 Add presentation tests for the card's `Today`, `N days ago`, and `—` states, including an out-of-service unit; verify they pass with `npm test`

## 3. Verification

- [x] 3.1 Run `npm run lint`, `npm run typecheck`, and `npm test`, and run `npm run build` when environment values are available; verify all succeed
