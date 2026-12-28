/** Marks are handled as whole hundredths so that half marks add up exactly. */
export type Units = number;

const PATTERN = /^\d{1,4}(\.\d{1,2})?$/;

export function toUnits(value: string): Units {
  const text = value.trim();
  if (!PATTERN.test(text)) throw new Error(`Not a valid mark: ${value}`);
  const [whole, fraction = ""] = text.split(".");
  return Number(whole) * 100 + Number(fraction.padEnd(2, "0"));
}

export function fromUnits(units: Units): string {
  const whole = Math.trunc(units / 100);
  const rest = Math.abs(units % 100);
  return rest === 0 ? String(whole) : `${whole}.${String(rest).padStart(2, "0").replace(/0$/, "")}`;
}

/** Normalises "2.50" (database) or "2.5" (form) to "2.5". */
export const formatMarks = (value: string): string => fromUnits(toUnits(value));

export const isHalfStep = (units: Units): boolean => units % 50 === 0;

export type MarkEntry = { status: "graded"; marks: string } | { status: "missing" | "absent" };

/** Reads one marks cell. Blank is missing, "AB" is absent, and "0" is a real zero. */
export function parseMarkEntry(raw: string, max: string): { entry?: MarkEntry; error?: string } {
  const text = raw.trim();
  if (text === "") return { entry: { status: "missing" } };
  if (/^ab(sent)?$/i.test(text)) return { entry: { status: "absent" } };
  if (!PATTERN.test(text)) return { error: "Enter a number, AB, or leave blank" };
  const units = toUnits(text);
  if (units > toUnits(max)) return { error: `Maximum is ${formatMarks(max)}` };
  if (!isHalfStep(units)) return { error: "Use steps of 0.5" };
  return { entry: { status: "graded", marks: fromUnits(units) } };
}
