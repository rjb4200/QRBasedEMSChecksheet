## MODIFIED Requirements

### Requirement: Operational day has an immutable required-action manifest
For each operational day, the system SHALL create a manifest containing every required compartment, kit, and crew-confirmation action for each in-service unit. The manifest SHALL preserve the unit, target identity, target type, and requirement disposition for the day. Monthly-check acknowledgements SHALL NOT be represented as required manifest actions.

#### Scenario: Day initialization snapshots required actions
- **WHEN** an operational day is initialized
- **THEN** the system SHALL create one required action for every snapshot compartment and kit target of each in-service unit
- **AND** the system SHALL create one required crew-confirmation action for each in-service unit
- **AND** the system SHALL not create a required action for a monthly-check acknowledgement

#### Scenario: Day initialization is retried
- **WHEN** day initialization is invoked more than once for the same operational day
- **THEN** the manifest SHALL contain no duplicate actions
- **AND** the existing required-action set SHALL remain unchanged
