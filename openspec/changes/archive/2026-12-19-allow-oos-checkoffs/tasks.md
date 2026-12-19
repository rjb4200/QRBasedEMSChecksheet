## 1. Daily ledger and service changes

- [x] 1.1 Add a forward Supabase migration for OOS transition audit and action eligibility. Update manifest and summary maintenance to preserve earned credit and keep manual excusals distinct. Verify with pgTAP for an all-day OOS unit, a mid-day transition, same-day return from both starting statuses, repeated transitions, manual excusals, and finalized history.
- [x] 1.2 Serialize and classify compartment, kit, and crew completion writes with the status transition. Verify that an OOS completion or edit earns no credit and does not overwrite earlier eligible evidence, stale autosaves do not affect completion, and concurrent saves and transitions produce a consistent result.
- [x] 1.3 Connect the existing admin status toggle to the authorized transaction. Verify the unit, daily snapshot, audit entry, and summary commit together, unauthorized calls are rejected, and Fleet cache invalidation follows success.

## 2. Crew checkoff flow

- [x] 2.1 Remove the status-only block on both QR checkoff routes and verify that an OOS compartment and kit can be opened and submitted using the same controls and feedback as in-service checks. Cover archived units, invalid target ownership, and existing monthly-check behavior in route regressions.

## 3. Reporting and review

- [x] 3.1 Use eligible actions for Fleet current progress and Last complete, Records per-unit status and totals, and shared daily report/alert progress. Verify same-day return with a mix of eligible, optional, and unfinished checks, including a unit with zero eligible actions. Confirm OOS units remain excluded from missed-check alerts and optional submitted details remain reviewable.
- [x] 3.2 Filter Provider Analytics using submission eligibility and preserve historical in-service attribution and values. Test provider counts, duration, discrepancy rate, and tracked item totals after both service transitions and an OOS edit of an earlier in-service check.

## 4. Integration verification

- [x] 4.1 Apply the migration to local or development Supabase and verify a full shift sequence across both QR routes, crew confirmation, Records, the daily trend, and the 30-day shift average.
- [x] 4.2 Run `npm run lint`, `npm run typecheck`, `npm test`, and the local Supabase database tests. Run `npm run build` when the required environment values are available.

Task 4.1 was closed at the owner's request. The full-shift run in non-production Supabase was waived. Isolated PostgreSQL tests and application tests passed; both production migrations were applied and the production crew page passed a read-only smoke check.
