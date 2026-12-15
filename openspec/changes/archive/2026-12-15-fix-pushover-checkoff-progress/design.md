# Design

## Context

The cron route asks for `shift_archives` for the active shift, but the shift-reset function writes snapshots for the previous shift and already includes crew in its archive totals. The route never reads the active `compartment_checks` rows and adds crew again if an archive is present. The daily report's `getAllUnits` already provides a lightweight live read of in-service units, current compartment and kit checkoffs, and crew confirmations, with read errors propagated.

## Goals / Non-Goals

**Goals:** Share the live counts, apply the alert cutoff once, and build both message variants from the same progress snapshot.

**Non-Goals:** Do not reuse Fleet's cached dashboard payload, exception queries, or historical indicators for a scheduled reminder. Do not change what email or dashboard consumers consider complete.

## Decisions

1. **Reuse the daily-report live progress read.** Use the cron route's operational date and reuse `getAllUnits`, moving the shared read to a neutral module only if needed and preserving the email caller's contract. This preserves the current in-service, non-deleted roster and avoids loading email recipients, discrepancies, or Fleet's cached view. No archive data is needed. A failed progress read goes through the existing cron error path.
2. **Compare raw counts.** Use integer comparison (`completed × 100 > required × 85`) and derive display percentages separately. Use the full eligible roster as the title denominator, then sort the incomplete subset by the actual ratio, with natural unit-name order as a tie-breaker. Recalculate for each run, so the follow-up reflects checkoffs saved after the initial reminder.
3. **Make the title and plain-text message useful independently.** Example title: `Fleet follow-up: 3 of 7 units still incomplete`. Example line: `EC7: 75% (6 of 8 checks) - crew not confirmed`. Use short lines rather than progress bars or aligned columns, which can wrap unpredictably. For the expanded view, use Pushover's basic HTML for bold unit names, escaping dynamic text, and send the Fleet link as `url` and `url_title`. Derive the `/admin` URL using the existing app-origin helper so it opens the normal authenticated dashboard.

## Risks / Trade-offs

- **Formatting is stripped in mobile previews** → Keep the count in the title, and keep the body intelligible with no styling.
- **A larger fleet or long unit names can exceed Pushover's 1,024-character message limit** → Budget the actual serialized message text, including markup and an omission line; retain whole lines and the full count in the title.
- **Existing cron times are defined in UTC** → Preserve the current schedules and hour gating. The main spec names nominal Eastern times; daylight-saving schedule alignment is separate from this change.

## Migration Plan

No database or environment migration is needed. Keep cron authorization, recipient and shift opt-ins, and dashboard authentication in place. Verify using mocked Pushover delivery and development data. Roll back by reverting the application change; there is no data to unwind.
