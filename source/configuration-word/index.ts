import { identifierWord } from "@sharadox/interface-web-library/identifier-words";
import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";

/**
 * The words of one kind of the configuration's identifiers (`warehouse`, `team`), from `screen.words`
 * (`platform.<kind>.<identifier>`), else the identifier itself: what the domain screens take as `warehouseName` or
 * `teamLabel`.
 *
 * @example
 * configurationWord(words, "warehouse")("showroom"); // "Showroom and Office"
 */
export function configurationWord(words: IdentifierWords, kind: string): (identifier: string) => string {
  return (identifier) => identifierWord(words, identifier, `platform.${kind}`);
}
