import { renderToStaticMarkup } from "react-dom/server";
import { expect, it, vi } from "vitest";
import ProviderAnalyticsPage from "./page";

const { from, getAdminSessionPrincipal } = vi.hoisted(() => ({ from: vi.fn(), getAdminSessionPrincipal: vi.fn() }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "test-session" }) }) }));
vi.mock("@/lib/auth/admin-session", () => ({ ADMIN_COOKIE_NAME: "admin-session", getAdminSessionPrincipal }));
vi.mock("@/lib/supabase/server-admin", () => ({ createAdminClient: () => ({ from }) }));

it("calculates all provider metrics from eligible submissions and passes the chosen filters", async () => {
  getAdminSessionPrincipal.mockResolvedValue({ username: "Chief" });
  const rows: Record<string, unknown[]> = {
    provider_eligible_checkoffs: [
      { checked_by: "provider", provider_name: "In Service Provider", time_on_page: 11, item_data: { cab: 1, condition: true } },
      { checked_by: "provider", provider_name: "In Service Provider", time_on_page: 21, item_data: { kit: 2 } },
    ],
    units: [{ id: "unit", name: "EC1" }],
    unit_compartment_items: [{ id: "cab", par_level: 2 }],
    kit_items: [{ id: "kit", par_level: 2 }],
  };
  const filters: Array<[string, string, string]> = [];
  from.mockImplementation((table: string) => {
    const result = { data: rows[table] ?? [], error: null };
    const query = {
      select: () => query, order: () => query, is: () => query,
      eq: (column: string, value: string) => { filters.push(["eq", column, value]); return query; },
      gte: (column: string, value: string) => { filters.push(["gte", column, value]); return query; },
      lte: (column: string, value: string) => { filters.push(["lte", column, value]); return query; },
      then: (resolve: (value: typeof result) => void) => resolve(result),
      range: async () => result,
    };
    return query;
  });

  const html = renderToStaticMarkup(await ProviderAnalyticsPage({
    searchParams: Promise.resolve({ from: "2030-01-01", to: "2030-01-03", unitId: "unit" }),
  }));

  expect(from).toHaveBeenCalledWith("provider_eligible_checkoffs");
  expect(from).not.toHaveBeenCalledWith("compartment_checks");
  expect(filters).toEqual([["gte", "shift_date", "2030-01-01"], ["lte", "shift_date", "2030-01-03"], ["eq", "unit_id", "unit"]]);
  expect(html).toContain("In Service Provider");
  expect(html).toContain("Completed checks: <strong>2</strong>");
  expect(html).toMatch(/Average time: <strong>16(?:<!-- -->)?s/);
  expect(html).toMatch(/Discrepancy rate: <strong>33(?:<!-- -->)?%/);
  expect(html).toContain("Tracked item entries: <strong>3</strong>");
});
