# Spec Delta

## ADDED Requirements

### Requirement: Admin header exposes Sign Out
The system SHALL display a clearly labeled Sign Out button in the shared admin header on every admin page, without requiring users to open a navigation menu. The control SHALL be usable by keyboard and at mobile and desktop viewport sizes.

#### Scenario: Admin finds sign out on any admin page
- **WHEN** a signed-in admin opens an admin page on desktop or mobile
- **THEN** the shared header displays a Sign Out button without opening a menu
- **AND** the button can be focused and activated using the keyboard

### Requirement: Sign out is limited to the current browser
The system SHALL end the current browser's admin session when Sign Out is activated and redirect to `/login`. Any accompanying authenticated-user session termination SHALL be limited to the current session. Sessions in other browsers or devices SHALL remain valid.

#### Scenario: Admin signs out of the current browser
- **WHEN** a signed-in admin activates Sign Out
- **THEN** the current browser's admin session cookie is deleted
- **AND** the browser is redirected to `/login`
- **AND** a subsequent protected admin request requires sign-in

#### Scenario: Other devices remain signed in
- **WHEN** an admin signs out while the same account has a valid session in another browser or device
- **THEN** the other browser or device remains signed in
- **AND** any accompanying authenticated-user session cleanup does not revoke other sessions

#### Scenario: Admin has no accompanying authenticated-user session
- **WHEN** an admin with only the dedicated admin session activates Sign Out
- **THEN** the admin cookie is deleted and the browser is redirected to `/login`
- **AND** the absence of an additional authenticated-user session does not prevent admin sign-out

#### Scenario: Public crew access remains available after sign out
- **WHEN** a signed-out admin opens the public `/units` page or a public crew checkoff route
- **THEN** the page remains accessible without admin sign-in
