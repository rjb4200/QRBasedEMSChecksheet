import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/shifts", () => ({
  getCurrentShift: () => ({ shiftDate: "2026-07-18", shiftPeriod: "daily" }),
}));

const { progressRows, lastCompleteRows } = vi.hoisted(() => ({ progressRows: vi.fn(), lastCompleteRows: vi.fn() }));

vi.mock("@/lib/supabase/server-admin", () => {
  const query = {
    select: () => query,
    eq: () => query,
    in: () => query,
    order: () => query,
    range: () => Promise.resolve({ data: progressRows() ?? [] }),
    then: (resolve: (value: { data: unknown[] }) => void) => resolve({ data: lastCompleteRows() ?? [] }),
  };
  return {
    createAdminClient: () => ({ from: () => query }),
  };
});

import { getFleetStatus, invalidateFleetStatusCache } from "@/lib/fleet";

type Rows = Record<string, unknown[]>;

function response(data: unknown[]) {
  return Promise.resolve({ data });
}

function createSupabase(rows: Rows) {
  return {
    from(table: string) {
      const data = rows[table] ?? [];

      if (table === "units") {
        return { select: () => ({ is: () => ({ order: () => response(data) }) }) };
      }

      if (table === "daily_unit_ledgers") {
        return { select: () => ({ eq: () => ({ eq: () => ({ order: () => response(data) }) }) }) };
      }

      if (["compartment_checks", "daily_unit_crews", "daily_unit_comments"].includes(table)) {
        return { select: () => ({ eq: () => ({ eq: () => response(data) }) }) };
      }

      return { select: () => response(data) };
    },
  };
}

function unit(name: string) {
  return {
    id: name.toLowerCase(),
    name,
    unit_kind: "EC",
    status: "in_service",
    oos_at: null,
    oos_by_name: null,
    unit_compartments: [],
    unit_kits: [],
  };
}

afterEach(() => {
  progressRows.mockReset();
  lastCompleteRows.mockReset();
  invalidateFleetStatusCache();
});

describe("getFleetStatus", () => {
  it("keeps EC1 through EC7 ordered when only EC4 has a current-shift ledger", async () => {
    const units = Array.from({ length: 7 }, (_, index) => unit(`EC${index + 1}`));
    const ec4 = units[3];
    const supabase = createSupabase({
      units,
      daily_unit_ledgers: [{
        unit_id: ec4.id,
        unit_name: ec4.name,
        unit_status: "in_service",
        total_compartments: 0,
        archived: false,
        status_note: null,
      }],
    });

    const fleet = await getFleetStatus(supabase);

    expect(fleet.map((currentUnit) => currentUnit.name)).toEqual(["EC1", "EC2", "EC3", "EC4", "EC5", "EC6", "EC7"]);
    expect(fleet.find((currentUnit) => currentUnit.name === "EC4")?.status).toBe("in_service");
  });

  it("orders numbered unit names naturally", async () => {
    const fleet = await getFleetStatus(createSupabase({
      units: [unit("EC10"), unit("EC2")],
    }));

    expect(fleet.map((currentUnit) => currentUnit.name)).toEqual(["EC2", "EC10"]);
  });

  it("uses eligible progress and keeps last-complete history for OOS and returned units", async () => {
    const date = "2026-07-18";
    const progress = { shift_date: date, shift_period: "daily", in_progress_actions: 0, crew_completed: false, completed_at: null };
    progressRows.mockReturnValue([
      { ...progress, unit_id: "ec1", required_actions: 2, completed_actions: 1, has_activity: true, crew_required: true },
      { ...progress, unit_id: "ec2", required_actions: 0, completed_actions: 0, has_activity: false, crew_required: false },
    ]);
    lastCompleteRows.mockReturnValue([{ unit_id: "ec1", shift_date: "2026-07-16" }]);
    const fleet = await getFleetStatus(createSupabase({
      units: [unit("EC1"), unit("EC2"), { ...unit("EC3"), status: "out_of_service" }],
      compartment_checks: [{ unit_id: "ec2", status: "completed", compartment_id: "optional" }],
    }));

    expect(fleet[0]).toMatchObject({ total: 2, completed: 1, percentage: 50, lastCompleteDays: 2 });
    expect(fleet[1]).toMatchObject({ total: 0, completed: 0, crewComplete: true, lastCompleteDays: null });
    expect(fleet[2]).toMatchObject({ total: 0, completed: 0, lastCompleteDays: null });
  });
});
