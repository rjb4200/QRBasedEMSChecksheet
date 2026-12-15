import { MONTHLY_CHECK_TIMEZONE } from "@/lib/monthly-check";
import { createAdminClient } from "@/lib/supabase/server-admin";

type AdminClient = ReturnType<typeof createAdminClient>;
type MonthlyUnit = { id: string; status: string; monthly_check_day: number | null };

export type PendingMonthlyCheck = { due_date: string; overdue: boolean };

export async function getPendingMonthlyCheck(supabase: AdminClient, unit: MonthlyUnit | null) {
  if (!unit || unit.status !== "in_service" || !unit.monthly_check_day) return null;

  const { data, error } = await supabase.rpc("get_pending_monthly_check", {
    p_unit_id: unit.id,
    p_timezone: MONTHLY_CHECK_TIMEZONE,
  }).maybeSingle<PendingMonthlyCheck>();
  if (error) throw new Error(error.message);
  return data;
}

export async function requireMonthlyCheckAcknowledgement(supabase: AdminClient, unitId: string) {
  const { data: unit, error } = await supabase.from("units").select("id, status, monthly_check_day")
    .eq("id", unitId).is("deleted_at", null).maybeSingle();
  if (error) throw new Error(error.message);
  if (await getPendingMonthlyCheck(supabase, unit)) {
    throw new Error("Acknowledge the monthly inventory requirement before continuing checkoff.");
  }
}
