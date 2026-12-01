# Spec Delta

## MODIFIED Requirements

### Requirement: Checkoff forms display item list with par levels and previous shift data
Each compartment or shared-kit checkoff form SHALL display assigned items with their existing par-level presentation and readable previous check values for reference. Each equipment card SHALL label this reference `Previous:` beneath its equipment name, without exposing serialized objects or raw object keys.

#### Scenario: Form loads with item list
- **WHEN** a crew member opens a compartment checkoff form
- **THEN** all items for that compartment are displayed with name, existing par-level presentation, and readable previous check values

#### Scenario: Shared kit uses the same previous-value presentation
- **WHEN** a crew member opens a shared-kit checkoff form
- **THEN** each equipment card uses the same previous-value labels and formatting as a compartment checkoff

### Requirement: Checkoff forms do not require login
Routine compartment checkoff forms SHALL be accessible and submittable without a Supabase authentication session.

#### Scenario: Public QR checkoff opens
- **WHEN** an unauthenticated crew member scans a valid compartment QR code
- **THEN** the form opens without requiring email login

#### Scenario: Public QR checkoff submits
- **WHEN** an unauthenticated crew member completes and submits the form
- **THEN** the compartment is marked completed and data is saved without a user identity

#### Scenario: Previous shift data shown alongside par level
- **WHEN** user views an item with quantity input
- **THEN** the reference line shows `Previous: Y` where Y is the previous check value
- **AND** existing conditional par-level labels remain unchanged rather than requiring a combined `Par: X | Prev: Y` string

## ADDED Requirements

### Requirement: Previous values use type-aware readable labels
Crew checkoff equipment cards SHALL display condition status with any usable optional value, numeric quantities including zero, and checkbox history as `Done` or `Not done`. Formatting SHALL preserve the meaning of saved data without changing it.

#### Scenario: Condition has no optional value
- **WHEN** the prior condition is `{ "status": "OK", "value": "" }`
- **THEN** the card displays `Previous: OK`

#### Scenario: Condition has an optional value
- **WHEN** the prior condition is `{ "status": "Low", "value": "85" }`
- **THEN** the card displays `Previous: Low — 85`

#### Scenario: Missing condition and zero optional value
- **WHEN** the prior condition has status `Missing` and no value
- **THEN** the card displays `Previous: Missing`
- **AND** a condition with status `Low` and numeric optional value `0` displays `Previous: Low — 0`

#### Scenario: Quantity preserves zero
- **WHEN** the prior quantity is the number `0`
- **THEN** the card displays `Previous: 0`
- **AND** other finite numeric quantities display their numeric value

#### Scenario: Checkbox preserves false
- **WHEN** the prior checkbox value is `false`
- **THEN** the card displays `Previous: Not done`
- **AND** a prior value of `true` displays `Previous: Done`

### Requirement: Unusable previous values have neutral fallbacks
Missing or unusable previous data SHALL display `Previous: Not recorded`. Recognizable legacy scalars SHALL be readable without silently assigning a normal condition or treating arbitrary strings as true. Nested values and unknown object shapes SHALL NOT leak serialization artifacts into equipment cards.

#### Scenario: Previous value absent
- **WHEN** the previous value is absent, null, empty, or whitespace-only
- **THEN** the card displays `Previous: Not recorded`

#### Scenario: Malformed previous value
- **WHEN** the previous value is an array, an unrecognized object, or an invalid scalar for the item type
- **THEN** the card displays `Previous: Not recorded`
- **AND** it does not display JSON, raw object keys, or `[object Object]`

#### Scenario: Legacy scalars recognized
- **WHEN** previous values are condition string `Low`, quantity string `0`, or checkbox string `false`
- **THEN** they display `Previous: Low`, `Previous: 0`, and `Previous: Not done` respectively

#### Scenario: Partial condition retains usable information
- **WHEN** a prior condition contains a recognized status and an unusable nested optional value
- **THEN** only the recognized status is displayed
- **AND** a usable optional value without a recognized status is displayed with `Unknown` rather than an invented `OK` status

### Requirement: Previous text remains readable without changing current checks
Previous-value text SHALL wrap without clipping or introducing horizontal overflow at 320, 375, and 390px viewport widths. Display formatting SHALL NOT alter current controls, defaults, warning classification, historical data, autosave, or submission payloads.

#### Scenario: Long condition value on narrow screens
- **WHEN** a previous condition contains long text or an unbroken token at each supported narrow viewport width
- **THEN** its reference text wraps within the equipment card without clipping or horizontal overflow

#### Scenario: Reference rendering leaves values unchanged
- **WHEN** the previous-value reference is rendered for any item type
- **THEN** current form controls and values remain unchanged
- **AND** the formatter does not mutate previous data or change data passed to save and submit actions
