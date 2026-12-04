## ADDED Requirements

### Requirement: Autosave cannot modify a completed check

An autosave write SHALL NOT modify a check whose stored status is `completed`. When an `in_progress` save targets an existing `completed` row, the stored status, item data, time on page, completion timestamps, checked-by value, and started-at value SHALL remain unchanged.

#### Scenario: In-progress autosave arrives after completion
- **WHEN** a check is already `completed`
- **AND** an `in_progress` autosave targets the same unit, target, shift date, and shift period
- **THEN** the completed row's status SHALL remain `completed`
- **AND** its item data SHALL remain the submitted values
- **AND** its completion timestamps and checked-by value SHALL remain unchanged

#### Scenario: Page-load save arrives after completion
- **WHEN** a completed check exists
- **AND** a page-load or autosave request targets it with `in_progress` status
- **THEN** the request SHALL NOT change the completed row's item data or completion evidence

#### Scenario: Explicit resubmission may update a completed check
- **WHEN** an explicit submission targets an existing completed check
- **THEN** the submission SHALL write the submitted item data
- **AND** the row SHALL remain `completed`

### Requirement: Page-load creation does not overwrite existing check data

Page-load creation of an in-progress check SHALL create a row only when none exists for the normalized target identity. If a row already exists, creation SHALL NOT change its status, item data, time on page, or started-at value.

#### Scenario: Page load finds no existing check
- **WHEN** a user opens a checkoff page with no check for the current shift
- **THEN** the system SHALL create an `in_progress` row
- **AND** the row SHALL NOT contain a stale item-data snapshot read during page render

#### Scenario: Page load finds an existing check
- **WHEN** a user opens a checkoff page and a check already exists for the current shift
- **THEN** the existing row's status and item data SHALL remain unchanged
- **AND** no second row SHALL be created
