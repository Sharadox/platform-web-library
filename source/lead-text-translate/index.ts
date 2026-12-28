import type { LeadRequestNames } from "@sharadox/platform-web-library/lead-request-name-read/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The booking form's labels (its Portuguese, and their English) in each screen language, by the lowercase label. */
const LABELS: Readonly<Record<string, Readonly<Record<PlatformLocale, string>>>> = {
  name: { en: "Name", pt: "Nome" },
  organization: { en: "Organization", pt: "Organização" },
  email: { en: "Email", pt: "Email" },
  telephone: { en: "Telephone", pt: "Telefone" },
  requests: { en: "Requests", pt: "Pedidos" },
  place: { en: "Place", pt: "Local" },
  language: { en: "Language", pt: "Língua" },
};

/** Each label the form writes (in either language) to its key in `LABELS`. */
const KEYS: Readonly<Record<string, string>> = {
  ...Object.fromEntries(
    Object.entries(LABELS).flatMap(([key, words]) => [
      [words.en.toLowerCase(), key],
      [words.pt.toLowerCase(), key],
    ]),
  ),
  "e-mail": "email",
  phone: "telephone",
};

/** The visitor's language, as the form writes it (`en`, `pt`), named in each screen language. */
const LANGUAGES: Readonly<Record<string, Readonly<Record<PlatformLocale, string>>>> = {
  en: { en: "English", pt: "Inglês" },
  pt: { en: "Portuguese", pt: "Português" },
};

/** A detail line's value in the screen's language: the visitor's language named, each request named (`requests`). */
function translateValue(key: string, value: string, locale: PlatformLocale, requests: LeadRequestNames): string {
  if (key === "language") return LANGUAGES[value.trim()]?.[locale] ?? value;
  if (key !== "requests") return value;
  return value
    .split(",")
    .map((request) => requests[request.trim().toLowerCase()] ?? request.trim())
    .join(", ");
}

/**
 * A lead's text as the screens show it: the booking form's detail lines (`Nome: …`, `Pedidos: sofas, curtains`,
 * `Língua: en`, written in the staff's Portuguese) with their labels in the screen's language, the visitor's language
 * named, and each request named in it (`requests`, from `readLeadRequestNames`: by key, or by an older lead's name);
 * everything after the first empty line (the visitor's own message) and any line it doesn't know stays as it is.
 *
 * @example
 * translateLeadText("Nome: Ana\nPedidos: sofas\nLíngua: en", "en", requests); // "Name: Ana\nRequests: Sofas & Armchairs\nLanguage: English"
 */
export function translateLeadText(text: string, locale: PlatformLocale, requests: LeadRequestNames = {}): string {
  const lines = text.split("\n");
  const end = lines.indexOf("");
  const details = end === -1 ? lines.length : end;
  return lines
    .map((line, index) => {
      const found = index < details ? /^([^:]+):\s?(.*)$/.exec(line) : null;
      const key = found && KEYS[found[1]!.trim().toLowerCase()];
      if (!key) return line;
      return `${LABELS[key]![locale]}: ${translateValue(key, found[2]!, locale, requests)}`;
    })
    .join("\n");
}
