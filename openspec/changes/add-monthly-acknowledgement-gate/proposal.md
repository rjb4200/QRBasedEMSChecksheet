## Why

The monthly inventory-check banner can be overlooked because crews can continue directly into normal checkoff work. The system needs a clear, auditable acknowledgement that is required before a crew can access a unit's checkoff actions on that unit's scheduled monthly-check day.

## What Changes

- Add a once-per-unit, per-scheduled-due-date monthly-check acknowledgement record.
- Present a full-screen gate on a monthly due day before normal unit dashboard, compartment QR, or kit QR checkoff actions are available.
- Require nonblank, locked crew/provider names before the crew can acknowledge that it accepts responsibility for completing the due monthly inventory check.
- Make acknowledgement explicit without representing it as completion of the physical monthly inventory form.
- Show acknowledgement status and its audit details in the relevant historical and administrative views.
- Keep the existing daily checkoff completion percentage and required-action ledger unchanged.

## Capabilities

### New Capabilities
- `monthly-check-acknowledgement`: Gate monthly-due unit access behind a crew acknowledgement and retain an auditable daily record of that acknowledgement.

### Modified Capabilities
- `daily-checkoff-completion-ledger`: Preserve the existing daily completion manifest and totals when a monthly acknowledgement is introduced.

## Impact

- Affected crew-facing unit dashboard and QR checkoff routes.
- New persisted acknowledgement data, server action, and system-log event.
- Records, archive, and printable daily checksheets may need acknowledgement visibility.
- No new external dependency or change to the remote monthly PDF form.
