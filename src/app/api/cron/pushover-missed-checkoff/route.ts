import { NextResponse, type NextRequest } from "next/server";
import { getShiftNameForDate } from "@/lib/shifts";
import { createAdminClient } from "@/lib/supabase/server-admin";
import { sendPushoverNotification } from "@/lib/pushover";
import { logSystemEvent } from "@/lib/system-log";
import { getDailyUnitProgress } from "@/lib/daily-report";
import { getRequestOrigin } from "@/lib/app-url";
import { formatReminder } from "./message";
import { resolveReminderSchedule } from "./schedule";

export const runtime = "nodejs";

const logContext = {
  actorType: "system",
  actorName: "Pushover cron",
  area: "pushover",
  targetType: "pushover_alert",
} as const;

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error("CRON_SECRET is not configured");
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

export async function GET(request: NextRequest) {
  let scheduleMetadata: Record<string, unknown> | undefined;
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    if (process.env.VERCEL_ENV !== "production") {
      return NextResponse.json({ status: "skipped", reason: "non_production" });
    }

    const receivedAt = new Date();
    const schedule = resolveReminderSchedule(request.headers, receivedAt);
    scheduleMetadata = { ...schedule, receivedAt: receivedAt.toISOString() };
    if ("reason" in schedule) {
      await logSystemEvent({
        ...logContext,
        action: "missed_checkoff.schedule.skipped",
        result: "warning",
        message: schedule.reason === "invalid_schedule" ? "Invalid Pushover schedule metadata" : "Pushover delivery outside its scheduled window",
        metadata: scheduleMetadata,
      });
      return NextResponse.json({ status: "skipped", reason: schedule.reason });
    }

    const { alertType, shiftDate } = schedule;
    const units = await getDailyUnitProgress(shiftDate);
    const incompleteUnits = units.filter((unit) => unit.completedCompartments * 100 <= unit.totalCompartments * 85);

    if (incompleteUnits.length === 0) {
      await logSystemEvent({
        ...logContext,
        action: `missed_checkoff.${alertType}.skipped`,
        result: "success",
        message: units.length === 0 ? "No in-service units — no alert sent" : "All units above 85% — no alert sent",
        metadata: { ...scheduleMetadata, reason: "all_units_complete", incompleteCount: 0 },
      });
      return NextResponse.json({ status: "skipped", reason: "all_units_complete" });
    }

    const followUp = alertType === "missed_checkoff_fup";
    const pushoverToggle = followUp ? "pushover_missed_checkoff_fup" : "pushover_missed_checkoff";

    const supabase = createAdminClient();
    const shiftName = getShiftNameForDate(shiftDate);
    const shiftColumn = shiftName === "1st Shift" ? "pushover_shift_1" : shiftName === "2nd Shift" ? "pushover_shift_2" : "pushover_shift_3";
    const { data: recipients, error: recipientError } = await supabase
      .from("admin_users")
      .select("username, pushover_user_key")
      .eq("pushover_alert_enabled", true)
      .eq(pushoverToggle, true)
      .eq(shiftColumn, true)
      .not("pushover_user_key", "is", null)
      .neq("pushover_user_key", "");

    if (recipientError) throw new Error(recipientError.message);

    if (!recipients || recipients.length === 0) {
      await logSystemEvent({
        ...logContext,
        action: `missed_checkoff.${alertType}.skipped`,
        result: "warning",
        message: "No Pushover recipients configured",
        metadata: { ...scheduleMetadata, reason: "no_pushover_recipients", incompleteCount: incompleteUnits.length },
      });
      return NextResponse.json({ status: "skipped", reason: "no_pushover_recipients" });
    }

    const reminder = formatReminder(incompleteUnits, units.length, followUp);
    const fleetUrl = new URL("/admin", getRequestOrigin(request)).href;

    const { data: claims, error: claimError } = await supabase
      .from("pushover_alert_runs")
      .upsert({
        operational_date: shiftDate,
        alert_type: alertType,
        schedule_execution_id: schedule.executionId,
      }, { onConflict: "operational_date,alert_type", ignoreDuplicates: true })
      .select("operational_date");

    if (claimError) throw new Error(`Could not claim Pushover dispatch: ${claimError.message}`);
    if (!claims?.length) {
      await logSystemEvent({
        ...logContext,
        action: `missed_checkoff.${alertType}.skipped`,
        result: "success",
        message: "Pushover dispatch already claimed",
        metadata: { ...scheduleMetadata, reason: "duplicate_dispatch" },
      });
      return NextResponse.json({ status: "skipped", reason: "duplicate_dispatch" });
    }

    const recipientUsernames: string[] = [];
    let successCount = 0;
    let failCount = 0;

    for (const recipient of recipients) {
      if (!recipient.pushover_user_key) continue;

      const result = await sendPushoverNotification({
        userKey: recipient.pushover_user_key,
        ...reminder,
        html: true,
        url: fleetUrl,
        urlTitle: "Open Fleet Dashboard",
      });

      recipientUsernames.push(recipient.username);
      if (result.success) {
        successCount++;
      } else {
        failCount++;
        console.error(`Pushover send failed for ${recipient.username}:`, result.error);
      }
    }

    await logSystemEvent({
      ...logContext,
      action: `missed_checkoff.${alertType}.sent`,
      result: successCount > 0 ? "success" : "failure",
      afterData: {
        shiftDate,
        incompleteCount: incompleteUnits.length,
        recipientCount: recipientUsernames.length,
        successCount,
        failCount,
        recipients: recipientUsernames,
      },
      metadata: scheduleMetadata,
    });

    return NextResponse.json({
      status: "sent",
      shiftDate,
      incompleteCount: incompleteUnits.length,
      recipientCount: recipientUsernames.length,
      successCount,
      failCount,
    });
  } catch (error) {
    const message = error instanceof Error ? error.message : "Pushover miss-checkoff alert failed";
    console.error("Pushover missed-checkoff alert failed:", error);
    await logSystemEvent({
      ...logContext,
      action: "missed_checkoff.failed",
      result: "failure",
      message,
      metadata: scheduleMetadata,
    }).catch(() => {});
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
