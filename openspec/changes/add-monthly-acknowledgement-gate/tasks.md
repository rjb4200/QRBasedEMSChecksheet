## 1. Monthly Acknowledgement Storage

- [x] 1.1 Add a migration for a monthly acknowledgement record keyed by unit and scheduled due date, including provider-name snapshot, acknowledgement timestamp, update timestamp, access policy, and uniqueness protection.
- [x] 1.2 Add data access and server-side validation that permits acknowledgement only for a current monthly-due unit with locked, nonblank crew/provider names.
- [x] 1.3 Record a dedicated crew system-log event when an acknowledgement is saved.

## 2. Crew Gate

- [x] 2.1 Build a reusable full-screen monthly acknowledgement gate with monthly form print/download actions, locked crew entry, acknowledgement wording, save feedback, and return-to-requested-route behavior.
- [x] 2.2 Gate the unit dashboard before restocking, daily comments, target cards, and other normal checkoff actions when a due-date acknowledgement is missing.
- [x] 2.3 Gate compartment and kit QR checkoff routes with the same server-side due-date and acknowledgement decision.
- [x] 2.4 Preserve normal behavior for units that are out of service, not due, or already acknowledged for the local scheduled due date.

## 3. Audit Views

- [x] 3.1 Extend daily record queries and types to load monthly acknowledgement evidence by unit and calendar date without changing daily completion calculations.
- [x] 3.2 Display concise monthly acknowledgement status in Records and archive detail, with provider names and timestamp where detail space permits.
- [x] 3.3 Include monthly acknowledgement status in the printable daily checksheet without changing its sections or completion percentage.

## 4. Verification

- [x] 4.1 Add tests for monthly due-date evaluation, acknowledgement validation, uniqueness, and confirmation remaining separate from daily completion totals.
- [x] 4.2 Add route-level coverage that an unacknowledged due unit is blocked from dashboard, compartment, and kit workflows, while an acknowledged or non-due unit is not blocked.
- [x] 4.3 Run the applicable test, lint, typecheck, and OpenSpec validation commands.
