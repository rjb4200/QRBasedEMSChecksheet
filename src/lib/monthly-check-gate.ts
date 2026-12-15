import { getMonthlyCheckDueDate } from "@/lib/monthly-check";
import { createAdminClient } from "@/lib/supabase/server-admin";

type AdminClient = ReturnType<typeof createAdminClient>;
type MonthlyUnit = { id: string; status: string; monthly_check_day: number | null };

export async function getPendingMonthlyCheck(supabase: AdminClient, unit: MonthlyUnit | null) {
  if (!unit || unit.status !== "in_service") return null;
  const dueDate = getMonthlyCheckDueDate(unit.monthly_check_day);
  if (!dueDate) return null;

  const { data, error } = await supabase.from("monthly_check_acknowledgements")
    .select("due_date").eq("unit_id", unit.id).eq("due_date", dueDate).maybeSingle();
  if (error) throw new Error(error.message);
  return data ? null : dueDate;
}

export async function requireMonthlyCheckAcknowledgement(supabase: AdminClient, unitId: string) {
  const { data: unit, error } = await supabase.from("units").select("id, status, monthly_check_day")
    .eq("id", unitId).is("deleted_at", null).maybeSingle();
  if (error) throw new Error(error.message);
  if (await getPendingMonthlyCheck(supabase, unit)) {
    throw new Error("Acknowledge the monthly inventory requirement before continuing checkoff.");
  }
}
