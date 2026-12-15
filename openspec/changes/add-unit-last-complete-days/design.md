# Design

## Context

`getFleetStatus` (`src/lib/fleet.ts`) builds per-unit cards for the supervisor and admin dashboards from current-shift data, and `FleetMatrix` (`src/components/fleet-matrix.tsx`) renders them. A unit's historical completion is derived — not stored — from `daily_checkoff_targets` (per-unit required set), `compartment_checks` (completed evidence), and `daily_unit_crews` (crew lock). The `refresh_daily_checkoff_summary` SQL function already computes per-unit required/completed counts but collapses them into fleet aggregates. Raw check and crew evidence is removed by the manual record-rotation flow, so historical evidence is bounded by what survives rotation. See proposal.md for motivation.

## Goals / Non-Goals

**Goals:**
- Derive each unit's most recent ≥85%-complete day from existing ledger evidence.
- Surface it as a neutral count on the Fleet Matrix without new persistence.
- Keep the read path consistent with the existing fleet query and its 60-second cache.

**Non-Goals:**
- No new table, migration, backfill, or rotation changes.
- No color-coded or threshold warnings.
- No pre-cutover reconstruction of per-unit completeness.

## Decisions

### Compute on read, no new persistence

Derive last-complete days from `daily_checkoff_targets` + `compartment_checks` + `daily_unit_crews` at read time, rather than adding a per-unit completion table.

Rationale: the signal is a supervisor aid, not an auditable record; bounded accuracy is acceptable; avoids a migration and backfill.

Alternative considered: persist `daily_unit_completion` maintained by the existing summary triggers. Rejected as heavier than the need, and the authoritative audit trail for fleet totals already lives in `daily_checkoff_summaries`.

### Single batched query, aggregated in TypeScript

Add a read helper (e.g. `getUnitLastCompleteDays(supabase)`) that fetches the three evidence tables once for the visible units and aggregates per-unit in code, returning `{ unit_id, days }`. Merge the result into `getFleetStatus` so each card receives a `lastCompleteDays` field.

Rationale: the codebase already aggregates fleet status in TypeScript (`getFleetStatus`); a single batched query avoids N+1 and avoids adding a new SECURITY DEFINER function, which the recent hardening deliberately restricted.

Alternative considered: a Postgres RPC that computes the metric in SQL. Rejected because it would need a new SECURITY DEFINER function callable from the supervisor's client, re-triggering the security advisor, and because the project already prefers JS aggregation here.

### Threshold and crew semantics

A day qualifies when `completed / required >= 0.85`, where `required` is the count of that day's `required` targets (compartments + kits + one crew action) and `completed` is the count of completed check targets plus a locked crew entry with nonblank provider names. Days with zero required actions do not qualify.

Rationale: matches the fleet summary's own unit-completeness definition, extended with an explicit "mostly complete" floor.

### Label and fallback

Render `Last complete: Today` for 0 days, `Last complete: N days ago` for N ≥ 1, and a neutral `—` when no qualifying day exists in surviving evidence. No color coding.

Rationale: neutral, per the requested presentation; `—` avoids implying "never" when evidence may simply have been rotated away.

### Authorization

The helper reads the same tables the fleet status already reads, and `daily_checkoff_targets` already has a supervisor read policy. Implementation must verify the supervisor-scoped client can read `daily_checkoff_targets`; if not, fall back to the admin client (which both dashboards already use for the admin path) or a read-only SECURITY DEFINER function.

## Risks / Trade-offs

- [Historical scan slows the dashboard] → One batched query bounded by surviving evidence, folded into the existing 60-second fleet cache.
- [85% is coarse on small units (2–3 actions) and behaves like 100%] → Accepted as a deliberate "mostly complete" floor; documented in the spec.
- [Record rotation removes evidence, so the metric under-reports age] → `—` fallback covers missing evidence; accepted trade-off.
- [Supervisor client cannot read `daily_checkoff_targets`] → Verify during implementation; fall back to admin client or a read-only SECURITY DEFINER function.

## Migration Plan

No database migration. Rollback is a code revert; nothing is mutated.
