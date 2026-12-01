import { createElement, type ComponentProps } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";
import { CheckoffForm } from "./checkoff-form";

vi.mock("./actions", () => ({
  saveCheckData: vi.fn(),
  submitCheckData: vi.fn(),
}));
vi.mock("@/lib/checkoff-cache", () => ({ writeCachedFormSetup: vi.fn() }));
vi.mock("@/components/unit-summary-prefetch", () => ({ prefetchUnitSummary: vi.fn() }));

const items: ComponentProps<typeof CheckoffForm>["items"] = [
  { id: "condition", sort_order: 0, input_type: "condition", par_level: null, equipment_catalog: { name: "Oxygen" } },
  { id: "quantity", sort_order: 1, input_type: "quantity", par_level: 4, equipment_catalog: { name: "Gauze" } },
  { id: "checkbox", sort_order: 2, input_type: "checkbox", par_level: null, equipment_catalog: { name: "Safety check" } },
  { id: "absent", sort_order: 3, input_type: "condition", par_level: null, equipment_catalog: { name: "New item" } },
];

function renderForm(targetType: "compartment" | "kit", previousData: Record<string, unknown>) {
  return renderToStaticMarkup(createElement(CheckoffForm, {
    unitId: "test-unit",
    compartmentId: "test-target",
    targetType,
    items,
    initialData: { condition: { status: "OK", value: "200" }, quantity: 4, checkbox: true },
    previousData,
    shiftDate: "2026-12-01",
    shiftPeriod: "daily",
    sourceName: "Test target",
  }));
}

describe("CheckoffForm previous reference", () => {
  it.each(["compartment", "kit"] as const)("renders readable %s history without changing current controls", (targetType) => {
    const markup = renderForm(targetType, {
      condition: { status: "Low", value: "85" },
      quantity: 0,
      checkbox: false,
    });
    const references = [...markup.matchAll(/<p[^>]*>(Previous:.*?)<\/p>/g)].map((match) => match[1]);
    expect(references).toEqual(["Previous: Low — 85", "Previous: 0", "Previous: Not done", "Previous: Not recorded"]);
    expect(references.join(" ")).not.toMatch(/[{}]|\[object Object\]|&quot;|status|value/);
    expect(markup).toContain('<option selected="">OK</option>');
    expect(markup).toContain('value="200"');
    expect(markup).toContain('type="checkbox" checked=""');
    expect(markup).toMatch(/text-2xl font-black">4<\/span>/);
    expect(markup).toContain(targetType === "kit" ? "Submit Kit" : "Submit Compartment");
  });

  it.each(["compartment", "kit"] as const)("uses neutral fallbacks for malformed %s history", (targetType) => {
    const markup = renderForm(targetType, {
      condition: { status: { rawKey: "OK" }, value: { rawKey: "85" } },
      quantity: [],
      checkbox: "garbage",
      absent: { status: "OK", value: "" },
    });
    const references = [...markup.matchAll(/<p[^>]*>(Previous:.*?)<\/p>/g)].map((match) => match[1]);
    expect(references).toEqual(["Previous: Not recorded", "Previous: Not recorded", "Previous: Not recorded", "Previous: OK"]);
  });

  it("retains long history text with wrapping rather than truncation", () => {
    const longValue = "reading".repeat(80);
    const markup = renderForm("compartment", { condition: { status: "Low", value: longValue } });
    expect(markup).toContain(`[overflow-wrap:anywhere]">Previous: Low — ${longValue}</p>`);
    expect(markup).not.toMatch(/truncate|line-clamp/);
  });
});
