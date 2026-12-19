import type { createAdminClient } from "@/lib/supabase/server-admin";

type DailyUnitProgress = {
  unit_id: string;
  shift_date: string;
  shift_period: string;
  required_actions: number;
  completed_actions: number;
  in_progress_actions: number;
  has_activity: boolean;
  crew_required: boolean;
  crew_completed: boolean;
  completed_at: string | null;
};

export async function getReadinessProgress(
  supabase: ReturnType<typeof createAdminClient>,
  from: string,
  to = from,
  unitId?: string,
) {
  let query = supabase.from("daily_checkoff_unit_progress")
    .select("unit_id, shift_date, shift_period, required_actions, completed_actions, in_progress_actions, has_activity, crew_required, crew_completed, completed_at")
    .eq("shift_period", "daily");
  query = from === to ? query.eq("shift_date", from) : query.gte("shift_date", from).lte("shift_date", to);
  if (unitId) query = query.eq("unit_id", unitId);
  query = query.order("shift_date").order("unit_id");

  const progress = new Map<string, DailyUnitProgress>();
  const pageSize = 500;
  for (let offset = 0; ; offset += pageSize) {
    const { data, error } = await query.range(offset, offset + pageSize - 1);
    if (error) throw new Error(error.message);
    const rows = (data ?? []) as DailyUnitProgress[];
    for (const row of rows) progress.set(`${row.unit_id}:${row.shift_date}:${row.shift_period}`, row);
    if (rows.length < pageSize) return progress;
  }
}

export type ReadinessProgress = Awaited<ReturnType<typeof getReadinessProgress>>;
