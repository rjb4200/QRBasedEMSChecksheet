import { MonthlyCheckGate } from "@/components/monthly-check-gate";
import type { PendingMonthlyCheck } from "@/lib/monthly-check-gate";
import { getCurrentShift } from "@/lib/shifts";
import { createAdminClient } from "@/lib/supabase/server-admin";

export async function UnitMonthlyCheckGate({ unit, pending }: {
  unit: { id: string; name: string };
  pending: PendingMonthlyCheck;
}) {
  const shift = getCurrentShift();
  const { data: crew, error } = await createAdminClient().from("daily_unit_crews")
    .select("provider_names, locked").eq("unit_id", unit.id)
    .eq("shift_date", shift.shiftDate).eq("shift_period", shift.shiftPeriod).maybeSingle();
  if (error) throw new Error(error.message);
  const lockedNames = crew?.locked ? crew.provider_names.trim() : "";

  return <MonthlyCheckGate key={`${unit.id}:${pending.due_date}:${shift.shiftDate}:${lockedNames}`}
    unitId={unit.id} unitName={unit.name} dueDate={pending.due_date} overdue={pending.overdue} lockedNames={lockedNames} />;
}
