# Tasks

## 1. Carry-forward eligibility

- [x] 1.1 Update the draft Supabase migration so past due dates carry forward beginning December 20, 2026, while today's due date remains eligible before the cutoff.
- [x] 1.2 Verify that both route gating and acknowledgement writes use the oldest eligible unacknowledged date and save against that original date.
- [x] 1.3 Verify overdue wording, form links, and the return to normal checkoff across the unit dashboard and both QR routes.

## 2. Verification and staff preview

- [x] 2.1 Test December 19 as same-day only, December 20 as the first eligible due date, and December 21 showing December 20 as overdue. Cover acknowledgement, multiple pending dates, and shorter months.
- [x] 2.2 Run automated tests, lint, typecheck, strict OpenSpec validation, and build verification when environment values are available.
- [x] 2.3 Verify the migration and overdue flow against a separate development database or local stack before staff review.
