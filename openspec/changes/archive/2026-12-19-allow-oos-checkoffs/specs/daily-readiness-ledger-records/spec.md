## MODIFIED Requirements

### Requirement: Records show readiness state for each unit
The Records page SHALL classify each unit row as checked, incomplete, not started, or not required for the selected date. When a unit is required, its readiness state and displayed completion totals SHALL use eligible actions and eligible completion evidence.

#### Scenario: Unit is checked
- **WHEN** a required unit has date-specific completion evidence above the complete threshold
- **THEN** the unit row SHALL show a checked readiness state

#### Scenario: Unit is incomplete
- **WHEN** a required unit has date-specific required checkoff activity but does not meet the complete threshold
- **THEN** the unit row SHALL show an incomplete readiness state

#### Scenario: Unit is not started
- **WHEN** a required unit has no date-specific activity for required work
- **THEN** the unit row SHALL show a not started readiness state

#### Scenario: Unit is not required
- **WHEN** a unit is out of service, archived for that date, or otherwise not required for daily checks
- **THEN** the unit row SHALL show a not required readiness state

#### Scenario: Optional checkoff is saved while OOS
- **WHEN** a supervisor reviews a date with saved OOS checkoffs
- **THEN** the saved checkoff details SHALL remain available for review
- **AND** their completion SHALL NOT contribute to readiness totals or make the unit checked, including when the unit returned to service during that day
