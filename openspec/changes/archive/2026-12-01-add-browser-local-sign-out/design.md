# Design

## Context

See `proposal.md` for motivation. `src/components/admin-nav.tsx` is a client component rendered by the protected shared admin layout and currently contains navigation links and a menu, but no logout control. `src/lib/auth/actions.ts` already exports a server action that deletes `ec_admin_session`, calls Supabase sign-out, and redirects to `/login`.

Admin authorization uses a signed HTTP-only cookie with a 180-day lifetime. Supabase sessions are separate. The existing unscoped Supabase sign-out defaults to global scope, contrary to the confirmed current-browser-only requirement. Supabase documentation specifies `scope: "local"` for terminating only the current session.

The existing `admin-auth` spec already requires explicit sign-out; this delta adds discoverability and scope. The legacy `user-authentication` spec contains unrelated historical user-management/navigation statements that conflict with current code and newer specs; this change does not reconcile those.

## Goals / Non-Goals

**Goals:**
- Reuse the existing server-action boundary and cookie-backed admin authorization.
- Make the scope explicit and testable so introducing a visible button cannot unexpectedly sign out other devices.
- Keep UI changes contained to the shared admin navigation.

**Non-Goals:**
- No global revocation, session registry, credential changes, database changes, or dependency additions.
- No requirement for instant synchronization of already-rendered pages across open tabs; subsequent protected requests must require authentication.
- No invalidation of copied or stolen stateless cookie values; deletion removes this browser's cookie, not every copy.

## Decisions

### Use a visible form-backed button in the shared header

Add a small form bound to the existing server action beside navigation controls, outside the dropdown. Use the label `Sign Out`, the existing navigation styling conventions, and the existing `SubmitButton` for pending-state duplicate-submit protection. Maintain wrapping at narrow widths and retain the header's print-hidden behavior.

Placement is a proposed default, not a separately confirmed user preference. A menu-only action saves space but makes a security-relevant action harder to discover; a new account menu or settings screen is unnecessary scope.

### Keep logout server-side and explicitly local

Delete the admin cookie on the server, call Supabase sign-out with `{ scope: "local" }`, and redirect to `/login`. Preserve deletion before optional Supabase cleanup. A missing Supabase session must not block admin-only logout. Handle returned cleanup errors or thrown cleanup failures so admin-cookie removal still leads to the login page; keep the redirect outside cleanup exception handling, and never fall back to global scope.

Do not add a GET logout endpoint or attempt to delete the HTTP-only cookie through client JavaScript. No changes to authorization guards, signing keys, session lifetime, or other browser cookies are needed.

### Test the boundary and verify behavior in separate browser contexts

Add colocated Vitest tests for the action using mocks for cookies, redirects, and the Supabase client, following the project's Node-based test environment. Assert the exact local scope, cookie deletion, redirect, absent session, and cleanup failure handling. Verify header action wiring through a focused regression test using existing project conventions.

Use development-only browser verification for layout, keyboard activation, actual cookie removal, protected-route denial after logout, public access, and a second independent browser context remaining authenticated. Unit assertions about local scope complement rather than replace the two-context check. Update `ADMINGUIDE.md` with location, redirect, and browser-only scope.

## Risks / Trade-offs

- [Supabase's default global scope could revoke unrelated sessions] --> Explicit local scope plus an exact-argument regression assertion.
- [Cleanup failure could interrupt an otherwise successful admin logout] --> Delete the admin cookie first and isolate optional cleanup failure from the final redirect; do not claim remote token revocation succeeded on error.
- [An already-open tab can still display previously rendered content] --> Confirm fresh protected requests are denied; do not promise to erase history or synchronize every tab.
- [An additional header control could crowd mobile navigation] --> Preserve wrapping and verify narrow mobile and desktop layouts.
- [Stateless admin-cookie deletion is not server-side revocation] --> Keep the stated guarantee browser-local and avoid changing signing keys, which would affect all devices.

## Migration Plan

No database migrations, configuration changes, or new dependencies are required. Deploy the navigation, scoped action, tests, and guide update together after verification. Rollback by reverting this change's application edits; already-deleted browser cookies remain deleted, and users can sign in again normally. Do not rotate session secrets or revoke other sessions during deployment or rollback.
