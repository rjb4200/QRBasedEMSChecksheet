# Monthly Check Acknowledgement Specification

## Purpose

Make a unit's monthly inventory obligation unmissable by requiring its crew to accept responsibility before that unit's normal checkoff actions can proceed.

## Requirements

### Requirement: Monthly-due units require crew acknowledgement
The system SHALL gate the dashboard and compartment and kit checkoffs of an in-service unit while it has an unacknowledged monthly requirement due today or overdue. A requirement SHALL carry forward only if its original local due date is on or after December 20, 2026 and on or after the unit's creation date. If several eligible dates are outstanding, the gate SHALL present them oldest first.

#### Scenario: Unit dashboard is gated on a monthly due date
- **WHEN** a crew opens an in-service unit dashboard on a scheduled monthly-check date with no acknowledgement for that date
- **THEN** the system SHALL show the acknowledgement gate before normal checkoff actions
- **AND** the gate SHALL identify the requirement as due today if no older eligible requirement is pending

#### Scenario: QR checkoff is gated on a monthly due date
- **WHEN** a crew opens a compartment or kit checkoff route for a monthly-due unit before acknowledgement
- **THEN** the system SHALL display the acknowledgement gate
- **AND** the system SHALL NOT permit item checkoff actions until acknowledgement is saved

#### Scenario: December 20 due date carries forward
- **WHEN** a unit's December 20 monthly requirement was unacknowledged and the crew opens its dashboard or a QR checkoff route on December 21
- **THEN** the system SHALL show **Monthly Check Overdue** with December 20 as the original due date

#### Scenario: Earlier missed dates do not carry forward
- **WHEN** a crew opens a unit after a missed due date before December 20, 2026 and no other requirement is pending
- **THEN** the system SHALL provide the normal checkoff workflow without an overdue gate

#### Scenario: Acknowledgement clears its original due date
- **WHEN** a crew saves an overdue acknowledgement
- **THEN** the system SHALL save it against the original due date
- **AND** the gate SHALL show the next pending requirement or restore normal checkoff when none remain

#### Scenario: Non-due units remain ungated
- **WHEN** a crew opens a unit with no pending due or overdue monthly requirement
- **THEN** the system SHALL provide the normal checkoff workflow without a monthly acknowledgement gate

### Requirement: Acknowledgement is attributable and explicit
The system SHALL require a locked, nonblank crew/provider entry before accepting a monthly acknowledgement. The acknowledgement SHALL state that the crew accepts responsibility for completing the monthly inventory check; it SHALL NOT state that the physical inventory check has been completed.

#### Scenario: Crew acknowledgement is saved
- **WHEN** a crew with locked, nonblank provider names accepts the monthly requirement
- **THEN** the system SHALL save one acknowledgement for the unit and scheduled due date
- **AND** the acknowledgement SHALL retain the provider names and acknowledgement timestamp
- **AND** the normal workflow for that unit SHALL become available for that date

#### Scenario: Missing crew entry prevents acknowledgement
- **WHEN** a crew attempts to accept the monthly requirement without locked, nonblank provider names
- **THEN** the system SHALL not save the acknowledgement
- **AND** the system SHALL explain that crew/provider names must be locked first

#### Scenario: Repeat acknowledgement is not required
- **WHEN** an acknowledgement already exists for a unit and its scheduled due date
- **THEN** subsequent visits to that unit's dashboard and checkoff routes on that date SHALL not show the gate

### Requirement: Monthly acknowledgement is auditable but separate from daily completion
The system SHALL retain the monthly acknowledgement for administrative and historical review. A monthly acknowledgement SHALL NOT count as completion of the physical monthly inventory check and SHALL NOT change daily checkoff completion totals or percentages.

#### Scenario: Historical acknowledgement is visible
- **WHEN** an administrator reviews the unit's record for a date with a saved monthly acknowledgement
- **THEN** the system SHALL show that the monthly requirement was acknowledged with the recorded provider names and timestamp

#### Scenario: Daily completion is unchanged
- **WHEN** a crew saves a monthly acknowledgement
- **THEN** the daily checkoff completion ledger SHALL retain its existing required and completed action counts
