import { MonthlyCheckGate } from "@/components/monthly-check-gate";
import { getCurrentShift } from "@/lib/shifts";
import { createAdminClient } from "@/lib/supabase/server-admin";

export async function UnitMonthlyCheckGate({ unit, dueDate }: {
  unit: { id: string; name: string };
  dueDate: string;
}) {
  const shift = getCurrentShift();
  const { data: crew, error } = await createAdminClient().from("daily_unit_crews")
    .select("provider_names, locked").eq("unit_id", unit.id)
    .eq("shift_date", shift.shiftDate).eq("shift_period", shift.shiftPeriod).maybeSingle();
  if (error) throw new Error(error.message);
  const lockedNames = crew?.locked ? crew.provider_names.trim() : "";

  return <MonthlyCheckGate key={`${unit.id}:${dueDate}:${shift.shiftDate}:${lockedNames}`}
    unitId={unit.id} unitName={unit.name} dueDate={dueDate} lockedNames={lockedNames} />;
}
