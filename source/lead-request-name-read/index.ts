import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { LeadRequestNames } from "@sharadox/platform-web-library/lead-request-name-read/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** Where the configuration keeps a booking request's words: `platform.lead_request.<key>`. */
const PREFIX = "platform.lead_request.";

/**
 * What a lead's requests (the booking form's choices, `Pedidos: sofas, curtains`) are called in the screen's language,
 * from the configuration's words in every locale (`platform.lead_request.<key>`): by each request's key, and by its name
 * in any language, lowercase (older leads have the Portuguese names), so `translateLeadText` names them all.
 *
 * @example
 * readLeadRequestNames(configuration.words, "en"); // { sofas: "Sofas & Armchairs", "sofás & cadeirões": "Sofas & Armchairs", … }
 */
export function readLeadRequestNames(
  words: Readonly<Record<string, IdentifierWords>>,
  locale: PlatformLocale,
): LeadRequestNames {
  const shown = words[locale] ?? {};
  const keys = Object.keys(shown).filter((identifier) => identifier.startsWith(PREFIX));
  const names: Record<string, string> = {};
  for (const identifier of keys) names[identifier.slice(PREFIX.length)] = shown[identifier]!;
  for (const each of Object.values(words))
    for (const identifier of keys) if (each[identifier]) names[each[identifier].toLowerCase()] = shown[identifier]!;
  return names;
}
