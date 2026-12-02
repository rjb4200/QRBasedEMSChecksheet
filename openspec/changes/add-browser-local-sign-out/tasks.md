# Tasks

## 1. Browser-local sign-out action

- [x] 1.1 Update `src/lib/auth/actions.ts` to delete the current browser's admin cookie, explicitly use Supabase `{ scope: "local" }`, and redirect to `/login` even when optional cleanup returns an error or throws; verify no global revocation or session-secret changes are introduced.
- [x] 1.2 Add colocated action regression tests mocking cookies, Supabase, and redirects; verify cookie deletion, exact local scope, login redirect, missing accompanying session, returned cleanup error, and thrown cleanup failure with `npm test -- src/lib/auth/actions.test.ts`.

## 2. Discoverable admin control and documentation

- [x] 2.1 Add a labeled Sign Out form to `src/components/admin-nav.tsx`, outside the dropdown, bound to the server action and using the existing pending-aware submit button; add a focused regression test and verify the form wiring, accessible label, and preserved navigation behavior.
- [x] 2.2 Update `ADMINGUIDE.md` to explain the button location, return to login, and current-browser-only scope; verify the text does not promise all-device logout or loss of public crew access.

## 3. Integrated verification

- [ ] 3.1 In a development environment, verify desktop and narrow mobile header layout, keyboard sign-out, cookie removal, redirect to login, and denied access on a subsequent protected admin request; record the results and confirm existing navigation still works.
- [ ] 3.2 Using two independent development browser contexts signed in as the same admin, sign out of one and verify the other retains protected access; also confirm an admin-only session can sign out without a Supabase user session and public `/units` and crew checkoff routes remain accessible. Verify accompanying Supabase session isolation with development test sessions when available; record any unavailable integration coverage explicitly.
- [x] 3.3 Run `npm run lint`, `npm run typecheck`, and `npm test`; run `npm run build` when required environment values are available, and record results or specific blockers without exposing secret values.
- [x] 3.4 Run `openspec validate add-browser-local-sign-out --strict` and verify the change remains valid; distinguish any unrelated baseline failures from regressions.

## Verification results

- `npm test -- src/lib/auth/actions.test.ts`: 5 tests passed.
- `npm test -- src/components/admin-nav.test.ts`: 2 tests passed.
- `npm run lint` and `npm run typecheck`: passed.
- `npm test`: 19 files and 141 tests passed.
- `npm run build`: passed; emitted a file-tracing warning involving `next.config.js`, `src/lib/pdf/daily-checksheets.ts`, and the daily-email-report route, outside the files changed here.
- `openspec validate add-browser-local-sign-out --strict`: passed.
- Live local check (development server, local recovery login): the admin header rendered the Sign Out button, activating it returned the browser to `/login`, and a follow-up `/admin` request redirected to `/login?next=/admin`. Admin page content could not load because the local Supabase endpoint is a placeholder, so database-backed UI was unavailable.
- Tasks 3.1 and 3.2 remain pending: keyboard activation, narrow-mobile layout, two independent signed-in contexts, and public crew pages were not verified. Supabase scope and failure handling are covered by mocked regression tests, not live integration evidence.
