import type { PlatformDocuments } from "@sharadox/platform-web-library/platform-configuration/type";

/**
 * A terms version's sentences in a language, from the configuration's current terms or its earlier ones; null when
 * it has neither that version nor that language.
 *
 * @example
 * readTermsSentences(configuration.documents, quotation.terms.identifier, quotation.terms.localeIdentifier);
 */
export function readTermsSentences(
  { terms, previousTerms = [] }: Pick<PlatformDocuments, "terms" | "previousTerms">,
  version: string,
  locale: string,
): readonly string[] | null {
  const found = [terms, ...previousTerms].find((one) => one.version === version);
  return found?.texts[locale] ?? null;
}
