# Spec Delta

## ADDED Requirements

### Requirement: Scheduled reminders are accepted only in their delivery window
The system SHALL process only authenticated production schedule deliveries for a known Pushover reminder slot, from its scheduled time through 15 minutes after it. The scheduled occurrence SHALL identify the alert type and operational date. A stale or invalid invocation SHALL NOT send a reminder or be reinterpreted as another slot.

#### Scenario: Delivery arrives within the platform window
- **WHEN** the current day's scheduled 09:30 initial run arrives at 09:42 Eastern
- **THEN** the system SHALL evaluate the initial reminder for that operational date using current checkoff progress

#### Scenario: Morning run arrives at the follow-up hour
- **WHEN** a scheduled 09:30 run arrives at 13:00 Eastern
- **THEN** the system SHALL skip that stale run without sending or treating it as the follow-up

#### Scenario: Invalid, early, or unauthorized call
- **WHEN** a call lacks valid cron credentials, lacks valid schedule metadata, names an unknown slot, or arrives before the scheduled time
- **THEN** the system SHALL NOT send a scheduled notification

#### Scenario: Preview delivery
- **WHEN** a preview deployment receives a scheduled request
- **THEN** the system SHALL NOT send a production reminder

### Requirement: Scheduled reminder dispatch is unique per operational day and type
The system SHALL start at most one notification dispatch for each operational date and Pushover reminder type. Duplicate deliveries SHALL NOT repeat the dispatch, including after a partial send or a failure that occurs after dispatch has been claimed.

#### Scenario: Concurrent deliveries for the same slot
- **WHEN** two valid invocations for the same operational date and reminder type arrive concurrently
- **THEN** at most one invocation SHALL begin sending notifications

#### Scenario: Partial dispatch is redelivered
- **WHEN** a duplicate arrives after a dispatch attempted to send to only some recipients
- **THEN** it SHALL NOT replay that slot's notification batch

#### Scenario: Initial and follow-up are independent
- **WHEN** the initial alert was dispatched and the follow-up slot arrives on the same operational day
- **THEN** the follow-up SHALL evaluate current progress independently and may dispatch if units remain incomplete and eligible recipients exist

## MODIFIED Requirements

### Requirement: Missed checkoff alerts are sent via Pushover at 0930
The system SHALL schedule the initial Pushover alert daily at 09:30 in `America/New_York` and evaluate incomplete in-service units for the current daily shift when the valid delivery arrives.

#### Scenario: Incomplete units at 0930
- **WHEN** the 09:30 Eastern initial reminder arrives within its delivery window and one or more in-service units are incomplete
- **THEN** the system SHALL send a Pushover notification to admins eligible for the initial alert
- **AND** the message SHALL include the count of incomplete units

#### Scenario: All units complete at 0930
- **WHEN** the 09:30 Eastern initial reminder arrives within its delivery window and all in-service units qualify as complete
- **THEN** no Pushover notification SHALL be sent

#### Scenario: Outside quiet hours
- **WHEN** the scheduler calls the initial reminder outside 0800-2200 Eastern
- **THEN** no Pushover notification SHALL be sent

### Requirement: Follow-up alert sent at 1300 if units remain incomplete
The system SHALL schedule the follow-up Pushover alert daily at 13:00 in `America/New_York` and evaluate whether in-service units are still incomplete at the time of the valid delivery.

#### Scenario: Units still incomplete at 1300
- **WHEN** the 13:00 Eastern follow-up arrives within its delivery window and incomplete units remain
- **THEN** the system SHALL send a Pushover notification to admins eligible for the follow-up
- **AND** the message SHALL indicate it is a follow-up and include the count of still-incomplete units
- **AND** units that qualified as complete since the initial alert SHALL be omitted

#### Scenario: Units completed by 1300
- **WHEN** the 13:00 Eastern follow-up arrives within its delivery window and all in-service units now qualify as complete
- **THEN** no follow-up alert SHALL be sent

#### Scenario: Follow-up outside quiet hours
- **WHEN** the scheduler calls the follow-up outside 0800-2200 Eastern
- **THEN** no follow-up alert SHALL be sent

### Requirement: Alerts are triggered by Vercel cron, not n8n
The system SHALL use native Vercel scheduling with Eastern timezone support for both missed-checkoff reminders. No external workflow automation SHALL be required.

#### Scenario: Vercel cron triggers the handler
- **WHEN** Vercel delivers either scheduled occurrence within its valid Eastern-time window
- **THEN** the endpoint SHALL process the matching reminder without any n8n dependency

#### Scenario: Schedule follows daylight saving time
- **WHEN** Eastern time changes between standard time and daylight saving time
- **THEN** the initial and follow-up schedules SHALL continue to target 09:30 and 13:00 Eastern respectively
- **AND** neither old fixed UTC job SHALL provide a second delivery
