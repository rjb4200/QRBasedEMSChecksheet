import { describe, expect, it, vi } from "vitest";
import { getMonthlyCheckDueDate } from "@/lib/monthly-check";
import { acknowledgeMonthlyCheck } from "@/components/monthly-check-actions";

const { rpc } = vi.hoisted(() => ({ rpc: vi.fn() }));
vi.mock("@/lib/supabase/server-admin", () => ({ createAdminClient: () => ({ rpc }) }));

describe("monthly check due dates", () => {
  it("clamps the 31st to the last day of a short month", () => {
    expect(getMonthlyCheckDueDate(31, new Date("2026-02-28T17:00:00Z"))).toBe("2026-02-28");
    expect(getMonthlyCheckDueDate(31, new Date("2026-02-27T17:00:00Z"))).toBeNull();
  });

  it("uses the local calendar date rather than UTC or the 6 AM shift boundary", () => {
    expect(getMonthlyCheckDueDate(15, new Date("2026-12-15T04:59:00Z"))).toBeNull();
    expect(getMonthlyCheckDueDate(15, new Date("2026-12-15T05:00:00Z"))).toBe("2026-12-15");
    expect(getMonthlyCheckDueDate(null, new Date("2026-12-15T05:00:00Z"))).toBeNull();
  });
});

describe("monthly check acknowledgement action", () => {
  const unitId = "10000000-0000-4000-8000-000000000001";

  it("rejects submission without explicit acceptance", async () => {
    rpc.mockClear();
    expect(await acknowledgeMonthlyCheck(unitId, "2026-12-15", false)).toEqual({
      error: "Accept the monthly inventory requirement to continue.",
    });
    expect(rpc).not.toHaveBeenCalled();
  });

  it("explains when the crew record is not locked", async () => {
    rpc.mockResolvedValue({ data: "crew_required", error: null });
    expect(await acknowledgeMonthlyCheck(unitId, "2026-12-15", true)).toEqual({
      error: "Enter and lock crew/provider names first.",
    });
  });
});
