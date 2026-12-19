# Fleet Dashboard Specification

## Purpose

Defines the admin Fleet Panel's fleet-wide view of unit readiness and current-day checkoff completion, including per-unit progress, exceptions, comments, and operational actions.

## Requirements

### Requirement: Fleet matrix displays all units in a grid
The admin dashboard SHALL display a top-level Fleet page showing all units with their real-time compartment completion status for the current checkoff day.

#### Scenario: All units visible in fleet matrix
- **WHEN** admin opens the fleet dashboard
- **THEN** all units are displayed in a grid with their current status

### Requirement: Each unit shows compartment completion percentage
Each unit in the fleet matrix SHALL display current-shift completion progress using eligible required actions, including compartment, kit, and crew confirmation. The matrix SHALL NOT award progress for optional OOS completions.

#### Scenario: Unit shows completion percentage
- **WHEN** an admin views the fleet matrix and a unit has eligible required actions
- **THEN** its displayed completed and required counts and percentage SHALL reflect only eligible actions and completions

#### Scenario: No actions are required
- **WHEN** a unit has no eligible required actions for the current shift
- **THEN** the matrix SHALL show that completion progress is not applicable

### Requirement: Units can be toggled In-Service or Out-of-Service
The admin dashboard SHALL provide a toggle to set each unit's status to "In-Service" or "Out-of-Service."

#### Scenario: Admin toggles unit to Out-of-Service
- **WHEN** admin sets a unit to "Out-of-Service"
- **THEN** the unit is excluded from shift reset and email alert checks

#### Scenario: Admin toggles unit to In-Service
- **WHEN** admin sets a unit to "In-Service"
- **THEN** the unit is included in shift reset and email alert checks

### Requirement: Real-time status via page refresh or polling
The fleet matrix SHALL update unit statuses periodically via page refresh or automatic polling.

#### Scenario: Status updates on polling interval
- **WHEN** the polling interval elapses (every 30 seconds)
- **THEN** the fleet matrix refreshes with current completion data

### Requirement: Fleet page can print daily check sheets
The admin Fleet page SHALL provide a print action for the current daily check sheets in a compact three-column print layout intended to fit a daily packet on front/back letter pages.

#### Scenario: Print current daily check sheets
- **WHEN** admin clicks "Print Today's Check Sheets" on the Fleet page
- **THEN** the system opens a print-ready document containing all units, compartments, check statuses, and submitted item values for the current daily checkoff

#### Scenario: Current daily check sheets use records-compatible unit availability
- **WHEN** daily check sheets are printed for a date
- **THEN** units created after that date are excluded unless a saved daily unit ledger includes them for that date

#### Scenario: Daily check sheets use compact print layout
- **WHEN** the print-ready daily check sheets render
- **THEN** the document uses a three-column layout with print CSS for letter paper, compact typography, reduced margins, rounded box fragments across page breaks, and crew names when available

#### Scenario: Printed units start on separate pages
- **WHEN** the print-ready daily check sheets render multiple units
- **THEN** each unit starts on its own printed page and does not share that page with another unit

#### Scenario: Printed unit header repeats across pages
- **WHEN** a unit's print-ready daily check sheet extends across multiple printed pages
- **THEN** each printed page for that unit repeats the unit header with title, unit/date, status, crew, generated timestamp, and completion count

#### Scenario: Print page preview remains readable
- **WHEN** admin opens the print page in the browser before printing
- **THEN** the page uses normal card-style formatting instead of exposing print-only table layout artifacts

#### Scenario: Printed exceptions are emphasized
- **WHEN** the print-ready daily check sheets include missing or below-par item exceptions
- **THEN** those exception rows display in red text with a red outline box

#### Scenario: Printed checkbox items omit par label
- **WHEN** the print-ready daily check sheets include checkbox yes/no items
- **THEN** those checkbox rows do not display a par value

### Requirement: Fleet page displays submitted item exceptions by date
The admin Fleet page SHALL display submitted checkoff items that are missing or below their configured par count for the last 7 days by default, grouped by date and by unit within each date.

#### Scenario: Exceptions grouped by date and unit
- **WHEN** admin opens the Fleet page
- **THEN** the exceptions panel SHALL show daily date sections, each containing collapsible unit sections with exception counts

#### Scenario: Last three days expanded
- **WHEN** the exceptions panel renders
- **THEN** the most recent three date sections are expanded by default and older date sections are closed

#### Scenario: Exception rows are compact
- **WHEN** exception items are displayed within a unit section
- **THEN** each item SHALL render as a compact line showing item name, compartment name, and issue
- **AND** the panel SHALL NOT use a wide horizontal table

#### Scenario: Exceptions filtered by date
- **WHEN** admin selects a from/to date range
- **THEN** the exceptions panel shows daily sections only for the selected date range

#### Scenario: Export exceptions CSV
- **WHEN** admin clicks "Export CSV" in the exceptions panel
- **THEN** a CSV downloads with the selected range's date, unit, compartment, item, issue, actual value, and expected value

#### Scenario: Checkbox submitted missing
- **WHEN** a completed compartment checkoff includes a checkbox item saved as missing
- **THEN** the Fleet page exceptions panel lists the unit, compartment, item, and missing issue

#### Scenario: Quantity submitted below par
- **WHEN** a completed compartment checkoff includes a quantity item below its configured par level
- **THEN** the Fleet page exceptions panel lists the unit, compartment, item, submitted quantity, and expected par count

### Requirement: Fleet Panel includes Recent Comments section between print bar and Exceptions
The Fleet Panel SHALL include a compact Recent Comments section positioned after the daily checksheet print bar and before the Exceptions section, showing a preview of the three most recent comments.

#### Scenario: Fleet Panel layout includes Recent Comments
- **WHEN** the Fleet Panel renders
- **THEN** the Recent Comments section SHALL appear between the print bar and the Exceptions section
- **AND** it SHALL display up to the three most recent comments in compact mode

### Requirement: Fleet Panel displays storage capacity warning when thresholds are exceeded
The admin Fleet Panel SHALL display a storage capacity warning banner below the fleet matrix when database usage exceeds the configured thresholds.

#### Scenario: Fleet Panel shows warning at 90%
- **WHEN** database usage is at or above 90% of the storage limit
- **THEN** a warning banner SHALL appear below the Fleet Matrix on the Fleet Panel

#### Scenario: Fleet Panel shows critical warning at 95%
- **WHEN** database usage is at or above 95% of the storage limit
- **THEN** a visually distinct critical banner SHALL appear below the Fleet Matrix on the Fleet Panel

#### Scenario: Fleet Panel normal operation
- **WHEN** database usage is below 90%
- **THEN** no storage banner SHALL be displayed on the Fleet Panel

### Requirement: Fleet operations share a visual panel
The Fleet Panel SHALL display the unit card grid and daily checksheet print bar within a shared white rounded panel with a red "Fleet Matrix" label at the top, while the page title "Admin Dashboard" appears outside and above the panel.

#### Scenario: Fleet operations panel renders
- **WHEN** the Fleet Panel loads
- **THEN** the page title "Admin Dashboard" SHALL appear above the panel
- **AND** the unit cards and print bar SHALL appear inside a single shared container with white background
- **AND** the panel SHALL show "Fleet Matrix" as a compact red label at the top
- **AND** unit cards SHALL have visible borders for contrast against the white panel

### Requirement: Admin action buttons use standard icon set
Admin interface action buttons for edit, delete, save, cancel, QR codes, and filter SHALL use the standard icon components from `src/components/icons.tsx` with accessible labels and tooltips.

#### Scenario: Row-level actions use icons
- **WHEN** an admin page renders repeated row-level action buttons
- **THEN** edit buttons SHALL use `IconEdit`, delete buttons SHALL use `IconTrash`, and save buttons SHALL use `IconSave` with red background styling

### Requirement: Fleet Panel uses reorganized admin navigation
The admin navigation SHALL prioritize operational pages at the top level and move setup pages into a hamburger menu, without changing the Fleet Panel page behavior.

#### Scenario: Fleet Panel navigation structure
- **WHEN** an admin views the Fleet Panel
- **THEN** the Fleet, Records, and System Log links SHALL be visible at the top level
- **AND** the Units, Kits, Equipment, and Users links SHALL be accessible from a hamburger menu

### Requirement: Fleet Matrix retains natural unit order
The Fleet Matrix SHALL display visible units in a stable, natural ascending order by unit name after combining current-shift ledger data with live unit data. Partial daily-ledger coverage SHALL NOT move a unit ahead of another unit solely because it has a ledger row.

#### Scenario: Status change creates a partial ledger
- **WHEN** EC4 has a current-shift daily ledger after its service status changes and EC1-EC3 and EC5-EC7 are supplied from live unit data
- **THEN** the Fleet Matrix displays EC1, EC2, EC3, EC4, EC5, EC6, and EC7 in that order

#### Scenario: Natural numeric names are ordered numerically
- **WHEN** the Fleet Matrix contains units named EC2 and EC10
- **THEN** EC2 appears before EC10

### Requirement: Fleet Matrix refreshes after a service-status change
The system SHALL invalidate cached Fleet Matrix status after a unit service-status change completes successfully.

#### Scenario: Unit returns to service
- **WHEN** an administrator changes a unit from out of service to in service
- **THEN** the next Fleet Matrix render reflects the unit's current service status without waiting for the prior cache lifetime to expire

### Requirement: Fleet Matrix shows days since last complete checkoff
The Fleet Matrix SHALL display, on each unit card, the number of operational days since that unit's most recent day where at least 85 percent of its required checkoff actions were completed. An eligible crew confirmation counts toward both totals, and optional OOS work counts toward neither. OOS units SHALL also display the indicator.

#### Scenario: Unit was complete recently
- **WHEN** a unit's most recent qualifying day was 2 operational days ago
- **THEN** its card SHALL display `Last complete: 2 days ago`

#### Scenario: Unit is complete today
- **WHEN** a unit meets the 85 percent threshold on the current operational day
- **THEN** its card SHALL display `Last complete: Today`

#### Scenario: No qualifying day in surviving evidence
- **WHEN** a unit has no day meeting the 85 percent threshold within the surviving completion evidence
- **THEN** its card SHALL display a neutral `—` for the indicator

#### Scenario: Out-of-service unit still shows the indicator
- **WHEN** a unit is out of service
- **THEN** its card SHALL display the indicator based on its most recent qualifying day

#### Scenario: Below-threshold day does not qualify
- **WHEN** a unit's most recent checkoff day reached only 80 percent of required actions
- **THEN** that day SHALL NOT be used as the unit's last complete day
