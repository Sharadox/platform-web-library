/**
 * A day as documents write it (`20/01/2027` in Portugal and Britain), in the language tag given: a `yyyy-mm-dd` day
 * as it is, or an instant as the day it is in the time zone (the company's).
 *
 * @example
 * writeDocumentDate("2027-01-20", "pt-PT"); // "20/01/2027"
 * writeDocumentDate(sentAt, "en-GB", "Europe/Lisbon");
 */
export function writeDocumentDate(day: string | Date, locale: string, timeZone = "UTC"): string {
  const instant = typeof day === "string" ? new Date(`${day}T12:00:00Z`) : day;
  return new Intl.DateTimeFormat(locale, {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: typeof day === "string" ? "UTC" : timeZone,
  }).format(instant);
}
