import { beforeEach, describe, expect, it, vi } from "vitest";

const { createAdminClient, getAdminSessionPrincipal, invalidateFleetStatusCache, logSystemEvent, revalidatePath, rpc } = vi.hoisted(() => ({
  createAdminClient: vi.fn(),
  getAdminSessionPrincipal: vi.fn(),
  invalidateFleetStatusCache: vi.fn(),
  logSystemEvent: vi.fn(),
  revalidatePath: vi.fn(),
  rpc: vi.fn(),
}));

vi.mock("next/cache", () => ({ revalidatePath }));
vi.mock("next/headers", () => ({ cookies: async () => ({ get: () => ({ value: "test-session" }) }) }));
vi.mock("@/lib/auth/admin-session", () => ({ ADMIN_COOKIE_NAME: "admin-session", getAdminSessionPrincipal }));
vi.mock("@/lib/supabase/server-admin", () => ({ createAdminClient }));
vi.mock("@/lib/system-log", () => ({ logSystemEvent }));
vi.mock("@/lib/fleet", () => ({ invalidateFleetStatusCache }));

import { toggleUnitStatus } from "./actions";

describe("toggleUnitStatus", () => {
  function statusForm() {
    const formData = new FormData();
    formData.set("id", "e4e3c4f0-4e32-4a69-bdc5-3f815c4a6aa1");
    formData.set("status", "in_service");
    return formData;
  }

  beforeEach(() => {
    vi.clearAllMocks();
    getAdminSessionPrincipal.mockResolvedValue({ id: null, username: "Chief" });
    logSystemEvent.mockResolvedValue(undefined);
    const maybeSingle = vi.fn().mockResolvedValue({
      data: { name: "EC4", status: "out_of_service", oos_at: "2026-07-18T12:00:00.000Z", oos_by_name: "Chief" },
    });
    createAdminClient.mockReturnValue({
      rpc,
      from: vi.fn(() => ({
        select: vi.fn(() => ({ eq: vi.fn(() => ({ maybeSingle })) })),
      })),
    });
  });

  it("invalidates Fleet Matrix data after the status transaction succeeds", async () => {
    rpc.mockResolvedValue({ data: true, error: null });
    await toggleUnitStatus(statusForm());

    expect(rpc).toHaveBeenCalledWith("set_unit_checkoff_service_status", expect.objectContaining({
      p_unit_id: "e4e3c4f0-4e32-4a69-bdc5-3f815c4a6aa1", p_status: "in_service",
      p_actor_name: "Chief", p_shift_period: "daily",
    }));
    expect(invalidateFleetStatusCache).toHaveBeenCalledOnce();
    expect(revalidatePath).toHaveBeenCalledWith("/");
  });

  it("rejects an unauthorized request before using the privileged RPC", async () => {
    getAdminSessionPrincipal.mockResolvedValue(false);
    await expect(toggleUnitStatus(statusForm())).rejects.toThrow("Unauthorized");
    expect(rpc).not.toHaveBeenCalled();
  });

  it("does not invalidate or log a transition that failed or was retried", async () => {
    rpc.mockResolvedValueOnce({ error: { message: "write failed" } }).mockResolvedValueOnce({ data: false, error: null });
    await expect(toggleUnitStatus(statusForm())).rejects.toThrow("write failed");
    await toggleUnitStatus(statusForm());
    expect(invalidateFleetStatusCache).not.toHaveBeenCalled();
    expect(logSystemEvent).not.toHaveBeenCalled();
  });
});
