import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it, vi } from "vitest";

vi.mock("next/link", async () => {
  const React = await import("react");
  return {
    default: ({ children, ...props }: { children: React.ReactNode }) =>
      React.createElement("a", props, children),
  };
});

import { FleetMatrix } from "@/components/fleet-matrix";

function makeUnit(overrides: Record<string, unknown> = {}) {
  return {
    id: "u1",
    name: "EC1",
    unit_kind: "EC",
    status: "in_service",
    total: 5,
    completed: 5,
    inProgress: 0,
    percentage: 100,
    exceptionCount: 0,
    hasComments: false,
    crewComplete: true,
    ...overrides,
  };
}

describe("FleetMatrix last complete indicator", () => {
  it("shows Today for zero days", () => {
    const markup = renderToStaticMarkup(createElement(FleetMatrix, { units: [makeUnit({ lastCompleteDays: 0 })] }));
    expect(markup).toContain("Last complete: Today");
  });

  it("shows N days ago", () => {
    const markup = renderToStaticMarkup(createElement(FleetMatrix, { units: [makeUnit({ lastCompleteDays: 2 })] }));
    expect(markup).toContain("Last complete: 2 days ago");
  });

  it("shows a dash when no qualifying day exists", () => {
    const markup = renderToStaticMarkup(createElement(FleetMatrix, { units: [makeUnit({ lastCompleteDays: null })] }));
    expect(markup).toContain("Last complete: —");
  });

  it("still shows the indicator for an out-of-service unit", () => {
    const markup = renderToStaticMarkup(createElement(FleetMatrix, { units: [makeUnit({ status: "out_of_service", lastCompleteDays: 3 })] }));
    expect(markup).toContain("Last complete: 3 days ago");
  });
});
