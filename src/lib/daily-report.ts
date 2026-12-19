import { getCheckoffDiscrepanciesForRange } from "@/lib/discrepancies";
import { getCurrentShift } from "@/lib/shifts";
import { createAdminClient } from "@/lib/supabase/server-admin";
import { getReadinessProgress } from "@/lib/daily-unit-progress";

export type DailyReportRecipient = {
  id: string;
  username: string;
  email: string;
};

export type DailyReportUnit = {
  unitName: string;
  completedCompartments: number;
  totalCompartments: number;
  completionPercentage: number;
};

export type DailyReportGeneralComment = {
  unitName: string;
  comment: string;
};

export type DailyEmailReport = {
  reportDate: string;
  generatedAt: string;
  allUnits: DailyReportUnit[];
  exceptionCounts: Record<string, number>;
  generalComments: DailyReportGeneralComment[];
  sectionComments: DailyReportSectionComment[];
  recipients: DailyReportRecipient[];
};

export type DailyReportSectionComment = {
  unitName: string;
  sourceName: string;
  comment: string;
};

type UnitRow = {
  id: string;
  name: string;
  unit_compartments?: { id: string }[] | null;
  unit_kits?: { id: string }[] | null;
};

type CheckRow = {
  unit_id: string;
  status: string;
};

type CrewRow = {
  unit_id: string;
  provider_names: string | null;
  locked: boolean | null;
};

export function getDailyReportDate(date = new Date()) {
  return getCurrentShift(date).shiftDate;
}

export async function getDailyReportRecipients(): Promise<DailyReportRecipient[]> {
  const supabase = createAdminClient();
  const { data, error } = await supabase
    .from("admin_users")
    .select("id, username, email, receives_daily_report")
    .not("email", "is", null)
    .neq("email", "")
    .eq("receives_daily_report", true)
    .order("username");

  if (error) throw new Error(error.message);

  return (data ?? []).map((user) => ({
    id: user.id,
    username: user.username,
    email: user.email,
  }));
}

export async function getAllUnits(reportDate: string): Promise<DailyReportUnit[]> {
  const units = await getDailyUnitProgress(reportDate);
  return units.map(({ unitName, completedCompartments, totalCompartments, completionPercentage }) => ({
    unitName,
    completedCompartments,
    totalCompartments,
    completionPercentage,
  }));
}

export async function getDailyUnitProgress(reportDate: string) {
  const supabase = createAdminClient();
  const [{ data: units, error: unitsError }, { data: checks, error: checksError }, { data: crews, error: crewsError }, progress] = await Promise.all([
    supabase
      .from("units")
      .select("id, name, unit_compartments(id), unit_kits(id)")
      .eq("status", "in_service")
      .is("deleted_at", null)
      .order("name"),
    supabase
      .from("compartment_checks")
      .select("unit_id, status")
      .eq("shift_date", reportDate)
      .eq("shift_period", "daily"),
    supabase
      .from("daily_unit_crews")
      .select("unit_id, provider_names, locked")
      .eq("shift_date", reportDate)
      .eq("shift_period", "daily"),
    getReadinessProgress(supabase, reportDate),
  ]);

  if (unitsError) throw new Error(unitsError.message);
  if (checksError) throw new Error(checksError.message);
  if (crewsError) throw new Error(crewsError.message);

  const checkRows = (checks ?? []) as CheckRow[];
  const crewMap = new Map(((crews ?? []) as CrewRow[]).map((crew) => [crew.unit_id, Boolean(crew.locked && crew.provider_names?.trim())]));

  return ((units ?? []) as UnitRow[]).map((unit) => {
    const eligible = progress.get(`${unit.id}:${reportDate}:daily`);
    const totalCompartments = eligible?.required_actions ?? (unit.unit_compartments?.length ?? 0) + (unit.unit_kits?.length ?? 0) + 1;
    const crewComplete = eligible ? !eligible.crew_required || eligible.crew_completed : Boolean(crewMap.get(unit.id));
    const completedCompartments = eligible?.completed_actions
      ?? checkRows.filter((check) => check.unit_id === unit.id && check.status === "completed").length + (crewComplete ? 1 : 0);
    const completionPercentage = totalCompartments === 0 ? 0 : Math.round((completedCompartments / totalCompartments) * 10000) / 100;
    return { unitName: unit.name, completedCompartments, totalCompartments, completionPercentage, crewComplete };
  }).filter((unit) => unit.totalCompartments > 0);
}

export async function getDailyEmailReport(reportDate = getDailyReportDate()): Promise<DailyEmailReport> {
  const [allUnits, exceptions, recipients, sectionCommentsRaw, generalCommentsRaw] = await Promise.all([
    getAllUnits(reportDate),
    getCheckoffDiscrepanciesForRange(reportDate, reportDate),
    getDailyReportRecipients(),
    getSectionCommentsForDate(reportDate),
    getGeneralCommentsForDate(reportDate),
  ]);

  const exceptionCounts: Record<string, number> = {};
  for (const exc of exceptions) {
    exceptionCounts[exc.unitName] = (exceptionCounts[exc.unitName] ?? 0) + 1;
  }

  return {
    reportDate,
    generatedAt: new Date().toISOString(),
    allUnits,
    exceptionCounts,
    generalComments: generalCommentsRaw,
    sectionComments: sectionCommentsRaw,
    recipients,
  };
}

async function getSectionCommentsForDate(reportDate: string): Promise<DailyReportSectionComment[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("daily_section_comments")
    .select("unit_id, source_name, comment, units(name)")
    .eq("shift_date", reportDate)
    .eq("shift_period", "daily")
    .order("unit_id")
    .order("source_name");

  return ((data ?? []) as any[]).map((row) => ({
    unitName: Array.isArray(row.units) ? row.units[0]?.name ?? "Unknown unit" : row.units?.name ?? "Unknown unit",
    sourceName: row.source_name,
    comment: row.comment,
  }));
}

async function getGeneralCommentsForDate(reportDate: string): Promise<DailyReportGeneralComment[]> {
  const supabase = createAdminClient();
  const { data } = await supabase
    .from("daily_unit_comments")
    .select("unit_id, comment, units(name)")
    .eq("shift_date", reportDate)
    .eq("shift_period", "daily")
    .neq("comment", "")
    .order("unit_id");

  return ((data ?? []) as any[]).map((row) => ({
    unitName: Array.isArray(row.units) ? row.units[0]?.name ?? "Unknown unit" : row.units?.name ?? "Unknown unit",
    comment: row.comment,
  }));
}
