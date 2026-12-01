# Design

## Context

See proposal.md for motivation and scope. `CheckoffForm.renderItem` currently applies `JSON.stringify` to previous objects. Both crew routes pass their historical `item_data` into this shared component as `Record<string, unknown>`. Display formatting must therefore validate runtime shapes instead of trusting TypeScript casts.

Existing report and restocking formatters use similar status/value formatting but accept object fields without validating nested values. The current test setup is Vitest with a Node environment; component tests already use `react-dom/server` static markup.

The main `compartment-checkoff` spec contains a literal combined par/previous example under the login requirement. The delta explicitly updates that scenario, preserving its public access scenarios. It also preserves conditional par behavior; the existing at-par scenario's "helper text" is interpreted as exception helper text, not removal of the historical reference already required elsewhere.

Include this design because legacy-data and partial-condition handling need explicit decisions before coding.

## Goals / Non-Goals

**Goals:** Separate display normalization from editable form state; use one deterministic client-safe formatter for both target types; test malformed inputs and mobile layout independently.

**Non-Goals:** Consolidating application-wide formatters, changing history provenance, adding dependencies, or changing validation of submitted inputs.

## Decisions

### 1. Isolate a pure formatter

Introduce a client-safe module such as `src/lib/checkoff-previous-value.ts`, taking the item input type and an unknown previous value and returning display text without the `Previous:` prefix. Use it only in the shared card reference line. Pass the original unknown value, not a pre-substituted dash.

Alternative: reuse report/restocking formatters. Rejected because their labels, fallbacks, and object validation do not meet this contract, and changing them would affect unrelated surfaces. Inline branching is smaller initially but less independently testable.

### 2. Normalize conservatively without mutation

- Missing/null/blank values return `Not recorded`.
- Quantities accept finite numbers and trimmed finite numeric strings; reject booleans, arrays, objects, and non-finite values. Preserve zero.
- Checkboxes accept booleans and trimmed case-insensitive `true`/`false` strings only. Display `Done`/`Not done`; do not use general truthiness or infer numeric legacy encodings.
- Conditions accept recognized `OK`, `Low`, and `Missing` statuses in objects or legacy scalar strings; normalize case and whitespace.
- Optional condition values accept trimmed nonempty strings or finite numbers, including zero. Join usable status and value with ` — `. If only value is usable, display `Unknown — <value>`; if only status is usable, display status alone.
- Unknown condition statuses are not echoed as arbitrary labels. Unknown shapes, arrays, nested fields, JSON-serialized scalar objects, and unsupported scalar types fall back neutrally unless a usable optional condition value can be retained.
- Do not parse JSON strings, stringify arbitrary objects, or render HTML. No storage representation is rewritten.

`Done`/`Not done` is a proposed wording default, not a previously confirmed user preference. It follows the current `Done` control and can be reviewed before apply.

### 3. Limit layout changes to the reference line

Keep the reference beneath the item name with its existing secondary text styling. Add wrapping capable of breaking long unbroken tokens, retaining the existing `min-w-0` container. Do not truncate, clamp, or add horizontal scrolling. Keep current input controls, par labels, and feedback classification unchanged.

### 4. Use layered verification without a new test stack

Add table-driven pure tests for all normalization branches, especially false/zero and partial malformed conditions. Add static-render form tests for compartment and kit target types, mocking imported actions and any server-only boundaries. Assert the actual reference lines and unchanged input values, and test formatter non-mutation with frozen fixtures.

Static markup cannot prove wrapping or interaction behavior. Verify both target types in a browser at 320, 375, and 390px using development data or an isolated fixture that does not contact production; include long words and ordinary values. Capture the previous-condition line before/after and check for overflow. Verify current controls and save/submit payloads with action mocks or the development backend, not real production writes.

## Risks / Trade-offs

- Unrecognized legacy values become neutral rather than guessed → document accepted encodings and cover unsupported values in tests.
- Rendering the live form triggers autosave after mount → use isolated mocked actions for fixture verification or an explicitly configured development backend.
- "Previous" queries may select a current-date record → leave queries untouched and track provenance separately if needed.
- Long text can overflow despite correct strings → browser layout verification is required in addition to tests.
- Missing development environment values block integrated build/browser checks → report blockers explicitly; do not call those checks passed.
- Legacy main-spec validation already fails → validate this change independently and do not rewrite unrelated main specs.
- Change validation confirms archive is blocked by the existing `compartment-checkoff` main spec's delta header and missing main Requirements structure → repair that target spec in a separately approved prerequisite before sync/archive; preserve its requirements and scenarios.

## Migration Plan

No schema, data migration, authorization, or service configuration changes. Ship formatter, reference-line integration, and tests as one application change after checks. Roll back only those application changes if necessary; historical data and payloads remain unchanged. No production deployment is authorized by this plan.
