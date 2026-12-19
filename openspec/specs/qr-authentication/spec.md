# QR Checkoff Access Specification

## Purpose

Define how QR links and the scanner open compartment checkoffs for units in service.

## Requirements

### Requirement: QR codes encode compartment checkoff URLs
Each physical QR code SHALL encode a complete absolute web URL in the format `https://app-host/checkoff/{unit-id}/{compartment-id}` that navigates directly to the checkoff form for that specific compartment.

#### Scenario: User scans QR for a valid compartment
- **WHEN** user scans a QR code on a unit
- **THEN** the app navigates to the checkoff form for that unit and compartment

#### Scenario: QR code encodes correct URL format
- **WHEN** a QR code is generated for compartment "Cab" on unit "EC1"
- **THEN** the encoded URL includes the deployed app origin and the path `/checkoff/ec1/cab`

### Requirement: No manual navigation links to checkoff forms in the UI
The crew UI SHALL NOT provide any clickable links, buttons, or navigation paths to compartment checkoff forms except through the QR scanner.

#### Scenario: Compartment grid buttons are non-clickable
- **WHEN** user views the compartment status grid
- **THEN** compartment status indicators are displayed as non-interactive elements

#### Scenario: Only scan button provides access to forms
- **WHEN** user wants to open a compartment form
- **THEN** the only UI element to do so is the global "Scan" button

### Requirement: QR scanner uses device camera
The QR scanner SHALL use the device camera to read QR codes and navigate to the encoded URL.

#### Scenario: Scan page controls are clear
- **WHEN** user opens the scan page
- **THEN** scanner instructions, camera controls, and navigation actions are visually distinct

#### Scenario: Scan page stays compact
- **WHEN** user opens the scan page on a mobile device
- **THEN** the camera scanner appears without an extra introductory header so scanning can start without scrolling

#### Scenario: Camera opens on scan button tap
- **WHEN** user taps the global "Scan" button
- **THEN** the device camera opens with a QR code scanning overlay

#### Scenario: Valid QR code navigates to form
- **WHEN** camera detects a valid compartment QR code
- **THEN** the app navigates to the corresponding checkoff form

#### Scenario: Invalid QR code shows error
- **WHEN** camera detects a QR code not matching the expected format
- **THEN** an error message is displayed and the user remains on the scan screen

### Requirement: Non-archived units can be checked regardless of service status
The system SHALL allow normal QR checkoff access for in-service and out-of-service units that are not archived. Existing access and target-validation rules SHALL continue to apply.

#### Scenario: Scanning QR for out-of-service unit
- **WHEN** a crew member scans a valid compartment or kit QR code for a non-archived unit marked Out of Service
- **THEN** the standard checkoff form opens and accepts the normal save and submit actions
- **AND** the checkoff flow shows no new OOS-specific banner, prompt, or confirmation step

#### Scenario: Scanning QR for an archived unit or invalid target
- **WHEN** a QR code refers to an archived unit or a target that does not belong to the unit
- **THEN** it does not open an editable checkoff
