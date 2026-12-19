import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { ADMIN_COOKIE_NAME, getAdminSessionPrincipal } from "@/lib/auth/admin-session";
import { createAdminClient } from "@/lib/supabase/server-admin";

export default async function ProviderAnalyticsPage({ searchParams }: { searchParams: Promise<{ from?: string; to?: string; unitId?: string }> }) {
  if (!await getAdminSessionPrincipal((await cookies()).get(ADMIN_COOKIE_NAME)?.value)) redirect("/login?next=/admin/analytics");
  const params = await searchParams;
  const supabase = createAdminClient();
  let query = supabase.from("provider_eligible_checkoffs").select("checked_by, time_on_page, item_data, provider_name").order("id");
  if (params.from) query = query.gte("shift_date", params.from);
  if (params.to) query = query.lte("shift_date", params.to);
  if (params.unitId) query = query.eq("unit_id", params.unitId);
  const [{ data: units }, { data: configuredItems }, { data: kitItems }] = await Promise.all([
    supabase.from("units").select("id, name").is("deleted_at", null).order("name"),
    supabase.from("unit_compartment_items").select("id, compartment_id, par_level"),
    supabase.from("kit_items").select("id, kit_id, par_level"),
  ]);
  const parMap = new Map<string, { parLevel: number | null }>([
    ...(configuredItems ?? []).map((item) => [item.id, { parLevel: item.par_level }] as [string, { parLevel: number | null }]),
    ...(kitItems ?? []).map((item) => [item.id, { parLevel: item.par_level }] as [string, { parLevel: number | null }]),
  ]);

  const stats = new Map<string, { name: string; count: number; seconds: number; discrepancies: number; itemCount: number }>();
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data: checks, error } = await query.range(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);
    for (const check of checks ?? []) {
      const current = stats.get(check.checked_by) ?? { name: check.provider_name ?? "Unknown", count: 0, seconds: 0, discrepancies: 0, itemCount: 0 };
      current.count += 1;
      current.seconds += check.time_on_page ?? 0;
      for (const [itemId, value] of Object.entries(check.item_data ?? {})) {
        const configuredItem = parMap.get(itemId);
        current.itemCount += 1;
        if (typeof value === "number" && configuredItem?.parLevel !== null && configuredItem?.parLevel !== undefined && value !== Number(configuredItem.parLevel)) {
          current.discrepancies += 1;
        }
      }
      stats.set(check.checked_by, current);
    }
    if (!checks || checks.length < pageSize) break;
  }

  return (
    <main className="min-h-screen bg-slate-100 px-5 py-8 text-slate-950">
      <section className="mx-auto max-w-7xl space-y-6">
        <div>
          <h1 className="text-4xl font-black">Provider Analytics</h1>
          <p className="mt-2 text-slate-600">Time-on-page data is for manual review only.</p>
        </div>
        <form className="grid gap-3 rounded-3xl bg-white p-4 shadow-sm md:grid-cols-4">
          <p className="text-sm font-bold uppercase tracking-[0.25em] text-red-700 md:col-span-4">Filter</p>
          <select className="rounded-2xl border border-slate-300 px-4 py-3" defaultValue={params.unitId ?? ""} name="unitId">
            <option value="">All units</option>
            {(units ?? []).map((unit) => <option key={unit.id} value={unit.id}>{unit.name}</option>)}
          </select>
          <input className="rounded-2xl border border-slate-300 px-4 py-3" defaultValue={params.from} name="from" type="date" />
          <input className="rounded-2xl border border-slate-300 px-4 py-3" defaultValue={params.to} name="to" type="date" />
          <button className="rounded-2xl bg-red-700 px-5 py-3 font-bold text-white" type="submit">Filter</button>
        </form>
        <div className="grid gap-3">
          {Array.from(stats.entries()).map(([id, stat]) => (
            <article key={id} className="rounded-3xl bg-white p-5 shadow-sm">
              <h2 className="text-xl font-black">{stat.name}</h2>
              <p className="mt-2">Completed checks: <strong>{stat.count}</strong></p>
              <p>Average time: <strong>{stat.count ? Math.round(stat.seconds / stat.count) : 0}s</strong></p>
              <p>Discrepancy rate: <strong>{stat.itemCount ? Math.round((stat.discrepancies / stat.itemCount) * 100) : 0}%</strong></p>
              <p>Tracked item entries: <strong>{stat.itemCount}</strong></p>
            </article>
          ))}
        </div>
      </section>
    </main>
  );
}
