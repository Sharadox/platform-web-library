import { LEAD_WORDS } from "@sharadox/lead-web-library/lead-words";
import { PARTY_WORDS } from "@sharadox/party-web-library/party-words";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import type { LeadWords } from "@sharadox/lead-web-library/lead-words/type";
import type { ScreenSection } from "@sharadox/platform-web-library/client-words/type";
import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The Leads area's own words, in English and European Portuguese: what Make a Quotation needs beyond the lead
 * library's words (which the area reuses for everything else).
 *
 * @example
 * LEAD_AREA_WORDS.refusal["lead-party-missing"].en;
 */
export const LEAD_AREA_WORDS = {
  refusal: {
    "lead-party-missing": {
      en: "This lead has no client yet: choose one or add one first.",
      pt: "Este pedido ainda não tem cliente: escolha ou adicione um primeiro.",
    },
  },
  client: {
    title: { en: "Choose the Client", pt: "Escolher o Cliente" },
    text: {
      en: "No client has this lead's Email yet: choose one, or add the person as a new client.",
      pt: "Nenhum cliente tem ainda o Email deste pedido: escolha um, ou adicione a pessoa como novo cliente.",
    },
    search: { en: "Search", pt: "Pesquisar" },
    searchHint: { en: "A name, an email or a tax number.", pt: "Um nome, um email ou um NIF." },
    choose: { en: "Choose", pt: "Escolher" },
    none: { en: "No client found.", pt: "Nenhum cliente encontrado." },
    add: { en: "New Client", pt: "Novo Cliente" },
    name: { en: "Name", pt: "Nome" },
    email: { en: "Email", pt: "Email" },
    addButton: { en: "Add Client", pt: "Adicionar Cliente" },
    cancel: { en: "Cancel", pt: "Cancelar" },
    close: { en: "Close", pt: "Fechar" },
  },
  quotation: {
    title: { en: "Quotation for {name}", pt: "Orçamento para {name}" },
    made: { en: "Job {number} is ready for its quotation.", pt: "O trabalho {number} está pronto para o orçamento." },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;

/** The lead library's states, as the area's sections. */
const STATES = ["new", "following-up", "quoted", "lost"] as const;

/**
 * The Leads area's sections (`/<locale>/lead`): its four states, for its side menu.
 *
 * @example
 * saySections(LEAD_SECTIONS, "en"); // [{ key: "new", label: "New" }, …]
 */
export const LEAD_SECTIONS: readonly ScreenSection[] = STATES.map((state) => ({
  key: state,
  label: { en: LEAD_WORDS.en.states[state], pt: LEAD_WORDS.pt.states[state] },
  text: { en: LEAD_WORDS.en.stateTexts[state], pt: LEAD_WORDS.pt.stateTexts[state] },
}));

/** Every refusal table the lead screens may meet, in one locale. */
function refusalsIn(locale: PlatformLocale): Record<string, string> {
  const tables: readonly Readonly<Record<string, PlatformText>>[] = [
    WORK_WORDS.refusal,
    PARTY_WORDS.refusal,
    PLATFORM_WORDS.refusal,
    LEAD_AREA_WORDS.refusal,
  ];
  const said: Record<string, string> = {};
  for (const table of tables) for (const [reason, text] of Object.entries(table)) said[reason] = text[locale];
  return said;
}

/**
 * The lead library's words in the locale, its refusals joined by the platform's, the party and work libraries' and
 * the area's own (a lead quoted without a client, an Authentication to confirm), so its sections explain them.
 *
 * @example
 * <LeadSection words={leadScreenWords("pt")} … />
 */
export function leadScreenWords(locale: PlatformLocale): LeadWords {
  const words = LEAD_WORDS[locale];
  return { ...words, refusals: { ...refusalsIn(locale), ...words.refusals } };
}
