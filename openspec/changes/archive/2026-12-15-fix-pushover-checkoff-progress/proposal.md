# Proposal

## Why

Pushover can report all seven units as still incomplete because the reminder looks for the active day's progress in shift archives written for the previous day. The current single-line list also hides all but three unfinished units and makes their progress hard to scan.

## What Changes

- Use current operational-day checkoffs for both Pushover reminders. An in-service unit qualifies as complete for reminders when it has finished strictly more than 85% of its required checks, including crew confirmation as one check.
- Put the incomplete fleet count in the title and display each unfinished unit on its own line, lowest progress first. Include a crew confirmation note where applicable and a link to the Fleet Dashboard.
- Keep silent when every eligible unit qualifies as complete. Scheduling, recipient preferences, Fleet Dashboard status rules, email reports, and historical records are out of scope.

## Capabilities

### New Capabilities

### Modified Capabilities

- `pushover-missed-checkoff-alerts`: Use live progress, apply the greater-than-85% cutoff, and make both reminders easier to scan and act on.

## Impact

The Pushover cron route, live progress calculation, and Pushover notification payload are affected. The change needs no database migration or new service.
