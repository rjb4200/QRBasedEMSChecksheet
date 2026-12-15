# Proposal

## Why

A crew can miss the monthly prompt entirely if nobody opens the unit checkoff on its scheduled date. The crew needs to see the missed requirement the next time they check the unit, while staff have time to review the workflow before overdue gating starts.

## What Changes

- Carry forward unacknowledged monthly requirements with original due dates on or after December 20, 2026, inclusive.
- Show **Monthly Check Overdue** and the original due date on the existing crew gate. Keep the gate in place until all eligible pending dates are acknowledged, oldest first.
- Preserve the existing same-day prompt for earlier due dates. Earlier missed dates never become overdue gates.
- Keep physical inventory completion, daily completion totals, and changes to the monthly schedule out of scope.

## Capabilities

### New Capabilities

### Modified Capabilities
- `monthly-check-acknowledgement`: Extend the original due-day gate to cover overdue requirements from the cutoff onward. The baseline is the shipped `add-monthly-acknowledgement-gate` spec, which must be synced or archived before this delta is synced or archived.

## Impact

The unit dashboard, compartment and kit checkoff routes, and the Supabase acknowledgement lookup and write path change. The new migration and app build can be verified in a separate test environment for staff review before production rollout.
