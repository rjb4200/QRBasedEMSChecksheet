## MODIFIED Requirements

### Requirement: Trend excludes work not required for the date
The trend SHALL use the authoritative summary's required and completed action counts. The trend SHALL exclude work suspended because a unit is OOS and completions recorded while OOS, while retaining credit earned in service.

#### Scenario: Unit was out of service for the date
- **WHEN** a unit is OOS for the entire operational day
- **THEN** its actions SHALL NOT contribute to that day's authoritative summary

#### Scenario: Unit's service status changes during the day
- **WHEN** a unit goes OOS or returns to service during an operational day
- **THEN** the trend SHALL reflect the authoritative summary's revised eligibility
- **AND** checks completed while OOS SHALL NOT raise the completion count on return to service
