## Why

Crews need to check equipment on an out-of-service (OOS) unit using the normal QR workflow. The admin's service-status decision should control what counts toward readiness without blocking or changing the crew's checkoff experience.

## What Changes

- Open the normal compartment and kit forms from existing QR codes for OOS units, with no new crew-facing prompts, banners, or steps.
- Automatically exclude unfinished required work when an admin marks a unit OOS. Preserve credit already earned in service and retain checks completed while OOS as optional records with no statistical credit.
- On a same-shift return to service, require only work that is still unfinished. Work completed while OOS stays excluded and does not need to be repeated.
- Apply eligibility consistently to readiness statistics and Provider Analytics while retaining saved checkoff details for review.
- Out of scope: QR regeneration, crew navigation redesign, monthly-check policy changes, report schedules, and rewriting finalized or reconstructed history.

## Capabilities

### New Capabilities

None.

### Modified Capabilities

- `qr-authentication`: Allow standard QR checkoffs for non-archived OOS units.
- `oos-expectation-indicator`: Clarify that an OOS badge indicates no checkoff is expected while OOS, even though a crew can submit one.
- `daily-checkoff-completion-ledger`: Track automatic OOS exclusion and same-shift reinstatement without losing existing credit or overriding manual excusals.
- `daily-check-work-completion-trend`: Reflect eligibility changes within the operational day.
- `daily-readiness-ledger-records`: Keep optional submissions reviewable without giving them completion credit.
- `fleet-dashboard`: Use eligible actions for current progress and qualifying completion history.
- `provider-analytics`: Exclude OOS submissions from provider metrics.

## Impact

Crew compartment and kit routes, the admin service-status action, Supabase checkoff writes and daily ledger, Fleet and Records readiness views, Provider Analytics, and the shared progress reader used by email reports and missed-check alerts.
