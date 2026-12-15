## Purpose

Make a unit's monthly inventory obligation unmissable by requiring its crew to accept responsibility before that unit's normal checkoff actions can proceed.

## ADDED Requirements

### Requirement: Monthly-due units require crew acknowledgement
When a unit is scheduled for a monthly check on the current local calendar date, the system SHALL block the unit dashboard and all compartment and kit checkoff actions for that unit until the crew acknowledges the requirement for that scheduled date.

#### Scenario: Unit dashboard is gated on a monthly due date
- **WHEN** a crew opens a unit dashboard on the unit's scheduled monthly-check date and no acknowledgement exists for that unit and date
- **THEN** the system SHALL display a monthly-check acknowledgement gate instead of normal checkoff actions
- **AND** the gate SHALL identify that the monthly inventory check is due today

#### Scenario: QR checkoff is gated on a monthly due date
- **WHEN** a crew opens a compartment or kit checkoff route for a monthly-due unit before acknowledgement
- **THEN** the system SHALL display the acknowledgement gate
- **AND** the system SHALL NOT permit item checkoff actions until acknowledgement is saved

#### Scenario: Non-due units remain ungated
- **WHEN** a crew opens a unit that is not scheduled for a monthly check on the current local calendar date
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
