# Proposal

## Why

Admins have long-lived sessions but no visible way to end them. A discoverable sign-out control is needed so an admin can leave a shared browser safely without signing out other devices.

## What Changes

- Add a clearly labeled Sign Out button to the shared admin header, available on desktop and mobile without opening the navigation menu.
- Connect it to the existing server-side sign-out action, delete the current browser's admin cookie, and return to `/login`.
- Explicitly restrict any accompanying Supabase sign-out to the current session instead of its global default.
- In scope: admin navigation, browser-local logout behavior, regression coverage, and a short admin-guide update.
- Out of scope: sign-out on all devices, session-duration changes, authentication redesign, public crew login requirements, and unrelated legacy spec cleanup.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `admin-auth`: Require a discoverable admin sign-out control, current-browser-only session termination, and redirection to login.

## Impact

- UI: `src/components/admin-nav.tsx`, rendered by the shared admin layout.
- Authentication: `src/lib/auth/actions.ts`; preserve existing admin-cookie authorization and use explicit local Supabase scope.
- Verification: colocated Vitest regression tests and desktop/mobile browser checks in a development environment.
- Documentation: `ADMINGUIDE.md`.
- No database migrations, new dependencies, public API routes, or changes to other devices' sessions.
