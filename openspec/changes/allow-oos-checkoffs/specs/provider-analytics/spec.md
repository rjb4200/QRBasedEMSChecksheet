## ADDED Requirements

### Requirement: OOS checkoffs are excluded from provider metrics
Provider Analytics SHALL exclude checkoffs completed while the unit is out of service from completed counts, average duration, discrepancy rate, and tracked item counts. Later service changes SHALL NOT reclassify a past submission.

#### Scenario: A provider completes work during an OOS interval
- **WHEN** a provider submits an OOS checkoff and the unit later returns to service
- **THEN** Provider Analytics SHALL exclude that submission from the provider's metrics

#### Scenario: In-service work precedes an OOS interval
- **WHEN** a provider submits an in-service checkoff and the unit is later marked OOS
- **THEN** the eligible in-service submission SHALL still contribute to provider metrics
