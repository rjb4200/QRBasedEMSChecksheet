# Daily Checkoff Completion Ledger Specification

## Purpose

Define the authoritative daily manifest and completion summary for required checkoff work.

## Requirements

### Requirement: Operational day has an immutable required-action manifest
The system SHALL snapshot the unit and target identities for required checkoff work at day initialization. Retries SHALL preserve the existing manifest. A same-day return to service SHALL add previously unsnapshotted eligible targets for a unit that began the day OOS. Monthly-check acknowledgements SHALL NOT appear in the manifest.

#### Scenario: Day initialization snapshots required actions
- **WHEN** an operational day is initialized
- **THEN** the system SHALL create one required action for each snapshot compartment, kit, and crew confirmation of every in-service unit
- **AND** it SHALL create no required action for an OOS unit or a monthly-check acknowledgement

#### Scenario: Day initialization is retried
- **WHEN** day initialization is invoked more than once for the same operational day
- **THEN** the manifest SHALL contain no duplicate actions
- **AND** initialization SHALL NOT reset an existing action's disposition

### Requirement: Completion summary is database maintained
The system SHALL maintain one daily completion summary from the manifest and eligible completion evidence. The summary SHALL include required actions, completed actions, required units, fully complete units, and summary state. Work excluded due to OOS SHALL contribute to neither required nor completed action totals.

#### Scenario: Check completion updates the summary
- **WHEN** a required check target is saved as completed while its unit is in service
- **THEN** the day's completed action count SHALL include that target
- **AND** the summary SHALL update without requiring a Records page request

#### Scenario: Crew confirmation updates the summary
- **WHEN** a required crew entry is locked with nonblank provider names while its unit is in service
- **THEN** the day's completed action count SHALL include that crew action
- **AND** the summary SHALL update without requiring a Records page request

#### Scenario: OOS work is submitted
- **WHEN** a crew completes a compartment, kit, or crew confirmation while its unit is OOS
- **THEN** the system SHALL retain the submission as optional work
- **AND** it SHALL NOT earn completion credit or replace credit already earned for that target in service
- **AND** no unit SHALL count as required or fully complete solely because of optional work

### Requirement: Mid-day exceptions are explicit and auditable
The system SHALL automatically suspend unfinished required actions when an admin marks a unit OOS and SHALL preserve credit earned before that transition. Service-related suspensions and reinstatements SHALL be auditable and distinct from manual supervisor excusals.

#### Scenario: Unit becomes unavailable after day initialization
- **WHEN** a unit is marked OOS after its actions were required in the manifest
- **THEN** unfinished actions SHALL immediately stop counting as required with no separate supervisor step
- **AND** actions already completed in service SHALL retain their earned credit

#### Scenario: Unit returns to service on the same operational day
- **WHEN** an admin returns an OOS unit to service during the same operational day
- **THEN** only still-unfinished and unexcused compartment, kit, and crew actions SHALL become required
- **AND** actions completed while OOS SHALL stay excluded and SHALL NOT need to be repeated
- **AND** this rule SHALL also apply if the unit was OOS at day initialization

#### Scenario: Supervisor excuses remaining actions
- **WHEN** a supervisor records an excusal reason for a unit's remaining required actions
- **THEN** the affected actions SHALL be marked excused with the actor and timestamp
- **AND** the day's required action count SHALL exclude those actions
- **AND** later service changes SHALL NOT override the manual excusal

### Requirement: Historical summary states are transparent
The system SHALL distinguish live, finalized, and reconstructed completion summaries.

#### Scenario: Post-cutover day is finalized
- **WHEN** a post-cutover operational day closes
- **THEN** its completion summary SHALL be marked finalized
- **AND** later unit or target configuration changes SHALL NOT alter its required or completed counts

#### Scenario: Legacy history is backfilled
- **WHEN** pre-cutover raw records are used to create a completion summary
- **THEN** the summary SHALL be marked reconstructed
- **AND** the interface SHALL NOT present it as a finalized manifest-backed result
