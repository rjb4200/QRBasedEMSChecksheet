## Purpose

Define the crew-facing compartment and shared-kit checkoff experience, including item reference data, input controls, auto-save behavior, completion, photos, and exception feedback.

## Requirements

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

### Requirement: Unit checkoff page collects crew names
The unit checkoff page SHALL allow providers checking the unit to enter crew names for the current daily checkoff.

#### Scenario: Provider names saved for current unit checkoff
- **WHEN** a crew member enters provider names below Current progress and taps the unlocked icon
- **THEN** the names are stored for that unit and daily checkoff date, the field turns green, and the icon changes to locked

#### Scenario: Provider names unlocked for editing
- **WHEN** a crew member taps the locked icon
- **THEN** the provider names field unlocks for editing, no longer counts toward completion, and can be saved again by tapping the unlocked icon

#### Scenario: Provider names field has stable size
- **WHEN** a crew member locks or unlocks provider names
- **THEN** no helper text appears or disappears below the field

#### Scenario: Crew lock counts toward completion
- **WHEN** provider names are locked for the current daily unit checkoff
- **THEN** the crew entry counts as one completed check toward the unit's current progress

#### Scenario: Crew lock updates progress immediately
- **WHEN** a crew member locks or unlocks provider names
- **THEN** the current progress count and percentage update immediately on the page

#### Scenario: Checkbox items omit par label
- **WHEN** a crew member views a checkbox yes/no item on a compartment checkoff form
- **THEN** the item does not display a par level label

### Requirement: Unit checkoff page shows past check exceptions before previous shift summary
The unit checkoff page SHALL show missing and below-par exceptions from the previous shift near the bottom of the page, followed by the previous shift completion summary.

#### Scenario: Past check exceptions displayed
- **WHEN** the previous shift has submitted missing or below-par items
- **THEN** the unit checkoff page lists those exceptions under "Exceptions for past check"

#### Scenario: Previous shift summary moved below exceptions
- **WHEN** the unit checkoff page renders
- **THEN** the Previous shift summary appears below the Exceptions for past check section

### Requirement: Quantity items use stepper input
Items with input type "quantity" SHALL use large [-] and [+] stepper components for adjusting counts.

#### Scenario: User adjusts quantity with stepper
- **WHEN** user taps [+] or [-] on a quantity item
- **THEN** the count increments or decrements by 1

#### Scenario: Quantity defaults to par level
- **WHEN** a quantity form first loads with no prior data
- **THEN** the quantity is pre-populated to the par level value

### Requirement: Checkbox items use toggle input
Items with input type "checkbox" SHALL display a toggle or checkbox for done/not-done status.

#### Scenario: User marks checkbox item as done
- **WHEN** user taps a checkbox item
- **THEN** the item is marked as completed

### Requirement: Condition items use status selector
Items with input type "condition" SHALL provide a status selector (OK/Low/Missing) with an optional numeric value field for items like PSI readings.

#### Scenario: User records O2 tank condition
- **WHEN** user selects a condition item for O2 tank
- **THEN** user can select OK/Low/Missing and optionally enter the PSI value

### Requirement: Forms auto-save in real-time
The checkoff form SHALL automatically save entered data to the database in real-time to prevent data loss.

#### Scenario: Data persists across form interactions
- **WHEN** user enters values and navigates away briefly
- **THEN** all entered data is preserved when returning to the form

### Requirement: Time-on-page is logged for each compartment
The system SHALL log the duration a user spends on each compartment checkoff form for analytics purposes.

#### Scenario: Time logged on form submission
- **WHEN** user submits a completed compartment form
- **THEN** the time-on-page duration is recorded with the submission data

### Requirement: Forms display compartment photo if available
If a compartment has an uploaded photo, the checkoff form SHALL display the photo at the top of the form.

#### Scenario: Photo displayed on form
- **WHEN** user opens a compartment form that has a photo
- **THEN** the photo is displayed above the item list

#### Scenario: No photo gracefully handled
- **WHEN** user opens a compartment form without a photo
- **THEN** the form displays without a photo section

### Requirement: Form submission marks compartment as completed
When the user submits a completed checkoff form, the compartment status SHALL change from Yellow to Green and the data SHALL be saved to the database.

#### Scenario: Successful form submission
- **WHEN** user taps the submit button on a checkoff form
- **THEN** compartment status becomes Green and data is archived for the shift

### Requirement: Checkoff item cards display live exception feedback
The checkoff form SHALL classify each item card from the current live form value and display visual feedback for missing, understocked, overstocked, and non-OK condition states while the crew member is checking the compartment or shared kit.

#### Scenario: Unchecked checkbox displays missing feedback
- **WHEN** a crew member leaves a checkbox item unchecked
- **THEN** the item card displays a `Missing` indicator with red visual treatment including a light red background and red border

#### Scenario: Quantity below par displays understocked feedback
- **WHEN** a crew member enters a quantity lower than the item's par level
- **THEN** the item card displays understocked feedback with red visual treatment including a light red background and red border

#### Scenario: Quantity at par is visually neutral
- **WHEN** a crew member enters a quantity exactly equal to the item's par level
- **THEN** the item card remains visually neutral and does not display par or helper text

#### Scenario: Quantity over par by one displays text-only feedback
- **WHEN** a crew member enters a quantity exactly one greater than the item's par level
- **THEN** the item card displays helper text in the format `Overstocked: +1` without applying amber background or amber border treatment

#### Scenario: Quantity over par by two or more displays amber feedback
- **WHEN** a crew member enters a quantity at least two greater than the item's par level
- **THEN** the item card displays helper text in the format `Overstocked: +X` and uses amber attention treatment with a pale amber background or border accent

#### Scenario: Non-OK condition displays amber feedback
- **WHEN** a crew member selects a condition status other than `OK`
- **THEN** the item card uses amber attention treatment rather than red failure treatment

#### Scenario: Feedback updates as values change
- **WHEN** a crew member changes a quantity, checkbox, or condition value while the form is open
- **THEN** the item card feedback updates immediately without requiring navigation, submit, or a separate detail view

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
