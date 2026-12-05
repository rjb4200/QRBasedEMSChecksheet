import { describe, expect, it } from "vitest";
import { formatCheckoffPreviousValue } from "./checkoff-previous-value";

describe("formatCheckoffPreviousValue", () => {
  it.each([
    [{ status: "OK", value: "" }, "OK"],
    [{ status: "Low", value: "85" }, "Low — 85"],
    [{ status: "Missing" }, "Missing"],
    [{ status: "Low", value: 0 }, "Low — 0"],
    [{ status: " low ", value: " 85 " }, "Low — 85"],
    [{ status: "OK", value: { nested: 85 } }, "OK"],
    [{ status: "OK", value: false }, "OK"],
    [{ status: "OK", value: Infinity }, "OK"],
    [{ value: 85 }, "Unknown — 85"],
    [{ status: { nested: "OK" }, value: "85" }, "Unknown — 85"],
    [{ status: "unrecognized", value: "85" }, "Unknown — 85"],
    [" Low ", "Low"],
    ["ok", "OK"],
    [" MISSING ", "Missing"],
  ])("formats condition %j as %s", (value, expected) => {
    expect(formatCheckoffPreviousValue("condition", value)).toBe(expected);
  });

  it.each([
    [4, "4"], [0, "0"], [2.5, "2.5"], [" 0 ", "0"], [" 4 ", "4"],
  ])("formats quantity %j as %s", (value, expected) => {
    expect(formatCheckoffPreviousValue("quantity", value)).toBe(expected);
  });

  it.each([
    [true, "Done"], [false, "Not done"], [" TRUE ", "Done"], [" false ", "Not done"],
  ])("formats checkbox %j as %s", (value, expected) => {
    expect(formatCheckoffPreviousValue("checkbox", value)).toBe(expected);
  });

  it.each(["quantity", "checkbox", "condition"] as const)("handles missing and malformed %s values", (type) => {
    for (const value of [undefined, null, "", "   ", [], ["OK"], {}, { unexpected: "OK" }, { status: {} }, NaN, Infinity, -Infinity]) {
      expect(formatCheckoffPreviousValue(type, value)).toBe("Not recorded");
    }
  });

  it.each([true, false, "garbage", "false", { value: 4 }])("rejects invalid quantity %j", (value) => {
    expect(formatCheckoffPreviousValue("quantity", value)).toBe("Not recorded");
  });

  it.each([0, 1, "0", "1", "yes", "no", "garbage", { value: true }])("rejects invalid checkbox %j", (value) => {
    expect(formatCheckoffPreviousValue("checkbox", value)).toBe("Not recorded");
  });

  it.each([0, true, false, "garbage", '{"status":"OK","value":""}', { status: "unrecognized" }])("rejects invalid condition %j", (value) => {
    expect(formatCheckoffPreviousValue("condition", value)).toBe("Not recorded");
  });

  it("does not mutate frozen previous data or serialize nested values", () => {
    const nested = Object.freeze({ rawKey: "rawValue" });
    const fixtures = [
      Object.freeze({ status: " low ", value: " 85 " }),
      Object.freeze({ status: "OK", value: nested }),
      Object.freeze({ status: nested, value: nested }),
      Object.freeze([nested]),
    ];
    expect(fixtures.map((value) => formatCheckoffPreviousValue("condition", value)))
      .toEqual(["Low — 85", "OK", "Not recorded", "Not recorded"]);
    expect(fixtures[0]).toEqual({ status: " low ", value: " 85 " });
    expect(nested).toEqual({ rawKey: "rawValue" });
  });
});
