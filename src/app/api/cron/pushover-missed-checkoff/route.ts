import { NextResponse, type NextRequest } from "next/server";
import { getCurrentShift, getShiftNameForDate } from "@/lib/shifts";
import { createAdminClient } from "@/lib/supabase/server-admin";
import { sendPushoverNotification } from "@/lib/pushover";
import { logSystemEvent } from "@/lib/system-log";
import { getDailyUnitProgress } from "@/lib/daily-report";
import { getRequestOrigin } from "@/lib/app-url";
import { formatReminder } from "./message";

export const runtime = "nodejs";

function isAuthorized(request: NextRequest) {
  const secret = process.env.CRON_SECRET;
  if (!secret) throw new Error("CRON_SECRET is not configured");
  return request.headers.get("authorization") === `Bearer ${secret}`;
}

function currentLocalHour() {
  const hour = new Intl.DateTimeFormat("en-US", {
    hour: "numeric",
    hour12: false,
    hourCycle: "h23",
    timeZone: "America/New_York",
  }).format(new Date());
  return Number(hour);
}

function determineAlertType() {
  const hour = currentLocalHour();
  if (hour === 9 || hour === 10 || hour === 11) {
    return "missed_checkoff";
  }
  if (hour >= 12 && hour <= 14) {
    return "missed_checkoff_fup";
  }
  return null;
}

export async function GET(request: NextRequest) {
  try {
    if (!isAuthorized(request)) {
      return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
    }

    const alertType = determineAlertType();
    if (!alertType) {
      return NextResponse.json({ status: "skipped", reason: "outside_alert_windows" });
    }

    const { shiftDate } = getCurrentShift();
    const units = await getDailyUnitProgress(shiftDate);
    const incompleteUnits = units.filter((unit) => unit.completedCompartments * 100 <= unit.totalCompartments * 85);

    if (incompleteUnits.length === 0) {
      await logSystemEvent({
        actorType: "system",
        actorName: "Pushover cron",
        area: "pushover",
        action: `missed_checkoff.${alertType}.skipped`,
        targetType: "pushover_alert",
        result: "success",
        message: units.length === 0 ? "No in-service units — no alert sent" : "All units above 85% — no alert sent",
        metadata: { shiftDate, incompleteCount: 0 },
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
        actorType: "system",
        actorName: "Pushover cron",
        area: "pushover",
        action: `missed_checkoff.${alertType}.skipped`,
        targetType: "pushover_alert",
        result: "warning",
        message: "No Pushover recipients configured",
        metadata: { shiftDate, incompleteCount: incompleteUnits.length },
      });
      return NextResponse.json({ status: "skipped", reason: "no_pushover_recipients" });
    }

    const reminder = formatReminder(incompleteUnits, units.length, followUp);
    const fleetUrl = new URL("/admin", getRequestOrigin(request)).href;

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
      actorType: "system",
      actorName: "Pushover cron",
      area: "pushover",
      action: `missed_checkoff.${alertType}.sent`,
      targetType: "pushover_alert",
      result: successCount > 0 ? "success" : "failure",
      afterData: {
        shiftDate,
        incompleteCount: incompleteUnits.length,
        recipientCount: recipientUsernames.length,
        successCount,
        failCount,
        recipients: recipientUsernames,
      },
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
      actorType: "system",
      actorName: "Pushover cron",
      area: "pushover",
      action: "missed_checkoff.failed",
      targetType: "pushover_alert",
      result: "failure",
      message,
    }).catch(() => {});
    return NextResponse.json({ error: message }, { status: 500 });
  }
}

export async function POST(request: NextRequest) {
  return GET(request);
}
