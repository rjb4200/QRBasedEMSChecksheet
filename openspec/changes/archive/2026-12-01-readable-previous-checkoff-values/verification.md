# Verification

## Browser layout (2026-12-01)

Used the actual shared `CheckoffForm` in `tests/fixtures/checkoff-form-server.mjs`,
with application CSS and mocked save/submit/cache/prefetch boundaries. No
Supabase credentials or production requests are involved.

Both `compartment` and `kit` target types passed at 320, 375, and 390px:

- Ordinary historical references remain beneath equipment names.
- Long unbroken condition values use `overflow-wrap: anywhere`.
- Each reference has `scrollWidth <= clientWidth` and remains inside the viewport.
- Document width does not exceed viewport width.
- The 320px before/after condition-card screenshots were visually inspected.

Before screenshots reconstruct only the original reference expression and
reference-line styling in memory; they are not production screenshots.

Screenshots are local test artifacts under
`C:\Users\rjb42\AppData\Local\Temp\opencode\`:

- `qr141-before-{compartment|kit}-{320|375|390}.png`
- `qr141-after-{compartment|kit}-{320|375|390}.png`

Reproduce the after fixture with:

```powershell
node tests/fixtures/checkoff-form-server.mjs
```

## Browser interaction and payloads

Exercised both target types against the reconstructed before and actual after
versions: increment, decrement, increment quantity; uncheck checkbox; select
`Low`; enter optional reading `99`; wait for autosave; submit.

Both versions and target types delivered identical item data to mocked save and
submit actions: quantity `5`, checkbox `false`, condition
`{ status: "Low", value: "99" }`, and unchanged defaults for other items.
Unit/target IDs and target type remained correct. No production writes or
notification calls occurred.

## Automated checks

- `npm run lint`: passed.
- `npm run typecheck`: passed.
- `npm test`: passed, 134 tests across 17 files (51 new tests).
- Production build: not rerun because `.env.local` still contains development
  Supabase placeholders. The setup baseline build failed prerendering `/units`
  without Supabase configuration. No successful production build is claimed.
- `openspec validate readable-previous-checkoff-values --strict --no-interactive`:
  passed. The CLI separately reports the already documented main-spec structure
  blocker for sync/archive.
- Diff reviewed: application changes are limited to the formatter, shared
  reference line, focused unit/rendering tests, isolated browser fixture, and
  crew guide. Earlier README/OpenSpec setup changes remain untouched.
- `git diff --check`: passed.

Open `http://127.0.0.1:4173/?target=compartment` or `?target=kit`.
To reconstruct the before version on a separate port:

```powershell
$env:CHECKOFF_BASELINE = "1"
$env:CHECKOFF_FIXTURE_PORT = "4174"
node tests/fixtures/checkoff-form-server.mjs
```
