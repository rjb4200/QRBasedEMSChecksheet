import type { getDailyUnitProgress } from "@/lib/daily-report";

type UnitProgress = Awaited<ReturnType<typeof getDailyUnitProgress>>[number];

const MESSAGE_LIMIT = 1024;
const unitNameOrder = new Intl.Collator("en", { numeric: true, sensitivity: "base" });
const percent = new Intl.NumberFormat("en-US", { style: "percent", maximumFractionDigits: 2 });

function unitLine(unit: UnitProgress) {
  const name = unit.unitName.replace(/\s+/g, " ").trim()
    .replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
  const progress = percent.format(unit.completedCompartments / unit.totalCompartments);
  const crewNote = unit.crewComplete ? "" : " - crew not confirmed";
  return `<b>${name}</b>: ${progress} (${unit.completedCompartments} of ${unit.totalCompartments} checks)${crewNote}`;
}

function fitUnitLines(lines: string[]) {
  const fullMessage = lines.join("\n");
  if ([...fullMessage].length <= MESSAGE_LIMIT) return fullMessage;

  let prefix = "";
  let message = `+${lines.length} more in Fleet Dashboard`;
  for (const [index, line] of lines.entries()) {
    prefix += `${line}\n`;
    const prefixLength = [...prefix].length;
    if (prefixLength > MESSAGE_LIMIT) break;
    const remainder = `+${lines.length - index - 1} more in Fleet Dashboard`;
    if (prefixLength + remainder.length <= MESSAGE_LIMIT) message = prefix + remainder;
  }
  return message;
}

export function formatReminder(incompleteUnits: UnitProgress[], totalUnits: number, followUp: boolean) {
  const label = followUp ? "Fleet follow-up" : "Fleet checkoff";
  const status = followUp ? "still incomplete" : "incomplete";
  const count = incompleteUnits.length;
  const summary = count === 1
    ? `1 unit ${status} (of ${totalUnits})`
    : `${count} of ${totalUnits} units ${status}`;
  const lines = [...incompleteUnits].sort((a, b) =>
    a.completedCompartments * b.totalCompartments - b.completedCompartments * a.totalCompartments
    || unitNameOrder.compare(a.unitName, b.unitName)
    || a.unitName.localeCompare(b.unitName),
  ).map(unitLine);

  return { title: `${label}: ${summary}`, message: fitUnitLines(lines) };
}
