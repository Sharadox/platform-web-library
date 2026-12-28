/**
 * A value as the API's JSON would carry it: every `Date` in it, however deep, becomes its ISO text, so an operation's
 * input reads the same from a screen's server action (which hands over the browser's Dates as they are) as from an
 * agent's request. Anything else stays as it is.
 *
 * @example
 * writeDateTexts({ slots: [{ startsAt: new Date("2027-03-01T09:00:00Z") }] });
 * // { slots: [{ startsAt: "2027-03-01T09:00:00.000Z" }] }
 */
export function writeDateTexts(value: unknown): unknown {
  if (value instanceof Date) return value.toISOString();
  if (Array.isArray(value)) return value.map(writeDateTexts);
  if (value === null || typeof value !== "object") return value;
  return Object.fromEntries(Object.entries(value).map(([key, inner]) => [key, writeDateTexts(inner)]));
}
