import { afterEach, describe, expect, it, vi } from "vitest";

vi.mock("@/lib/shifts", () => ({
  getCurrentShift: () => ({ shiftDate: "2026-07-18", shiftPeriod: "daily" }),
}));

vi.mock("@/lib/supabase/server-admin", () => {
  const query = {
    select: () => query,
    eq: () => query,
    in: () => query,
    then: (resolve: (value: { data: never[] }) => void) => resolve({ data: [] }),
  };
  return {
    createAdminClient: () => ({ from: () => query }),
  };
});

import { computeLastCompleteDays, getFleetStatus, invalidateFleetStatusCache } from "@/lib/fleet";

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
});

describe("computeLastCompleteDays", () => {
  const target = (unit_id: string, day: string, type: string, id: string) => ({ shift_date: day, unit_id, target_type: type, target_id: id });
  const completed = (unit_id: string, day: string, type: string, id: string) => ({ shift_date: day, unit_id, target_type: type, target_id: id });
  const crew = (unit_id: string, day: string) => ({ shift_date: day, unit_id });

  it("counts a fully complete day and returns days since", () => {
    const map = computeLastCompleteDays({
      targets: [
        target("u1", "2026-07-16", "compartment", "c1"),
        target("u1", "2026-07-16", "compartment", "c2"),
        target("u1", "2026-07-16", "crew", "u1"),
      ],
      completedChecks: [
        completed("u1", "2026-07-16", "compartment", "c1"),
        completed("u1", "2026-07-16", "compartment", "c2"),
      ],
      lockedCrews: [crew("u1", "2026-07-16")],
      currentShiftDate: "2026-07-18",
    });

    expect(map.get("u1")).toBe(2);
  });

  it("requires the crew action to reach the 85% threshold", () => {
    const map = computeLastCompleteDays({
      targets: [
        target("u1", "2026-07-16", "compartment", "c1"),
        target("u1", "2026-07-16", "compartment", "c2"),
        target("u1", "2026-07-16", "crew", "u1"),
      ],
      completedChecks: [
        completed("u1", "2026-07-16", "compartment", "c1"),
        completed("u1", "2026-07-16", "compartment", "c2"),
      ],
      lockedCrews: [],
      currentShiftDate: "2026-07-18",
    });

    expect(map.get("u1")).toBeNull();
  });

  it("uses the most recent qualifying day and skips below-threshold days", () => {
    const map = computeLastCompleteDays({
      targets: [
        target("u2", "2026-07-17", "compartment", "c1"),
        target("u2", "2026-07-17", "crew", "u2"),
        target("u2", "2026-07-15", "compartment", "c1"),
        target("u2", "2026-07-15", "crew", "u2"),
      ],
      completedChecks: [
        completed("u2", "2026-07-17", "compartment", "c1"),
        completed("u2", "2026-07-15", "compartment", "c1"),
      ],
      lockedCrews: [crew("u2", "2026-07-15")],
      currentShiftDate: "2026-07-18",
    });

    expect(map.get("u2")).toBe(3);
  });

  it("returns null when a unit has no qualifying day", () => {
    const map = computeLastCompleteDays({
      targets: [
        target("u3", "2026-07-17", "compartment", "c1"),
        target("u3", "2026-07-17", "crew", "u3"),
      ],
      completedChecks: [],
      lockedCrews: [],
      currentShiftDate: "2026-07-18",
    });

    expect(map.get("u3")).toBeNull();
  });

  it("ignores units and days with no required targets", () => {
    const map = computeLastCompleteDays({
      targets: [],
      completedChecks: [completed("u4", "2026-07-16", "compartment", "c1")],
      lockedCrews: [crew("u4", "2026-07-16")],
      currentShiftDate: "2026-07-18",
    });

    expect(map.size).toBe(0);
  });
});
