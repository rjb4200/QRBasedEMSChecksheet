# Provider Analytics Specification

## Purpose

Define how check duration and discrepancy data are summarized by provider and filtered for review.

## Requirements

### Requirement: Time-to-complete is tracked per compartment
The system SHALL record the time duration from when a user opens a compartment form to when they submit it.

#### Scenario: Time recorded on submission
- **WHEN** user submits a compartment checkoff
- **THEN** the time-on-page duration is stored with the submission record

### Requirement: Average time-to-complete is calculated per employee
The admin dashboard SHALL display the average time-to-complete for each employee across all compartments.

#### Scenario: View employee average time
- **WHEN** admin views provider analytics
- **THEN** each employee's average time per compartment is displayed

### Requirement: Discrepancy rate is tracked per employee
The system SHALL track the rate at which an employee's entered quantities differ from the par level.

#### Scenario: Discrepancy rate calculated
- **WHEN** admin views provider analytics
- **THEN** each employee's discrepancy rate (items where count != par level) is displayed

### Requirement: Analytics are filterable by date range and unit
Provider analytics SHALL support filtering by date range and specific units.

#### Scenario: Filter analytics by date
- **WHEN** admin filters analytics to last 30 days
- **THEN** only data from the last 30 days is included in calculations

#### Scenario: Filter analytics by unit
- **WHEN** admin filters analytics to "Medic 1"
- **THEN** only data from Medic 1 checkoffs is included

### Requirement: Time-on-page data is used for analytics only
Time-on-page data SHALL NOT trigger automatic alerts or flag users - it is available for manual review only.

#### Scenario: Time data available for review
- **WHEN** admin views an employee's analytics
- **THEN** time-on-page data is displayed but no automated flags are shown

### Requirement: OOS checkoffs are excluded from provider metrics
Provider Analytics SHALL exclude checkoffs completed while the unit is out of service from completed counts, average duration, discrepancy rate, and tracked item counts. Later service changes SHALL NOT reclassify a past submission.

#### Scenario: A provider completes work during an OOS interval
- **WHEN** a provider submits an OOS checkoff and the unit later returns to service
- **THEN** Provider Analytics SHALL exclude that submission from the provider's metrics

#### Scenario: In-service work precedes an OOS interval
- **WHEN** a provider submits an in-service checkoff and the unit is later marked OOS
- **THEN** the eligible in-service submission SHALL still contribute to provider metrics
