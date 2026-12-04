## Purpose

Define how compartment and kit checkoff forms order, coalesce, and flush autosave writes so the latest visible edits are the values persisted.

## ADDED Requirements

### Requirement: Autosave requests are serialized

The checkoff form SHALL have at most one autosave request in flight at a time. Edits made while a request is in flight SHALL replace a single pending snapshot rather than start additional parallel requests.

#### Scenario: Edit arrives during an in-flight save
- **WHEN** an autosave is in flight
- **AND** the crew changes one or more values
- **THEN** no second save request SHALL start before the in-flight request completes
- **AND** only the newest snapshot SHALL remain pending

#### Scenario: Rapid repeated edits
- **WHEN** a crew changes the same value several times within the debounce window
- **THEN** the form SHALL issue one save for the final value rather than one save per intermediate value

### Requirement: Latest edited snapshot is persisted last

When an autosave completes and a newer snapshot is pending, the form SHALL immediately send the newer snapshot. An earlier request completing after a newer request SHALL NOT be able to leave older values as the stored state.

#### Scenario: Pending snapshot after completion
- **WHEN** a save completes successfully
- **AND** a newer snapshot is pending
- **THEN** the newer snapshot SHALL be sent without waiting for another debounce interval

#### Scenario: Slow earlier request
- **WHEN** an earlier autosave is slow to finish
- **AND** newer edits occur
- **THEN** the newer snapshot SHALL be persisted after the earlier request finishes

### Requirement: Pending autosave flushes when leaving the form

When the checkoff form unmounts with a debounced save still pending, the form SHALL cancel the timer and immediately attempt to save the latest visible snapshot instead of discarding it.

#### Scenario: Navigation within the debounce window
- **WHEN** a crew edits a value and navigates away before the debounce interval elapses
- **THEN** the latest snapshot SHALL be sent before or during unmount
- **AND** the edit SHALL NOT be silently discarded

#### Scenario: Unmount while a save is in flight
- **WHEN** the form unmounts while a save is in flight and a newer snapshot is pending
- **THEN** the newer snapshot SHALL be sent when the in-flight request finishes

### Requirement: Save feedback reflects actual persistence

The form SHALL show a saved state only after the most recent visible snapshot has been acknowledged by the server. Failed or offline saves SHALL keep the edits visible, display the failure, and offer a retry.

#### Scenario: Save fails
- **WHEN** an autosave request fails
- **THEN** the form SHALL display a failure state
- **AND** the current edits SHALL remain in the form
- **AND** the form SHALL NOT display "Saved"

#### Scenario: Retry after failure
- **WHEN** a crew retries after a failed save
- **THEN** the latest visible snapshot SHALL be sent
- **AND** the saved state SHALL appear only after the server acknowledges it

#### Scenario: Offline then reconnect
- **WHEN** the device is offline while edits are made
- **THEN** the edits SHALL remain visible with an offline indicator
- **AND** the form SHALL attempt to save them after connectivity returns

### Requirement: Submission coordinates with autosave

Final submission SHALL cancel any pending debounce, suppress new autosaves while submitting, and send the latest visible item values and section comment. No autosave SHALL change a completed check afterward.

#### Scenario: Submit during an in-flight save
- **WHEN** a crew submits while an autosave is in flight
- **THEN** the form SHALL wait for or supersede the in-flight save before submitting
- **AND** the submitted item values and section comment SHALL match the latest visible form
- **AND** no subsequent autosave SHALL revert the completed row

### Requirement: Sequencing applies to compartment and kit checkoffs

The same save sequencing SHALL apply to compartment checkoff forms and shared-kit checkoff forms.

#### Scenario: Kit autosave ordering
- **WHEN** a crew edits a shared-kit checkoff rapidly
- **THEN** the kit check SHALL persist the latest visible snapshot using the same serialized behavior as a compartment check
