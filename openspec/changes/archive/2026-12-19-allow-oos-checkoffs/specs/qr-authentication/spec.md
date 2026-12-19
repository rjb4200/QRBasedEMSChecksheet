## REMOVED Requirements

### Requirement: Unit must be in-service to access checkoff
**Reason**: OOS status no longer blocks checkoff access.
**Migration**: Apply the replacement access rule below to both existing compartment and kit QR codes.

## ADDED Requirements

### Requirement: Non-archived units can be checked regardless of service status
The system SHALL allow normal QR checkoff access for in-service and out-of-service units that are not archived. Existing access and target-validation rules SHALL continue to apply.

#### Scenario: Scanning QR for out-of-service unit
- **WHEN** a crew member scans a valid compartment or kit QR code for a non-archived unit marked Out of Service
- **THEN** the standard checkoff form opens and accepts the normal save and submit actions
- **AND** the checkoff flow shows no new OOS-specific banner, prompt, or confirmation step

#### Scenario: Scanning QR for an archived unit or invalid target
- **WHEN** a QR code refers to an archived unit or a target that does not belong to the unit
- **THEN** it does not open an editable checkoff
