import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { STOCK_WORDS } from "@sharadox/stock-web-library/stock-words";
import { PAYMENT_WORDS } from "@sharadox/payment-web-library/payment-words";
import { INVOICE_WORDS } from "@sharadox/invoice-web-library/invoice-words";
import { REFERRAL_WORDS } from "@sharadox/referral-web-library/referral-words";
import { SCHEDULE_WORDS } from "@sharadox/schedule-web-library/schedule-words";
import { PARTY_WORDS } from "@sharadox/party-web-library/party-words";
import { REFUSAL_WORDS } from "@sharadox/platform-web-library/refusal-words";
import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The platform's own words, in English and European Portuguese: its areas and their sections (Title Case, Portuguese
 * with its small words in lowercase), what every screen shares, and the refusals the platform itself answers. Each
 * domain library keeps its own words; nothing here names a company.
 */
export const PLATFORM_WORDS = {
  area: {
    main: { en: "Platform", pt: "Plataforma" },
    sections: { en: "On This Page", pt: "Nesta Página" },
    feed: { en: "Feed", pt: "Tarefas" },
    scan: { en: "Scan", pt: "Ler Código" },
    job: { en: "Jobs", pt: "Trabalhos" },
    client: { en: "Clients", pt: "Clientes" },
    lead: { en: "Leads", pt: "Pedidos" },
    schedule: { en: "Schedule", pt: "Agenda" },
    stock: { en: "Stock", pt: "Stock" },
    finance: { en: "Finance", pt: "Finanças" },
    report: { en: "Reports", pt: "Relatórios" },
    referral: { en: "Referrals", pt: "Recomendações" },
    configuration: { en: "Configuration", pt: "Configuração" },
    work: { en: "Your Work", pt: "O Seu Trabalho" },
    yourReferral: { en: "Your Referrals", pt: "As Suas Recomendações" },
  },
  common: {
    loading: { en: "Loading…", pt: "A carregar…" },
    done: { en: "Done.", pt: "Feito." },
    failed: { en: "That didn't work. Please try again.", pt: "Não resultou. Tente novamente." },
    notification: { en: "Notifications", pt: "Notificações" },
    dismiss: { en: "Dismiss", pt: "Fechar" },
    unreadable: {
      en: "This part isn't available to your account.",
      pt: "Esta parte não está disponível para a sua conta.",
    },
    unavailable: {
      en: "This part couldn't be loaded. Please refresh the page.",
      pt: "Não foi possível carregar esta parte. Atualize a página.",
    },
  },
  refusal: {
    operation: { en: "That isn't something the platform does.", pt: "Isso não é algo que a plataforma faça." },
    access: { en: "Please sign in again.", pt: "Inicie sessão novamente." },
    input: { en: "Something in the form isn't right.", pt: "Algo no formulário não está certo." },
    limit: { en: "Too many at once. Please narrow it down.", pt: "Demasiados de uma vez. Restrinja a procura." },
    cursor: { en: "That page is gone. Please start again.", pt: "Essa página já não existe. Comece de novo." },
    action: { en: "Your account can't do this.", pt: "A sua conta não pode fazer isto." },
    authorization: { en: "Your account can't do this.", pt: "A sua conta não pode fazer isto." },
    prohibition: { en: "Your account isn't allowed to do this.", pt: "A sua conta está impedida de fazer isto." },
    authentication: {
      en: "Please confirm it's you first, then try again.",
      pt: "Confirme primeiro que é você e tente novamente.",
    },
    scope: { en: "This isn't yours to change.", pt: "Isto não é seu para alterar." },
    "link-missing": {
      en: "This link has expired. Please sign in to see it.",
      pt: "Esta ligação expirou. Inicie sessão para a ver.",
    },
    "return-address-invalid": {
      en: "That address isn't one of ours.",
      pt: "Esse endereço não é nosso.",
    },
    "rate-limit": { en: "Too many tries. Please wait a moment.", pt: "Demasiadas tentativas. Aguarde um momento." },
    bot: {
      en: "We couldn't tell this was you. Please reload the page and try again.",
      pt: "Não conseguimos confirmar que foi você. Recarregue a página e tente novamente.",
    },
    "address-missing": {
      en: "This job has no address yet: add the client's address to it first.",
      pt: "Este trabalho ainda não tem morada: adicione-lhe primeiro a morada do cliente.",
    },
    "task-appointment-exists": {
      en: "This visit is already booked: change or cancel its appointment instead.",
      pt: "Esta visita já está marcada: altere ou cancele a marcação.",
    },
    "terms-version-missing": {
      en: "The company's terms aren't ready in this client's language yet, so the quotation can't be sent. Please try again after the next update, or ask the administrator.",
      pt: "Os termos da empresa ainda não estão prontos na língua deste cliente, por isso o orçamento não pode ser enviado. Tente depois da próxima atualização ou fale com o administrador.",
    },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;

/** Every refusal table, the platform's first (then `REFUSAL_WORDS`): a reason is explained by the first that knows it. */
const REFUSALS: readonly Readonly<Record<string, PlatformText>>[] = [
  PLATFORM_WORDS.refusal,
  REFUSAL_WORDS,
  WORK_WORDS.refusal,
  STOCK_WORDS.refusal,
  PAYMENT_WORDS.refusal,
  INVOICE_WORDS.refusal,
  REFERRAL_WORDS.refusal,
  SCHEDULE_WORDS.refusal,
  PARTY_WORDS.refusal,
];

/**
 * A text in the locale.
 *
 * @example
 * say(PLATFORM_WORDS.area.job, "pt"); // "Trabalhos"
 */
export function say(text: PlatformText, locale: PlatformLocale): string {
  return text[locale];
}

/**
 * The words of a refusal's reason, the platform's own or any domain library's, else the generic "That didn't work".
 *
 * @example
 * explainPlatformRefusal({ reason: "authentication" }, "en"); // "Please confirm it's you first, then try again."
 * explainPlatformRefusal({ reason: "task-blocked" }, "en"); // work-web-library's words
 */
export function explainPlatformRefusal({ reason }: { reason: string }, locale: PlatformLocale): string {
  for (const table of REFUSALS) {
    const known = Object.hasOwn(table, reason) ? table[reason] : undefined;
    if (known) return known[locale];
  }
  return PLATFORM_WORDS.common.failed[locale];
}

/**
 * Whether a language is one the screens speak.
 *
 * @example
 * isPlatformLocale("pt"); // true
 */
export function isPlatformLocale(locale: string): locale is PlatformLocale {
  return locale === "en" || locale === "pt";
}
