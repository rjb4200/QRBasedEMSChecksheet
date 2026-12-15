# Tasks

## 1. Live Reminder Counts

- [x] 1.1 Replace the Pushover cron archive lookup with the shared operational-day progress read, preserving the daily email contract. Add regression coverage for today's compartment and kit checkoffs without today's archive, locked nonblank crew confirmation, exclusion of out-of-service and deleted units, and a failed progress read that sends nothing.
- [x] 1.2 Apply the strict greater-than-85% rule to raw counts for both reminder types. Test exactly 85%, the effect of crew confirmation, updated progress on the follow-up, and no sends when all eligible units qualify or the eligible roster is empty.

## 2. Notification Layout

- [x] 2.1 Format the title with the full fleet count and reminder type, and list unfinished units lowest progress first with one line per unit, exact counts, display percentages, and a pending crew note where applicable. Test one and multiple incomplete units, stable sort order, and that markup and omission summaries fit within Pushover's message limit.
- [x] 2.2 Add basic styling and the authenticated `/admin` link to the alert payload. Verify the delivery payload with a mocked Pushover request, including escaped unit names, readable text when markup is stripped, and the existing test-notification behavior.

## 3. Integration Verification

- [x] 3.1 Verify both scheduled branches with mocked delivery and a mixed roster, including the active alert window, authorization, and per-alert and per-shift recipient filters.
- [x] 3.2 Run `npm run lint`, `npm run typecheck`, and `npm test`. Run `npm run build` when the required environment values are available.
