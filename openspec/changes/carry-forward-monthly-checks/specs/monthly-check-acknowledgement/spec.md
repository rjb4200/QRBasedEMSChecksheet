# Spec Delta

## MODIFIED Requirements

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
