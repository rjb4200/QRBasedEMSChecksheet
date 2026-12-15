"use server";

import { z } from "zod";
import { MONTHLY_CHECK_TIMEZONE } from "@/lib/monthly-check";
import { createAdminClient } from "@/lib/supabase/server-admin";

export async function acknowledgeMonthlyCheck(unitId: string, dueDate: string, accepted: boolean) {
  const parsed = z.object({ unitId: z.uuid(), dueDate: z.iso.date(), accepted: z.literal(true) })
    .safeParse({ unitId, dueDate, accepted });
  if (!parsed.success) return { error: "Accept the monthly inventory requirement to continue." };

  const { data, error } = await createAdminClient().rpc("acknowledge_monthly_check", {
    p_unit_id: parsed.data.unitId,
    p_due_date: parsed.data.dueDate,
    p_timezone: MONTHLY_CHECK_TIMEZONE,
  });
  if (error) return { error: "Could not save the acknowledgement. Try again." };
  if (data === "acknowledged") return { error: null };
  if (data === "crew_required") return { error: "Enter and lock crew/provider names first." };
  return { error: "This monthly check is no longer pending. Refresh to continue." };
}
