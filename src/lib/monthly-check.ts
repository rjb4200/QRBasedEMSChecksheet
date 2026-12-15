export const MONTHLY_CHECK_TIMEZONE = process.env.TIMEZONE || "America/New_York";

export function shouldShowMonthlyCheckReminder(monthlyCheckDay: number | null, now: Date = new Date()): boolean {
  return getMonthlyCheckDueDate(monthlyCheckDay, now) !== null;
}

export function getMonthlyCheckDueDate(monthlyCheckDay: number | null, now: Date = new Date()): string | null {
  if (!monthlyCheckDay) return null;

  const parts = new Intl.DateTimeFormat("en-US", {
    timeZone: MONTHLY_CHECK_TIMEZONE,
    year: "numeric",
    month: "numeric",
    day: "numeric",
  }).formatToParts(now);

  const year = Number(parts.find((p) => p.type === "year")?.value);
  const month = Number(parts.find((p) => p.type === "month")?.value);
  const day = Number(parts.find((p) => p.type === "day")?.value);

  const lastDayOfMonth = new Date(year, month, 0).getDate();
  const effectiveDueDay = Math.min(monthlyCheckDay, lastDayOfMonth);

  return day === effectiveDueDay
    ? `${year}-${String(month).padStart(2, "0")}-${String(day).padStart(2, "0")}`
    : null;
}
