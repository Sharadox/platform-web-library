/**
 * The company's language (one of `company.locales`) to write in for a chosen one: the same, else its base (`en-GB` →
 * `en`), else the company's first.
 *
 * @example
 * pickCompanyLocale(["pt", "en"], "en-GB"); // "en"
 */
export function pickCompanyLocale(locales: readonly string[], chosen?: string | null): string {
  const spoken = (language: string) => locales.find((locale) => locale.toLowerCase() === language.toLowerCase());
  return (chosen && (spoken(chosen) ?? spoken(chosen.split("-")[0]!))) || locales[0]!;
}
