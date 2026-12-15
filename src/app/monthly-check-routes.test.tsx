import { afterEach, describe, expect, it, vi } from "vitest";
import UnitDashboard from "@/app/units/[id]/page";
import CompartmentCheckoff from "@/app/checkoff/[unitId]/[compartmentId]/page";
import KitCheckoff from "@/app/checkoff/[unitId]/kit/[unitKitId]/page";
import { UnitMonthlyCheckGate } from "@/components/unit-monthly-check-gate";

const { from, rpc } = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase/server-admin", () => ({ createAdminClient: () => ({ from, rpc }) }));
vi.mock("@/app/units/[id]/actions", () => ({
  getRestockAddressed: async () => [],
  getManualRestockItems: async () => [],
  saveDailyUnitComment: vi.fn(),
  saveUnitCrew: vi.fn(),
  unlockUnitCrew: vi.fn(),
}));

const routes = [
  ["dashboard", () => UnitDashboard({ params: Promise.resolve({ id: "unit" }) })],
  ["compartment", () => CompartmentCheckoff({
    params: Promise.resolve({ unitId: "unit", compartmentId: "compartment" }),
    searchParams: Promise.resolve({}),
  })],
  ["kit", () => KitCheckoff({
    params: Promise.resolve({ unitId: "unit", unitKitId: "kit" }),
    searchParams: Promise.resolve({}),
  })],
] as const;

afterEach(() => vi.useRealTimers());

describe.each(routes)("%s monthly check entry", (_name, openRoute) => {
  it.each([
    { label: "due and unacknowledged", day: 15, acknowledged: false, blocked: true },
    { label: "due and acknowledged", day: 15, acknowledged: true, blocked: false },
    { label: "not due", day: 16, acknowledged: false, blocked: false },
  ])("handles $label", async ({ day, acknowledged, blocked }) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-15T17:00:00Z"));
    rpc.mockReset().mockResolvedValue({ error: null });
    const tables: Record<string, unknown> = {
      units: { id: "unit", name: "EC1", status: "in_service", monthly_check_day: day },
      unit_compartments: { id: "compartment", name: "Cab" },
      unit_kits: { id: "kit", kits: { id: "shared-kit", name: "Kit" } },
      monthly_check_acknowledgements: acknowledged ? { due_date: "2026-12-15" } : null,
    };
    from.mockImplementation((table: string) => {
      const result = { data: tables[table] ?? null, error: null };
      const query = {
        select: () => query, eq: () => query, is: () => query,
        gte: () => query, lte: () => query, order: () => query, limit: () => query,
        single: async () => result, maybeSingle: async () => result,
        then: (resolve: (value: typeof result) => void) => resolve(result),
      };
      return query;
    });

    const page = await openRoute();
    expect(page.type === UnitMonthlyCheckGate).toBe(blocked);
    if (blocked) expect(rpc).not.toHaveBeenCalled();
  });
});
