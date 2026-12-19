## MODIFIED Requirements

### Requirement: OOS units display with dimmed styling
The system SHALL apply a dimmed visual style to OOS unit cards on the Fleet Matrix to indicate that checkoffs are optional while the unit is out of service.

#### Scenario: OOS unit shows dimmed styling
- **WHEN** a unit has `status = out_of_service`
- **THEN** the unit card on the fleet matrix SHALL display with reduced opacity/dimmed appearance

### Requirement: OOS visual style communicates expectation
The dimmed styling combined with the OOS badge SHALL communicate the unit's service status and that checkoffs are not required while it is OOS.

#### Scenario: OOS unit clearly communicated as not for checkoff
- **WHEN** viewing the fleet matrix with OOS units present
- **THEN** the OOS units SHALL be visually distinct from active units
- **AND** the combination of dimmed styling and OOS badge SHALL immediately communicate that these units are out of service
- **AND** the OOS status SHALL NOT block a crew from performing a normal QR checkoff
