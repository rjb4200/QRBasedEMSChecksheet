## Purpose

Define atomic save semantics for compartment and kit checkoff writes, including normalized conflict identity, duplicate prevention, and submit/autosave coordination.

## Requirements

### Requirement: Checkoff saves use atomic upsert with onConflict

All writes to the `compartment_checks` table SHALL use atomic save semantics targeting the normalized unique identity `(unit_id, target_type, target_id, shift_date, shift_period)`, instead of a separate SELECT followed by INSERT or UPDATE. Implementations MAY use Supabase `.upsert()` with the normalized `onConflict` option or a database RPC/function when required to preserve completed-status semantics atomically.

#### Scenario: Compartment target upsert uses normalized conflict columns

- **WHEN** saving a checkoff for a compartment target
- **THEN** the write SHALL identify the row with `target_type = compartment` and `target_id = compartment_id`
- **AND** the atomic conflict target SHALL be `unit_id,target_type,target_id,shift_date,shift_period`

#### Scenario: Kit target upsert uses normalized conflict columns

- **WHEN** saving a checkoff for a kit target
- **THEN** the write SHALL identify the row with `target_type = kit` and `target_id = unit_kit_id`
- **AND** the atomic conflict target SHALL be `unit_id,target_type,target_id,shift_date,shift_period`

#### Scenario: No duplicate rows from concurrent saves

- **WHEN** two concurrent save requests target the same (unit, target_type, target_id, shift_date, shift_period)
- **THEN** exactly one row SHALL exist in `compartment_checks` after both requests complete

#### Scenario: Completed status is not downgraded atomically

- **WHEN** an existing row is already completed
- **AND** a later in-progress autosave targets the same normalized check identity
- **THEN** the atomic save SHALL NOT change the row status from completed back to in_progress

### Requirement: Page-load auto-create uses atomic upsert

The server component page-load logic that creates an in-progress checkoff row SHALL use atomic save semantics targeting the normalized unique identity `(unit_id, target_type, target_id, shift_date, shift_period)` instead of a SELECT-then-INSERT pattern.

#### Scenario: Page-load creates in-progress row atomically

- **WHEN** a user navigates to a checkoff page for a target with no existing check
- **THEN** the system SHALL upsert an in_progress row atomically without a separate SELECT-then-INSERT write path

#### Scenario: Concurrent page loads produce one row

- **WHEN** two browser tabs load the same checkoff page simultaneously
- **THEN** exactly one compartment_checks row SHALL exist for that normalized target identity

### Requirement: Auto-save timer is cancelled on manual submit

The 700ms auto-save debounce timer SHALL be cleared when the user clicks the Submit button, and auto-saves SHALL be suppressed while a submission is in-flight.

#### Scenario: Submit clears auto-save timer

- **WHEN** user clicks "Submit Compartment" (or kit equivalent)
- **THEN** any pending auto-save timer SHALL be cancelled

#### Scenario: Auto-save suppressed during submission

- **WHEN** a submission is in-flight (isSubmitting is true)
- **THEN** the auto-save callback SHALL return without making a network request

#### Scenario: Completed check is not overwritten

- **WHEN** a checkoff has been submitted as "completed"
- **THEN** no subsequent auto-save SHALL change its status back to "in_progress"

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
