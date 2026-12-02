import { beforeEach, describe, expect, it, vi } from "vitest";

const { cookies, deleteCookie, createClient, supabaseSignOut, redirect } = vi.hoisted(() => ({
  cookies: vi.fn(),
  deleteCookie: vi.fn(),
  createClient: vi.fn(),
  supabaseSignOut: vi.fn(),
  redirect: vi.fn(),
}));

vi.mock("next/headers", () => ({ cookies }));
vi.mock("next/navigation", () => ({ redirect }));
vi.mock("@/lib/supabase/server", () => ({ createClient }));
vi.mock("@/lib/auth/admin-session", () => ({
  ADMIN_COOKIE_NAME: "ec_admin_session",
  createAdminSessionValue: vi.fn(),
  verifyAdminCredentials: vi.fn(),
}));

import { signOut } from "./actions";

describe("browser-local admin sign out", () => {
  const redirectSignal = new Error("NEXT_REDIRECT");

  beforeEach(() => {
    vi.resetAllMocks();
    cookies.mockResolvedValue({ delete: deleteCookie });
    createClient.mockResolvedValue({ auth: { signOut: supabaseSignOut } });
    supabaseSignOut.mockResolvedValue({ error: null });
    redirect.mockImplementation(() => { throw redirectSignal; });
  });

  it("deletes the admin cookie before local cleanup and redirects to login", async () => {
    supabaseSignOut.mockImplementation(async () => {
      expect(deleteCookie).toHaveBeenCalledExactlyOnceWith("ec_admin_session");
      return { error: null };
    });

    await expect(signOut()).rejects.toBe(redirectSignal);

    expect(supabaseSignOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/login");
  });

  it.each([
    ["no accompanying session", { name: "AuthSessionMissingError", message: "Auth session missing!" }],
    ["a returned cleanup failure", { message: "Service unavailable", status: 503 }],
  ])("still ends the admin session with %s", async (_label, error) => {
    supabaseSignOut.mockResolvedValue({ error });

    await expect(signOut()).rejects.toBe(redirectSignal);

    expect(deleteCookie).toHaveBeenCalledExactlyOnceWith("ec_admin_session");
    expect(supabaseSignOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/login");
  });

  it("still redirects when cleanup throws", async () => {
    supabaseSignOut.mockRejectedValue(new Error("Network unavailable"));

    await expect(signOut()).rejects.toBe(redirectSignal);

    expect(deleteCookie).toHaveBeenCalledExactlyOnceWith("ec_admin_session");
    expect(supabaseSignOut).toHaveBeenCalledExactlyOnceWith({ scope: "local" });
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/login");
  });

  it("still redirects when the optional client cannot be created", async () => {
    createClient.mockRejectedValue(new Error("Client unavailable"));

    await expect(signOut()).rejects.toBe(redirectSignal);

    expect(deleteCookie).toHaveBeenCalledExactlyOnceWith("ec_admin_session");
    expect(supabaseSignOut).not.toHaveBeenCalled();
    expect(redirect).toHaveBeenCalledExactlyOnceWith("/login");
  });
});
