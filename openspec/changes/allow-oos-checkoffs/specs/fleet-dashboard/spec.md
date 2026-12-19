## MODIFIED Requirements

### Requirement: Each unit shows compartment completion percentage
Each unit in the fleet matrix SHALL display current-shift completion progress using eligible required actions, including compartment, kit, and crew confirmation. The matrix SHALL NOT award progress for optional OOS completions.

#### Scenario: Unit shows completion percentage
- **WHEN** an admin views the fleet matrix and a unit has eligible required actions
- **THEN** its displayed completed and required counts and percentage SHALL reflect only eligible actions and completions

#### Scenario: No actions are required
- **WHEN** a unit has no eligible required actions for the current shift
- **THEN** the matrix SHALL show that completion progress is not applicable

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
