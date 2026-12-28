/**
 * Basis points as a percentage in a language (`2300` → `23%`, `1250` → `12,5%` in Portuguese).
 *
 * @example
 * writeDocumentPercent(5000, "pt-PT"); // "50%"
 */
export function writeDocumentPercent(basisPoints: number, locale: string): string {
  return new Intl.NumberFormat(locale, { style: "percent", maximumFractionDigits: 2 }).format(basisPoints / 10_000);
}
