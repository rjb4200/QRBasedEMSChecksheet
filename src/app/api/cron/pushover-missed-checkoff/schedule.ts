const slots = new Map<string, {
  hour: string;
  minute: string;
  alertType: "missed_checkoff" | "missed_checkoff_fup";
}>([
  ["pushover-missed-checkoff-initial", { hour: "09", minute: "30", alertType: "missed_checkoff" }],
  ["pushover-missed-checkoff-follow-up", { hour: "13", minute: "00", alertType: "missed_checkoff_fup" }],
]);

const easternTime = new Intl.DateTimeFormat("en-US", {
  timeZone: "America/New_York",
  year: "numeric",
  month: "2-digit",
  day: "2-digit",
  hour: "2-digit",
  minute: "2-digit",
  hourCycle: "h23",
});

const DELIVERY_WINDOW_MS = 15 * 60 * 1000;

export function resolveReminderSchedule(headers: Headers, receivedAt: Date) {
  const name = headers.get("ce-vssschedulename");
  const slot = slots.get(name ?? "");
  const timestamp = headers.get("ce-vssscheduledat");
  if (!slot || !timestamp || !/^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}:00(?:\.000)?Z$/.test(timestamp)) {
    return { reason: "invalid_schedule" } as const;
  }

  const scheduledAt = new Date(timestamp);
  if (!Number.isFinite(scheduledAt.getTime()) || scheduledAt.toISOString().slice(0, 19) !== timestamp.slice(0, 19)) {
    return { reason: "invalid_schedule" } as const;
  }

  const { year, month, day, hour, minute } = Object.fromEntries(
    easternTime.formatToParts(scheduledAt).map(({ type, value }) => [type, value]),
  );
  if (hour !== slot.hour || minute !== slot.minute) return { reason: "invalid_schedule" } as const;

  const occurrence = {
    alertType: slot.alertType,
    shiftDate: `${year}-${month}-${day}`,
    scheduledAt: scheduledAt.toISOString(),
    receivedAt: receivedAt.toISOString(),
    executionId: headers.get("ce-id"),
  };
  const delay = receivedAt.getTime() - scheduledAt.getTime();
  if (delay < 0 || delay > DELIVERY_WINDOW_MS) {
    return { ...occurrence, reason: "outside_alert_windows" } as const;
  }

  return occurrence;
}
