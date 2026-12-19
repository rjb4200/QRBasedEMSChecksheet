import { afterEach, describe, expect, it, vi } from "vitest";
import { renderToStaticMarkup } from "react-dom/server";
import UnitDashboard from "@/app/units/[id]/page";
import CompartmentCheckoff from "@/app/checkoff/[unitId]/[compartmentId]/page";
import KitCheckoff from "@/app/checkoff/[unitId]/kit/[unitKitId]/page";
import { UnitMonthlyCheckGate } from "@/components/unit-monthly-check-gate";
import { MonthlyCheckGate } from "@/components/monthly-check-gate";
import { submitCheckData } from "@/app/checkoff/[unitId]/[compartmentId]/actions";

const { from, rpc } = vi.hoisted(() => ({ from: vi.fn(), rpc: vi.fn() }));
vi.mock("@/lib/supabase/server-admin", () => ({ createAdminClient: () => ({ from, rpc }) }));
vi.mock("@/lib/supabase/server", () => ({ createClient: async () => ({ auth: { getUser: async () => ({ data: { user: null } }) } }) }));
vi.mock("next/cache", () => ({ revalidatePath: vi.fn() }));
vi.mock("next/navigation", async (importOriginal) => ({
  ...await importOriginal<typeof import("next/navigation")>(),
  useRouter: () => ({ refresh: vi.fn() }),
}));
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

function mockTables(tables: Record<string, unknown>) {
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
}

describe.each(routes)("%s monthly check entry", (_name, openRoute) => {
  it.each([
    { label: "due before cutoff", today: 19, day: 19, pending: { due_date: "2026-12-19", overdue: false } },
    { label: "earlier due date has passed", today: 20, day: 19, pending: null },
    { label: "due on cutoff", today: 20, day: 20, pending: { due_date: "2026-12-20", overdue: false } },
    { label: "overdue", today: 21, day: 20, pending: { due_date: "2026-12-20", overdue: true } },
    { label: "already acknowledged", today: 21, day: 20, pending: null },
    { label: "not due", today: 21, day: 22, pending: null },
  ])("handles $label", async ({ today, day, pending }) => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date(`2026-12-${today}T17:00:00Z`));
    rpc.mockReset().mockImplementation((name: string) => name === "get_pending_monthly_check"
      ? { maybeSingle: async () => ({ data: pending, error: null }) }
      : Promise.resolve({ error: null }));
    mockTables({
      units: { id: "unit", name: "EC1", status: "in_service", monthly_check_day: day },
      unit_compartments: { id: "compartment", name: "Cab" },
      unit_kits: { id: "kit", kits: { id: "shared-kit", name: "Kit" } },
    });

    const page = await openRoute();
    expect(page.type === UnitMonthlyCheckGate).toBe(Boolean(pending));
    if (pending) {
      expect(page.props.pending).toEqual(pending);
      expect(rpc).not.toHaveBeenCalledWith("save_compartment_check_atomic", expect.anything());
    }
  });
});

describe.each(routes.slice(1))("%s OOS QR checkoff", (targetType, openRoute) => {
  const unit = { id: "unit", name: "EC1", status: "out_of_service", monthly_check_day: 20 };
  const targets = {
    unit_compartments: { id: "compartment", name: "Cab" },
    unit_kits: { id: "kit", kits: { id: "shared-kit", name: "Kit" } },
  };

  it("renders the standard form and submits via the standard checkoff action", async () => {
    vi.useFakeTimers();
    vi.setSystemTime(new Date("2026-12-20T17:00:00Z"));
    rpc.mockReset().mockResolvedValue({ error: null });
    mockTables({ units: unit, ...targets });
    const markup = renderToStaticMarkup(await openRoute());
    expect(markup).toContain("Submit");
    expect(markup).not.toMatch(/out of service/i);
    expect(rpc).not.toHaveBeenCalledWith("get_pending_monthly_check", expect.anything());

    const unitId = "10000000-0000-4000-8000-000000000001";
    const targetId = "10000000-0000-4000-8000-000000000002";
    await expect(submitCheckData(unitId, targetId, {}, 5, targetType === "kit" ? "kit" : "compartment"))
      .rejects.toThrow("NEXT_REDIRECT");
    expect(rpc).toHaveBeenCalledWith("save_compartment_check_atomic", expect.objectContaining({
      p_unit_id: unitId, p_target_id: targetId, p_target_type: targetType, p_status: "completed",
    }));
  });

  it("does not open the form for an archived unit or a target missing from the unit", async () => {
    mockTables(targets);
    await expect(openRoute()).rejects.toThrow("NEXT_REDIRECT");
    mockTables({ units: unit });
    await expect(openRoute()).rejects.toThrow("NEXT_REDIRECT");
  });
});

it("shows the original overdue date and retains both monthly form actions", () => {
  const markup = renderToStaticMarkup(
    <MonthlyCheckGate unitId="unit" unitName="EC1" dueDate="2026-12-20" overdue lockedNames="A. Provider" />,
  );
  expect(markup).toContain("Monthly Check Overdue");
  expect(markup).toContain("December 20, 2026");
  expect(markup).toContain("Print Form");
  expect(markup).toContain('href="/api/monthly-check-form"');
  expect(markup).toContain("Download Form");
  expect(markup).not.toContain("Monthly Check Due Today");
});
