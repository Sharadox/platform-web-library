import { PARTY_WORDS } from "@sharadox/party-web-library/party-words";
import type { ScreenSection, ScreenSectionsSay } from "@sharadox/platform-web-library/client-words/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The Clients area's own words, in English and European Portuguese (Title Case for labels, Portuguese with its small
 * words in lowercase); the party library's words are reused wherever it has them.
 *
 * @example
 * CLIENT_WORDS.section.suppliers.pt; // "Fornecedores"
 */
export const CLIENT_WORDS = {
  section: {
    clients: { en: "Clients", pt: "Clientes" },
    suppliers: { en: "Suppliers", pt: "Fornecedores" },
    referrers: { en: "Referrers", pt: "Referenciadores" },
    details: PARTY_WORDS.party.details,
    account: PARTY_WORDS.field.account,
    jobs: { en: "Jobs", pt: "Trabalhos" },
    payments: { en: "Payments", pt: "Pagamentos" },
    notes: PARTY_WORDS.field.notes,
  },
  search: {
    label: { en: "Search", pt: "Procurar" },
    hint: { en: "A name, an email or a tax number.", pt: "Um nome, um email ou um NIF." },
    clear: { en: "Clear", pt: "Limpar" },
  },
  add: {
    /** Each role's Add button, and its dialog's title: the party it makes has that role. */
    client: { en: "Add Client", pt: "Adicionar Cliente" },
    supplier: { en: "Add Supplier", pt: "Adicionar Fornecedor" },
    referrer: { en: "Add Referrer", pt: "Adicionar Referenciador" },
    close: { en: "Close", pt: "Fechar" },
  },
  link: {
    title: { en: "Link an Account", pt: "Associar uma Conta" },
    open: { en: "Link Account", pt: "Associar Conta" },
    view: {
      en: "Or link one now with its Account ID, when it signs in with another email.",
      pt: "Ou associe uma já com o ID da Conta, quando entra com outro email.",
    },
    account: { en: "Account ID", pt: "ID da Conta" },
    hint: {
      en: "The Account's ID, as Account Settings shows it.",
      pt: "O ID da Conta, como as Definições da Conta o mostram.",
    },
    link: { en: "Link", pt: "Associar" },
    linked: { en: "Linked.", pt: "Associada." },
    invalid: { en: "That isn't an Account ID.", pt: "Isso não é um ID de Conta." },
  },
  job: {
    none: { en: "No Jobs Yet", pt: "Ainda sem Trabalhos" },
    noneText: {
      en: "Jobs made for this client show here.",
      pt: "Os trabalhos feitos para este cliente aparecem aqui.",
    },
    open: { en: "Open Job", pt: "Abrir Trabalho" },
    deadline: { en: "Deadline", pt: "Prazo" },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;

/**
 * The Clients area's sections (`/<locale>/client`), for its side menu.
 *
 * @example
 * platformAreas({ locale, allowed, sections: { client: saySections(CLIENT_LIST_SECTIONS, locale) } });
 */
export const CLIENT_LIST_SECTIONS: readonly ScreenSection[] = [
  { key: "clients", label: CLIENT_WORDS.section.clients },
  { key: "suppliers", label: CLIENT_WORDS.section.suppliers },
  { key: "referrers", label: CLIENT_WORDS.section.referrers },
];

/**
 * A party's page's sections (`/<locale>/client/<id>`), for its side menu.
 *
 * @example
 * saySections(CLIENT_SECTIONS, "en"); // [{ key: "details", label: "Details" }, …]
 */
export const CLIENT_SECTIONS: readonly ScreenSection[] = [
  { key: "details", label: CLIENT_WORDS.section.details },
  { key: "account", label: CLIENT_WORDS.section.account },
  { key: "jobs", label: CLIENT_WORDS.section.jobs },
  { key: "payments", label: CLIENT_WORDS.section.payments },
  { key: "notes", label: CLIENT_WORDS.section.notes },
];

/**
 * A page's sections in the reader's language, as `platformAreas({ sections })` takes them.
 *
 * @example
 * saySections(LEAD_SECTIONS, "pt"); // [{ key: "new", label: "Novos" }, …]
 */
export const saySections: ScreenSectionsSay = (sections, locale) =>
  sections.map((section) => ({ key: section.key, label: section.label[locale] }));
