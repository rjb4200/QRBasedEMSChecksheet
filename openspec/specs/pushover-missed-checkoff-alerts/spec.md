# Pushover Missed Checkoff Alerts Specification

## Purpose

Notify opted-in admins about incomplete daily checkoffs on in-service units and show which units still need attention.

## Requirements

### Requirement: Missed checkoff alerts are sent via Pushover at 0930
The system SHALL send Pushover alerts at 0930 ET for in-service units that do not qualify as complete for the current daily shift.

#### Scenario: Incomplete units at 0930
- **WHEN** the Vercel cron triggers at 0930 ET on a day with one or more incomplete in-service units
- **THEN** the system SHALL send a Pushover notification to admins eligible for the initial alert
- **AND** the message SHALL include the count of incomplete units

#### Scenario: All units complete at 0930
- **WHEN** the Vercel cron triggers at 0930 ET and all in-service units qualify as complete
- **THEN** no Pushover notification SHALL be sent

#### Scenario: Outside quiet hours
- **WHEN** the Vercel cron triggers outside 0800-2200 ET
- **THEN** no Pushover notification SHALL be sent

### Requirement: Follow-up alert sent at 1300 if units remain incomplete
The system SHALL send a follow-up Pushover alert at 1300 ET if any in-service units are incomplete based on progress at the time of the follow-up.

#### Scenario: Units still incomplete at 1300
- **WHEN** the Vercel cron triggers at 1300 ET and incomplete units remain
- **THEN** the system SHALL send a Pushover notification to admins eligible for the follow-up
- **AND** the message SHALL indicate it is a follow-up and include the count of still-incomplete units
- **AND** units that qualified as complete since the initial alert SHALL be omitted

#### Scenario: Units completed by 1300
- **WHEN** the Vercel cron triggers at 1300 ET and all in-service units now qualify as complete
- **THEN** no follow-up Pushover notification SHALL be sent

#### Scenario: Follow-up outside quiet hours
- **WHEN** the Vercel cron triggers outside 0800-2200 ET
- **THEN** no Pushover notification SHALL be sent

### Requirement: Alert message includes unit summary
Each alert SHALL put the count of incomplete units and total eligible units in its title. The body SHALL list incomplete units in ascending order of progress, one per line, with each unit's name, completion percentage, completed and required counts, and a note if crew confirmation is pending. The expanded message SHALL offer a link to the Fleet Dashboard.

#### Scenario: Multiple incomplete units
- **WHEN** either alert fires with four incomplete units out of seven in service
- **THEN** the title SHALL indicate that four of seven are incomplete
- **AND** the body SHALL list all four unfinished units from lowest to highest progress, with no completed or out-of-service units listed

#### Scenario: Single incomplete unit
- **WHEN** either alert fires with one incomplete unit
- **THEN** the title SHALL use singular grammar and the body SHALL show one unit line

#### Scenario: Plain-text notification preview
- **WHEN** the phone strips message styling or shows only the notification title
- **THEN** the title still communicates the incomplete fleet count and identifies a follow-up when applicable

#### Scenario: Fleet list exceeds the message limit
- **WHEN** all incomplete unit lines would exceed the delivery limit
- **THEN** the alert SHALL retain the full fleet count, show as many whole unit lines as fit starting with the lowest progress, and indicate how many unit lines were omitted

### Requirement: Out-of-service units are excluded
Units marked as "Out-of-Service" SHALL NOT be included in missed-checkoff Pushover alerts.

#### Scenario: OOS unit excluded
- **WHEN** an out-of-service unit is incomplete at alert time
- **THEN** the unit SHALL NOT appear in the Pushover alert

### Requirement: Alert recipient resolution respects per-admin preferences
The system SHALL only send each Pushover alert to admin users who have explicitly opted into that specific alert type.

#### Scenario: Initial alert recipient filtering
- **WHEN** the 0930 alert fires
- **THEN** only admins with `pushover_alert_enabled = true`, `pushover_missed_checkoff = true`, AND a valid `pushover_user_key` SHALL receive the alert

#### Scenario: Follow-up alert recipient filtering
- **WHEN** the 1300 follow-up alert fires
- **THEN** only admins with `pushover_alert_enabled = true`, `pushover_missed_checkoff_fup = true`, AND a valid `pushover_user_key` SHALL receive the alert

### Requirement: Alerts are triggered by Vercel cron, not n8n
The system SHALL use native Vercel cron scheduling for missed-checkoff alerts. No external workflow automation SHALL be required.

#### Scenario: Vercel cron triggers the handler
- **WHEN** Vercel fires the scheduled cron at 0930 or 1300 ET
- **THEN** the endpoint SHALL process the alert without any n8n dependency

### Requirement: Alert sends are logged to system_logs
Each Pushover alert send attempt SHALL be logged to the `system_logs` table.

#### Scenario: Successful alert logged
- **WHEN** a Pushover alert is sent successfully
- **THEN** the system SHALL log the event with `area = "pushover"`, `action = "missed_checkoff.sent"`, an `after_data` object listing recipient usernames and incomplete unit count, and `result = "success"`

#### Scenario: Failed alert logged
- **WHEN** a Pushover alert fails to send (API error, no recipients, etc.)
- **THEN** the system SHALL log the event with `result = "failure"` and include the error message

### Requirement: Reminders use live operational-day progress
Both reminders SHALL calculate each eligible unit's progress from completed compartment and kit checkoffs for the current operational day. Crew confirmation SHALL count as one required check and SHALL be complete only when locked with nonblank provider names. A unit SHALL qualify as complete for reminders only when its completed fraction is strictly greater than 85% before display rounding.

#### Scenario: Live checkoffs precede the archive
- **WHEN** a unit has completed checks for the current operational day and has no archive for that day
- **THEN** the reminder counts the current checkoffs and ignores previous-day progress

#### Scenario: Exact cutoff
- **WHEN** one unit has completed 17 of 20 required checks and another has completed 7 of 8
- **THEN** the first unit is incomplete and the second qualifies as complete for reminders

#### Scenario: Crew confirmation can change eligibility
- **WHEN** a unit has completed six of seven equipment checks and its crew confirmation is not complete
- **THEN** it is incomplete at six of eight checks
- **AND** locking a nonblank crew entry raises it to seven of eight and qualifies it as complete for reminders

#### Scenario: Progress cannot be loaded
- **WHEN** an alert run cannot load the data needed to calculate current progress
- **THEN** it SHALL report a failed run and SHALL NOT send a progress alert with fabricated zero counts
