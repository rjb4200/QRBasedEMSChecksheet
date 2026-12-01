type CheckoffInputType = "quantity" | "checkbox" | "condition";

const NOT_RECORDED = "Not recorded";

function readableScalar(value: unknown): string | null {
  if (typeof value === "string") return value.trim() || null;
  if (typeof value === "number" && Number.isFinite(value)) return String(value);
  return null;
}

function conditionStatus(value: unknown): string | null {
  if (typeof value !== "string") return null;
  switch (value.trim().toLowerCase()) {
    case "ok": return "OK";
    case "low": return "Low";
    case "missing": return "Missing";
    default: return null;
  }
}

/**
 * Display-only normalization: never changes saved values or current form state.
 * Legacy scalars: numeric strings for quantities, true/false strings for
 * checkboxes, and OK/Low/Missing strings for conditions (case/space insensitive).
 * Unusable data returns a neutral placeholder; partial conditions retain usable
 * status/value fields. Objects and JSON strings are never serialized or parsed.
 */
export function formatCheckoffPreviousValue(inputType: CheckoffInputType, value: unknown): string {
  if (inputType === "quantity") {
    const scalar = readableScalar(value);
    return scalar !== null && Number.isFinite(Number(scalar)) ? String(Number(scalar)) : NOT_RECORDED;
  }

  if (inputType === "checkbox") {
    const normalized = typeof value === "string" ? value.trim().toLowerCase() : value;
    if (normalized === true || normalized === "true") return "Done";
    if (normalized === false || normalized === "false") return "Not done";
    return NOT_RECORDED;
  }

  if (typeof value === "object" && value !== null && !Array.isArray(value)) {
    const condition = value as Record<string, unknown>;
    const status = conditionStatus(condition.status);
    const optionalValue = readableScalar(condition.value);
    if (optionalValue !== null) return `${status ?? "Unknown"} — ${optionalValue}`;
    return status ?? NOT_RECORDED;
  }

  return conditionStatus(value) ?? NOT_RECORDED;
}
