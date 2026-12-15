import type { createAdminClient } from "@/lib/supabase/server-admin";

export type MonthlyAcknowledgement = {
  provider_names: string;
  acknowledged_at: string;
};

export async function getMonthlyAcknowledgements(
  supabase: ReturnType<typeof createAdminClient>,
  from: string,
  to: string,
  unitId?: string,
) {
  let query = supabase.from("monthly_check_acknowledgements")
    .select("unit_id, due_date, provider_names, acknowledged_at")
    .gte("due_date", from).lte("due_date", to);
  if (unitId) query = query.eq("unit_id", unitId);
  const { data, error } = await query;
  if (error) throw new Error(error.message);
  return new Map<string, MonthlyAcknowledgement>((data ?? []).map((row) => [`${row.unit_id}:${row.due_date}`, row]));
}
