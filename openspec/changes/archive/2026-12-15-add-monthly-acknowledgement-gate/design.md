## Context

The current monthly-check helper determines whether the local calendar date matches a unit's configured monthly check day and displays a reminder banner. The unit dashboard holds the crew/provider lock state in `daily_unit_crews`, while QR routes bypass the dashboard and only repeat the reminder. Daily completion is backed by a manifest containing compartments, kits, and one crew-confirmation action; it must not acquire a fourth monthly action.

See `proposal.md` for motivation and `specs/monthly-check-acknowledgement/spec.md` for the behavior contract.

## Goals / Non-Goals

**Goals:**
- Use one acknowledgement for a unit's scheduled monthly due date, regardless of how many times a crew accesses that unit.
- Block all normal unit, compartment, and kit workflow until acknowledgement exists.
- Capture the provider names visible at acknowledgement time and a timestamp for audit review.
- Keep the gate usable when the crew names have not yet been entered by making crew-name locking available within the gated experience.

**Non-Goals:**
- Digitize, validate, or replace the external monthly ambulance inventory PDF.
- Invent a persistent crew identity shared across units.
- Count acknowledgement as a completed daily checkoff action or a claim that the inventory was completed.
- Gate units that are out of service or not due for a monthly check.

## Decisions

### Store acknowledgement independently by unit and scheduled due date

Create a dedicated acknowledgement record keyed uniquely by unit and local scheduled due date, containing the locked provider-name snapshot, acknowledgement timestamp, and standard audit timestamps. The due date is the calendar date on which the monthly obligation appears, rather than the daily checkoff operational date, because the monthly schedule is calendar-based and the operational day rolls over at 6 AM.

An acknowledgement is not stored in `daily_unit_crews`: that table is keyed by operational day and represents the daily crew lock, not a monthly compliance event. It is also not added to the daily completion manifest because it intentionally represents acceptance of responsibility rather than work completion.

### Gate every unit entry point using one shared monthly-due decision

The unit dashboard, compartment QR route, and kit QR route will all evaluate the existing monthly due-date rule and whether the dedicated acknowledgement exists. If due and unacknowledged, each route renders a shared full-screen gate rather than its normal action content.

The gate provides only the actions necessary to resolve the block: crew/provider-name entry and lock, the explicit acknowledgement control, and the existing monthly form print/download links. It does not expose item checkoff or restocking controls. Once the acknowledgement succeeds, the visitor returns to the originally requested unit route.

This is preferred over a dismissible banner or client-side overlay because QR routes must be protected even when the dashboard is never visited, and server-rendered gating prevents direct navigation around the restriction.

### Preserve acknowledgement evidence in administrative read models

Extend the existing daily-record query and presentation models to join acknowledgement evidence by unit and calendar date. Records, archive detail, and the daily checksheet will display acknowledgement status, provider names, and timestamp where present, without incorporating it into section counts or completion percentage.

### Write a dedicated system-log event

Saving an acknowledgement logs a crew checkoff event including unit, due date, and provider-name snapshot. The event makes the acknowledgement discoverable even if the monthly record is later viewed outside the standard Records range.

## Risks / Trade-offs

- [A crew visits between midnight and the 6 AM operational-day boundary] -> Key acknowledgement by the local monthly due date while separately reading the current operational-day crew lock; display a clear validation message if a new crew lock is needed.
- [Crew names are later unlocked or changed] -> Persist a provider-name snapshot on the acknowledgement so the accepted responsibility remains attributable to the crew that acknowledged it.
- [A direct QR route bypasses the unit dashboard] -> Perform the same server-side gate check on every unit, compartment, and kit route.
- [The current database client bypasses public RLS through server actions] -> Validate inputs and enforce the due-date condition in the server-side acknowledgement write path rather than relying on UI visibility.
- [Daily report layouts become crowded] -> Add a concise monthly acknowledgement indicator; retain detailed timestamp and names in archive or record detail where space permits.

## Migration Plan

1. Add the acknowledgement table, unique identity, timestamp maintenance, and appropriate access controls.
2. Deploy the guarded server action and shared gate, then update all three unit entry points.
3. Add acknowledgement data to records and printable output without changing completion calculations.
4. Verify a due-day acknowledgement unlocks every route and a non-due unit remains unchanged.

Rollback consists of removing the gate reads and UI while preserving acknowledgement rows as historical audit data; no existing daily checkoff data or completion-summary structure changes.
