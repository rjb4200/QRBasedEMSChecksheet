# Tasks

## 1. Previous-value formatter

- [x] 1.1 Add an isolated client-safe formatter for condition, quantity, and checkbox history using the normalization decisions in design.md; verify table-driven unit tests for ordinary values, numeric zero, false, whitespace, accepted legacy scalars, non-finite numbers, arrays, unknown objects, and partial/nested condition fields.
- [x] 1.2 Document accepted legacy encodings and fallback behavior next to the formatter; verify frozen-fixture tests demonstrate no mutation and no raw object serialization in returned display text.

## 2. Shared equipment-card integration

- [x] 2.1 Replace card-level `Prev:` serialization with `Previous:` plus the formatter in `CheckoffForm`, leaving current state and actions unchanged; add static-render regression tests for compartment and kit target types covering all input types, missing data, unchanged current inputs, and absence of raw object syntax in reference lines.
- [x] 2.2 Add long-token wrapping to the reference line without changing control layout or feedback; verify long prior text remains in rendered markup without truncation and document the new readable historical labels in the relevant crew-checkoff section of USERGUIDE.md.

## 3. Integrated verification

- [x] 3.1 Verify both compartment and shared-kit equipment cards at 320, 375, and 390px using a development backend or isolated mocked-action fixture; capture before/after condition-line screenshots and record that ordinary text and long unbroken values wrap without clipping or horizontal overflow.
- [x] 3.2 Verify quantity, checkbox, and condition controls still work and autosave/submit receive the same item values using action mocks or the development backend; record results without invoking production writes or notification services.
- [x] 3.3 Run `npm run lint`, `npm run typecheck`, and `npm test`; run `npm run build` when valid development environment values are available, recording any environment blocker separately from pass/fail results.
- [x] 3.4 Run `openspec validate readable-previous-checkoff-values --strict --no-interactive` and review the final diff to verify only the intended formatter, shared-card presentation, tests, crew documentation, and change artifacts were affected.

## Workflow follow-up

- Review wording and verification evidence for GitHub issue #141 before merging.
- Before syncing or archiving, obtain separate approval to repair the existing `openspec/specs/compartment-checkoff/spec.md` structure: validation reports its delta header and out-of-section requirements prevent archive. This prerequisite is not permission to edit the main spec during this change's implementation.
- Archive the change after implementation and review; do not normalize unrelated legacy main specs as part of this fix.
