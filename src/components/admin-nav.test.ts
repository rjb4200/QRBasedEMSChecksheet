import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

const { encodeSignOut, usePathname } = vi.hoisted(() => ({
  encodeSignOut: vi.fn(() => ({
    name: "$ACTION_ID_test-sign-out",
    method: "POST",
    encType: "multipart/form-data",
    data: null,
  })),
  usePathname: vi.fn(() => "/admin"),
}));

vi.mock("next/navigation", () => ({ usePathname }));
vi.mock("@/lib/auth/actions", () => ({
  signOut: Object.assign(vi.fn(), { $$FORM_ACTION: encodeSignOut }),
}));

import { AdminNav } from "./admin-nav";

describe("admin navigation sign out", () => {
  it("renders a labeled submit button wired to the sign-out action while the menu is closed", () => {
    encodeSignOut.mockClear();
    const markup = renderToStaticMarkup(createElement(AdminNav));

    expect(encodeSignOut).toHaveBeenCalledOnce();
    expect(markup).toContain('name="$ACTION_ID_test-sign-out"');
    expect(markup).toMatch(/<form[^>]*method="POST"[^>]*>.*<button[^>]*type="submit"[^>]*>Sign Out<\/button><\/form>/);
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).not.toContain('href="/admin/units"');
    expect(markup).not.toContain("disabled");
    for (const [href, label] of [
      ["/admin", "Fleet"],
      ["/admin/archives", "Records"],
      ["/admin/issues", "Issues"],
      ["/admin/system-log", "System Log"],
    ]) {
      expect(markup).toContain(`href="${href}">${label}</a>`);
    }
  });

  it("keeps sign out visible on a nested admin page", () => {
    usePathname.mockReturnValueOnce("/admin/equipment");
    const markup = renderToStaticMarkup(createElement(AdminNav));

    expect(markup).toContain(">Sign Out</button>");
    expect(markup).toContain('aria-expanded="false"');
    expect(markup).toContain("flex flex-wrap gap-2");
    expect(markup).toContain("print:hidden");
  });
});
