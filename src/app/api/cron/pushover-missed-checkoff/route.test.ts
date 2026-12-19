import { NextRequest } from "next/server";
import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { getAllUnits } from "@/lib/daily-report";
import { POST as postTestNotification } from "../../admin/test-pushover/route";
import { GET } from "./route";

const { createAdminClient, logSystemEvent } = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
  logSystemEvent: vi.fn().mockResolvedValue(undefined),
}));

vi.mock("@/lib/supabase/server-admin", () => ({ createAdminClient }));
vi.mock("@/lib/system-log", () => ({ logSystemEvent }));
vi.mock("@/lib/auth/admin-session", () => ({
  ADMIN_COOKIE_NAME: "ec_admin_session",
  getAdminSessionPrincipal: vi.fn().mockResolvedValue({ id: "admin-1" }),
}));

const shiftDate = "2026-07-10";
const initialTime = `${shiftDate}T13:30:00Z`;
const followUpTime = `${shiftDate}T17:00:00Z`;
const requestUrl = "https://checkoff.example/api/cron/pushover-missed-checkoff";

function request(slot: "initial" | "follow-up" = "initial", scheduledAt = slot === "initial" ? initialTime : followUpTime, overrides: Record<string, string> = {}) {
  return new NextRequest(requestUrl, {
    headers: {
      authorization: "Bearer cron-test",
      "ce-vssschedulename": `pushover-missed-checkoff-${slot}`,
      "ce-vssscheduledat": scheduledAt,
      ...overrides,
    },
  });
}

type Row = Record<string, unknown>;
type Table = "units" | "compartment_checks" | "daily_unit_crews" | "daily_checkoff_unit_progress" | "admin_users";

function unit(name: string, equipment = 5, overrides: Row = {}) {
  return {
    id: name,
    name,
    status: "in_service",
    deleted_at: null,
    unit_kits: [{ id: `${name}-kit` }],
    unit_compartments: Array.from({ length: equipment - 1 }, (_, index) => ({ id: `${name}-compartment-${index}` })),
    ...overrides,
  };
}

function check(unitId: string, overrides: Row = {}) {
  return { unit_id: unitId, shift_date: shiftDate, shift_period: "daily", status: "completed", ...overrides };
}

function completedChecks(unitId: string, count: number) {
  return Array.from({ length: count }, (_, index) => check(unitId, { compartment_id: `${unitId}-compartment-${index}` }));
}

function crew(unitId: string, overrides: Row = {}) {
  return { unit_id: unitId, shift_date: shiftDate, shift_period: "daily", locked: true, provider_names: "Crew", ...overrides };
}

function recipient(key: string, overrides: Row = {}) {
  return {
    username: key,
    pushover_user_key: key,
    pushover_alert_enabled: true,
    pushover_missed_checkoff: true,
    pushover_missed_checkoff_fup: true,
    pushover_shift_1: true,
    pushover_shift_2: true,
    pushover_shift_3: true,
    ...overrides,
  };
}

function mockDatabase(tables: Partial<Record<Table, Row[]>>, failedTable?: Table | "pushover_alert_runs") {
  const claimedSlots = new Set<string>();
  const from = vi.fn((table: Table | "pushover_alert_runs") => {
    if (table === "pushover_alert_runs") {
      return {
        upsert(row: Row, options: { onConflict: string; ignoreDuplicates: boolean }) {
          expect(options).toEqual({ onConflict: "operational_date,alert_type", ignoreDuplicates: true });
          return {
            select: async () => {
              if (failedTable === table) return { data: null, error: { message: "Database unavailable" } };
              const key = `${row.operational_date}:${row.alert_type}`;
              if (claimedSlots.has(key)) return { data: [], error: null };
              claimedSlots.add(key);
              return { data: [row], error: null };
            },
          };
        },
      };
    }

    if (!Object.hasOwn(tables, table) && table !== "daily_checkoff_unit_progress") throw new Error(`Unexpected table: ${table}`);
    const filters: Array<(row: Row) => boolean> = [];
    const result = () => ({
      data: tables[table]?.filter((row) => filters.every((filter) => filter(row))) ?? [],
      error: table === failedTable ? { message: "Cannot load progress" } : null,
    });
    const query = {
      select: () => query,
      eq(column: string, value: unknown) {
        filters.push((row) => row[column] === value);
        return query;
      },
      is: (column: string, value: unknown) => query.eq(column, value),
      neq(column: string, value: unknown) {
        filters.push((row) => row[column] !== value);
        return query;
      },
      not: (column: string, operator: string, value: unknown) => {
        expect(operator).toBe("is");
        return query.neq(column, value);
      },
      order: () => query,
      range: async () => result(),
      single: async () => ({ ...result(), data: result().data[0] }),
      then(resolve: (value: ReturnType<typeof result>) => unknown) {
        return Promise.resolve(result()).then(resolve);
      },
    };
    return query;
  });
  createAdminClient.mockReturnValue({ from });
  return from;
}

const fetchMock = vi.fn<typeof fetch>();

function deliveredPayload(index = 0) {
  expect(fetchMock.mock.calls[index][0]).toBe("https://api.pushover.net/1/messages.json");
  return JSON.parse(String(fetchMock.mock.calls[index][1]?.body));
}

describe("Pushover missed-checkoff cron", () => {
  beforeEach(() => {
    vi.clearAllMocks();
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(initialTime));
    vi.stubEnv("VERCEL_ENV", "production");
    vi.stubEnv("CRON_SECRET", "cron-test");
    vi.stubEnv("PUSHOVER_APP_TOKEN", "fake-app-token");
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "");
    vi.stubGlobal("fetch", fetchMock.mockImplementation(async () => Response.json({ status: 1 })));
  });

  afterEach(() => {
    vi.useRealTimers();
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("counts current compartment, kit, and locked crew checkoffs without archives", async () => {
    const from = mockDatabase({
      units: [
        unit("EC1"), unit("EC2"), unit("EC3"),
        unit("Out", 5, { status: "out_of_service" }), unit("Deleted", 5, { deleted_at: shiftDate }),
      ],
      compartment_checks: [
        check("EC1", { compartment_id: "EC1-compartment-0" }),
        check("EC1", { unit_kit_id: "EC1-kit" }),
        check("EC1", { status: "in_progress" }),
        check("EC1", { shift_date: "2026-07-09" }),
        check("EC1", { shift_period: "am" }),
      ],
      daily_unit_crews: [crew("EC1"), crew("EC2", { provider_names: "   " }), crew("EC3", { locked: false })],
      admin_users: [recipient("initial")],
    });

    const response = await GET(request());
    expect(await response.json()).toMatchObject({ shiftDate, incompleteCount: 3, successCount: 1 });
    expect(from).not.toHaveBeenCalledWith("shift_archives");
    expect(deliveredPayload().message).toContain("50% (3 of 6 checks)");
    expect(await getAllUnits(shiftDate)).toEqual([
      { unitName: "EC1", completedCompartments: 3, totalCompartments: 6, completionPercentage: 50 },
      { unitName: "EC2", completedCompartments: 0, totalCompartments: 6, completionPercentage: 0 },
      { unitName: "EC3", completedCompartments: 0, totalCompartments: 6, completionPercentage: 0 },
    ]);
  });

  it("uses eligible progress after return and omits units with no required checks", async () => {
    mockDatabase({
      units: [unit("Returned"), unit("OptionalOnly"), unit("Out", 5, { status: "out_of_service" })],
      compartment_checks: [...completedChecks("Returned", 5), ...completedChecks("OptionalOnly", 5), check("Out")],
      daily_unit_crews: [crew("Returned"), crew("OptionalOnly")],
      daily_checkoff_unit_progress: [
        { unit_id: "Returned", shift_date: shiftDate, shift_period: "daily", required_actions: 2, completed_actions: 1 },
        { unit_id: "OptionalOnly", shift_date: shiftDate, shift_period: "daily", required_actions: 0, completed_actions: 0 },
      ],
      admin_users: [recipient("initial")],
    });

    const response = await GET(request());
    expect(await response.json()).toMatchObject({ incompleteCount: 1 });
    expect(await getAllUnits(shiftDate)).toEqual([
      { unitName: "Returned", completedCompartments: 1, totalCompartments: 2, completionPercentage: 50 },
    ]);
    expect(deliveredPayload().message).toContain("50% (1 of 2 checks)");
  });

  it("logs a failed progress read and sends nothing", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockDatabase({ units: [unit("EC1")], compartment_checks: [], daily_unit_crews: [] }, "daily_unit_crews");

    const response = await GET(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Cannot load progress" });
    expect(logSystemEvent).toHaveBeenCalledWith(expect.objectContaining({ result: "failure" }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("allows one dispatch when deliveries for the same slot arrive concurrently", async () => {
    mockDatabase({
      units: [unit("EC1")], compartment_checks: [], daily_unit_crews: [], admin_users: [recipient("chief")],
    });

    const responses = await Promise.all([
      GET(request("initial", initialTime, { "ce-id": "execution-first" })),
      GET(request("initial", initialTime, { "ce-id": "execution-second" })),
    ]);
    const outcomes = await Promise.all(responses.map((response) => response.json()));
    expect(outcomes).toEqual(expect.arrayContaining([
      expect.objectContaining({ status: "sent", successCount: 1 }),
      { status: "skipped", reason: "duplicate_dispatch" },
    ]));
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(logSystemEvent).toHaveBeenCalledWith(expect.objectContaining({
      action: "missed_checkoff.missed_checkoff.sent",
      metadata: expect.objectContaining({ alertType: "missed_checkoff", scheduledAt: new Date(initialTime).toISOString() }),
    }));
    expect(logSystemEvent).toHaveBeenCalledWith(expect.objectContaining({
      metadata: expect.objectContaining({ reason: "duplicate_dispatch" }),
    }));
  });

  it("fails closed when the dispatch claim cannot be recorded", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockDatabase({
      units: [unit("EC1")], compartment_checks: [], daily_unit_crews: [], admin_users: [recipient("chief")],
    }, "pushover_alert_runs");

    const response = await GET(request());
    expect(response.status).toBe(500);
    expect(await response.json()).toEqual({ error: "Could not claim Pushover dispatch: Database unavailable" });
    expect(logSystemEvent).toHaveBeenCalledWith(expect.objectContaining({
      result: "failure",
      metadata: expect.objectContaining({ alertType: "missed_checkoff", shiftDate }),
    }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("does not replay a partially successful dispatch", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    mockDatabase({
      units: [unit("EC1")], compartment_checks: [], daily_unit_crews: [], admin_users: [recipient("chief"), recipient("captain")],
    });
    fetchMock.mockResolvedValueOnce(Response.json({ status: 1 }));
    fetchMock.mockRejectedValueOnce(new Error("Delivery outcome unknown"));

    const first = await GET(request());
    expect(await first.json()).toMatchObject({ status: "sent", successCount: 1, failCount: 1 });
    const duplicate = await GET(request());
    expect(await duplicate.json()).toEqual({ status: "skipped", reason: "duplicate_dispatch" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("keeps exactly 85% incomplete and recalculates after crew and equipment checkoffs", async () => {
    const checks = [...completedChecks("EC1", 17), ...completedChecks("EC2", 6), ...completedChecks("EC3", 7)];
    const crews = [crew("EC2", { locked: false })];
    mockDatabase({
      units: [unit("EC1", 19), unit("EC2", 7), unit("EC3", 7)],
      compartment_checks: checks,
      daily_unit_crews: crews,
      admin_users: [recipient("chief")],
    });

    const initial = await GET(request());
    expect(await initial.json()).toMatchObject({ incompleteCount: 2, successCount: 1 });
    expect(deliveredPayload().message).toContain("85% (17 of 20 checks)");
    expect(deliveredPayload().message).toContain("75% (6 of 8 checks)");
    expect(deliveredPayload().message).not.toContain("EC3");

    crews[0].locked = true;
    vi.setSystemTime(new Date(followUpTime));
    const followUp = await GET(request("follow-up"));
    expect(await followUp.json()).toMatchObject({ incompleteCount: 1, successCount: 1 });
    expect(deliveredPayload(1).title).toBe("Fleet follow-up: 1 unit still incomplete (of 3)");
    expect(deliveredPayload(1).message).toContain("EC1");
    expect(deliveredPayload(1).message).not.toContain("EC2");

    checks.push(check("EC1", { unit_kit_id: "EC1-kit" }));
    const allComplete = await GET(request("follow-up"));
    expect(await allComplete.json()).toEqual({ status: "skipped", reason: "all_units_complete" });
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it("sends no reminder for an empty eligible roster", async () => {
    mockDatabase({ units: [unit("Out", 5, { status: "out_of_service" })], compartment_checks: [], daily_unit_crews: [] });

    for (const [slot, time] of [["initial", initialTime], ["follow-up", followUpTime]] as const) {
      vi.setSystemTime(new Date(time));
      const response = await GET(request(slot));
      expect(await response.json()).toEqual({ status: "skipped", reason: "all_units_complete" });
    }
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("lists every incomplete unit by progress, with natural name order for ties", async () => {
    mockDatabase({
      units: [unit("EC1"), unit("EC10"), unit("EC2"), unit("EC3"), unit("EC4"), unit("EC5")],
      compartment_checks: [check("EC1"), ...completedChecks("EC5", 5)],
      daily_unit_crews: [crew("EC3"), crew("EC5")],
      admin_users: [recipient("chief")],
    });

    await GET(request());
    expect(deliveredPayload()).toMatchObject({
      title: "Fleet checkoff: 5 of 6 units incomplete",
      message: [
        "<b>EC2</b>: 0% (0 of 6 checks) - crew not confirmed",
        "<b>EC4</b>: 0% (0 of 6 checks) - crew not confirmed",
        "<b>EC10</b>: 0% (0 of 6 checks) - crew not confirmed",
        "<b>EC1</b>: 16.67% (1 of 6 checks) - crew not confirmed",
        "<b>EC3</b>: 16.67% (1 of 6 checks)",
      ].join("\n"),
    });
  });

  it("fits whole unit lines and an omission count within Pushover's message limit", async () => {
    mockDatabase({
      units: Array.from({ length: 30 }, (_, index) => unit(`EC${index + 1} ${"&".repeat(20)}`)),
      compartment_checks: [],
      daily_unit_crews: [],
      admin_users: [recipient("chief")],
    });

    await GET(request());
    const { title, message } = deliveredPayload();
    const lines = message.split("\n");
    const omitted = lines.pop();
    expect(title).toBe("Fleet checkoff: 30 of 30 units incomplete");
    expect([...message].length).toBeLessThanOrEqual(1024);
    expect(lines.length).toBeGreaterThan(0);
    expect(lines[0]).toContain("<b>EC1 &amp;");
    expect(omitted).toBe(`+${30 - lines.length} more in Fleet Dashboard`);
    expect([...message].length - omitted.length + [...lines[0]].length + 1).toBeGreaterThan(1024);
  });

  it("escapes unit names in HTML and links to the configured Fleet Dashboard", async () => {
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://fleet.example");
    mockDatabase({
      units: [unit("EC <4> & Rescue")],
      compartment_checks: [],
      daily_unit_crews: [],
      admin_users: [recipient("chief")],
    });

    await GET(request());
    const payload = deliveredPayload();
    expect(payload).toMatchObject({
      html: 1,
      url: "https://fleet.example/admin",
      url_title: "Open Fleet Dashboard",
      message: "<b>EC &lt;4&gt; &amp; Rescue</b>: 0% (0 of 6 checks) - crew not confirmed",
    });
    const preview = payload.message.replace(/<\/?b>/g, "").replace(/&lt;/g, "<").replace(/&gt;/g, ">").replace(/&amp;/g, "&");
    expect(preview).toBe("EC <4> & Rescue: 0% (0 of 6 checks) - crew not confirmed");
  });

  it("preserves the admin test notification's plain payload and quiet-hours bypass", async () => {
    vi.setSystemTime(new Date(`${shiftDate}T06:00:00Z`));
    mockDatabase({ admin_users: [{ ...recipient("chief"), id: "admin-1" }] });
    const response = await postTestNotification(new NextRequest("https://checkoff.example/api/admin/test-pushover", {
      method: "POST",
      headers: { cookie: "ec_admin_session=test", "content-type": "application/json" },
      body: JSON.stringify({ userId: "admin-1" }),
    }));

    expect(await response.json()).toMatchObject({ success: true });
    const payload = deliveredPayload();
    expect(payload).toMatchObject({
      user: "chief",
      title: "EMS Checkoff — Test Notification",
      message: expect.stringContaining('admin user "chief"'),
      priority: 0,
    });
    expect(payload).not.toHaveProperty("html");
    expect(payload).not.toHaveProperty("url");
    expect(payload).not.toHaveProperty("url_title");
  });

  it("sends each scheduled reminder only to recipients opted into that alert and shift", async () => {
    mockDatabase({
      units: [unit("EC1"), unit("EC2"), unit("Out", 5, { status: "out_of_service" })],
      compartment_checks: [...completedChecks("EC1", 5), check("EC2")],
      daily_unit_crews: [crew("EC1")],
      admin_users: [
        recipient("initial", { pushover_missed_checkoff_fup: false }),
        recipient("follow-up", { pushover_missed_checkoff: false }),
        recipient("both"),
        recipient("wrong-shift", { pushover_shift_1: false }),
        recipient("disabled", { pushover_alert_enabled: false }),
        recipient("missing", { pushover_user_key: null }),
        recipient("empty", { pushover_user_key: "" }),
      ],
    });

    const initial = await GET(request());
    expect(await initial.json()).toMatchObject({ status: "sent", incompleteCount: 1, recipientCount: 2, successCount: 2 });
    expect([deliveredPayload(0).user, deliveredPayload(1).user]).toEqual(["initial", "both"]);
    expect(deliveredPayload(0)).toMatchObject({
      title: "Fleet checkoff: 1 unit incomplete (of 2)",
      message: "<b>EC2</b>: 16.67% (1 of 6 checks) - crew not confirmed",
      url: "https://checkoff.example/admin",
    });

    vi.setSystemTime(new Date(followUpTime));
    const followUp = await GET(request("follow-up"));
    expect(await followUp.json()).toMatchObject({ status: "sent", incompleteCount: 1, recipientCount: 2, successCount: 2 });
    expect([deliveredPayload(2).user, deliveredPayload(3).user]).toEqual(["follow-up", "both"]);
    expect(deliveredPayload(2).title).toBe("Fleet follow-up: 1 unit still incomplete (of 2)");
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it.each([
    ["2026-03-07", "14:30", "18:00"],
    ["2026-03-08", "13:30", "17:00"],
    ["2026-10-31", "13:30", "17:00"],
    ["2026-11-01", "14:30", "18:00"],
  ])("uses both Eastern slots and the occurrence date on %s", async (day, initialUtc, followUpUtc) => {
    mockDatabase({
      units: [unit("EC1")],
      compartment_checks: [check("EC1", { shift_date: day })],
      daily_unit_crews: [],
      admin_users: [recipient("chief")],
    });

    for (const [slot, utc, title] of [
      ["initial", initialUtc, "Fleet checkoff"],
      ["follow-up", followUpUtc, "Fleet follow-up"],
    ] as const) {
      const scheduledAt = `${day}T${utc}:00.000Z`;
      vi.setSystemTime(new Date(Date.parse(scheduledAt) + 12 * 60 * 1000));
      const response = await GET(request(slot, scheduledAt));
      expect(await response.json()).toMatchObject({ shiftDate: day, successCount: 1 });
      expect(deliveredPayload(slot === "initial" ? 0 : 1)).toMatchObject({
        title: expect.stringContaining(title),
        message: expect.stringContaining("1 of 6 checks"),
      });
    }
  });

  it.each([
    ["13:29:59.999", false],
    ["13:30:00.000", true],
    ["13:45:00.000", true],
    ["13:45:00.001", false],
    ["17:00:00.000", false],
    ["00:00:00.000", false],
  ])("accepts an initial delivery at %s only within its own window", async (utc, accepted) => {
    vi.setSystemTime(new Date(`${shiftDate}T${utc}Z`));
    mockDatabase({ units: [], compartment_checks: [], daily_unit_crews: [] });
    const response = await GET(request());
    expect(await response.json()).toEqual({
      status: "skipped",
      reason: accepted ? "all_units_complete" : "outside_alert_windows",
    });
    if (!accepted) expect(createAdminClient).not.toHaveBeenCalled();
    if (!accepted) expect(logSystemEvent).toHaveBeenCalledWith(expect.objectContaining({
      action: "missed_checkoff.schedule.skipped",
      metadata: expect.objectContaining({ alertType: "missed_checkoff", reason: "outside_alert_windows" }),
    }));
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects missing or invalid credentials before inspecting schedule metadata", async () => {
    expect((await GET(new NextRequest(requestUrl))).status).toBe(401);
    expect((await GET(request("initial", initialTime, { authorization: "Bearer wrong" }))).status).toBe(401);
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("skips preview deployments even with valid schedule metadata and credentials", async () => {
    vi.stubEnv("VERCEL_ENV", "preview");
    const response = await GET(request());
    expect(await response.json()).toEqual({ status: "skipped", reason: "non_production" });
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });

  it("rejects missing or malformed metadata and mismatched slots", async () => {
    for (const input of [
      new NextRequest(requestUrl, { headers: { authorization: "Bearer cron-test" } }),
      request("initial", initialTime, { "ce-vssschedulename": "unknown" }),
      request("initial", "2026-02-30T14:30:00Z"),
      request("initial", "2026-07-10T13:30:00"),
      request("initial", followUpTime),
      request("follow-up", initialTime),
    ]) {
      const response = await GET(input);
      expect(await response.json()).toEqual({ status: "skipped", reason: "invalid_schedule" });
    }
    expect(createAdminClient).not.toHaveBeenCalled();
    expect(fetchMock).not.toHaveBeenCalled();
  });
});
