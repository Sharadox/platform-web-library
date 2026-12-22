import { PAYMENT_LOCALE_TAGS } from "@sharadox/payment-web-library/payment-words";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * A month as `yyyy-mm`, `months` before the month of `today` (`yyyy-mm-dd`).
 *
 * @example
 * monthBefore("2027-01-04", 1); // "2026-12"
 */
export function monthBefore(today: string, months: number): string {
  const [year, month] = today.split("-").map(Number) as [number, number];
  const index = year * 12 + month - 1 - months;
  return `${Math.floor(index / 12)}-${String((index % 12) + 1).padStart(2, "0")}`;
}

/**
 * A month's name in the locale, Title Case.
 *
 * @example
 * monthWords("2026-12", "pt"); // "Dezembro de 2026"
 */
export function monthWords(month: string, locale: PlatformLocale): string {
  const words = new Intl.DateTimeFormat(PAYMENT_LOCALE_TAGS[locale], {
    month: "long",
    year: "numeric",
    timeZone: "UTC",
  }).format(new Date(`${month}-01T00:00:00Z`));
  return words.charAt(0).toUpperCase() + words.slice(1);
}

/**
 * A month's first and last days (`yyyy-mm-dd`), as the operations' `from` and `to` take them.
 *
 * @example
 * monthSpan("2028-02"); // { from: "2028-02-01", to: "2028-02-29" }
 */
export function monthSpan(month: string): { from: string; to: string } {
  const [year, number] = month.split("-").map(Number) as [number, number];
  const last = new Date(Date.UTC(year, number, 0)).getUTCDate();
  return { from: `${month}-01`, to: `${month}-${String(last).padStart(2, "0")}` };
}

/**
 * A month select's options: today's month and the `count - 1` before it, the latest first, named in the locale.
 *
 * @example
 * monthOptions("2027-01-04", 2, "en"); // [{ value: "2027-01", label: "January 2027" }, { value: "2026-12", … }]
 */
export function monthOptions(today: string, count: number, locale: PlatformLocale) {
  return Array.from({ length: count }, (_, index) => {
    const value = monthBefore(today, index);
    return { value, label: monthWords(value, locale) };
  });
}
