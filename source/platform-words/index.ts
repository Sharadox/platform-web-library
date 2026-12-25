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
    home: { en: "Home", pt: "Início" },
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
  /** What each area is for, under its heading, for someone who has never used the platform. */
  areaText: {
    home: { en: "What needs you today, at a glance.", pt: "O que precisa de si hoje, num relance." },
    feed: {
      en: "The tasks given to you and your team, in the order to do them, with Start, Hold and Finish on each.",
      pt: "As tarefas dadas a si e à sua equipa, pela ordem de as fazer, com Começar, Pausar e Terminar em cada uma.",
    },
    scan: {
      en: "Point the camera at a label to open the item or the shelf it belongs to.",
      pt: "Aponte a câmara a uma etiqueta para abrir o artigo ou a prateleira a que pertence.",
    },
    job: {
      en: "Every piece of work for a client, from the first quotation to the delivery.",
      pt: "Cada trabalho para um cliente, do primeiro orçamento à entrega.",
    },
    client: {
      en: "The people and companies you work for, buy from, or who recommend you.",
      pt: "As pessoas e empresas para quem trabalha, a quem compra, ou que o recomendam.",
    },
    lead: {
      en: "People who asked for something and are waiting for an answer or a quotation.",
      pt: "Pessoas que pediram algo e esperam uma resposta ou um orçamento.",
    },
    schedule: {
      en: "Visits to measure, deliver and install, by day, and who goes.",
      pt: "Visitas para medir, entregar e instalar, por dia, e quem vai.",
    },
    stock: {
      en: "The materials you have, where they are, what to order and what is arriving.",
      pt: "Os materiais que tem, onde estão, o que encomendar e o que está a chegar.",
    },
    finance: {
      en: "What clients owe and paid, the invoices, and the commissions to pay.",
      pt: "O que os clientes devem e pagaram, as faturas e as comissões a pagar.",
    },
    report: {
      en: "How the business is doing: sales, profit per job and time spent.",
      pt: "Como corre o negócio: vendas, lucro por trabalho e tempo gasto.",
    },
    referral: {
      en: "The codes people share to recommend you, and what each one earned.",
      pt: "Os códigos que as pessoas partilham para o recomendar, e o que cada um ganhou.",
    },
    configuration: {
      en: "How the platform works for your company: prices, work types, taxes, people and documents.",
      pt: "Como a plataforma funciona para a sua empresa: preços, tipos de trabalho, impostos, pessoas e documentos.",
    },
    work: {
      en: "The work we are doing for you: its progress, what we need from you, and your documents.",
      pt: "O trabalho que fazemos para si: o progresso, o que precisamos de si e os seus documentos.",
    },
    yourReferral: {
      en: "Your code to recommend us, who used it, and what you earned.",
      pt: "O seu código para nos recomendar, quem o usou e o que ganhou.",
    },
  },
  menu: {
    collapse: { en: "Collapse the Menu", pt: "Recolher o Menu" },
    expand: { en: "Expand the Menu", pt: "Expandir o Menu" },
  },
  search: {
    open: { en: "Search", pt: "Procurar" },
    title: { en: "Search Everything", pt: "Procurar Tudo" },
    placeholder: { en: "A Number, a Name or an Action", pt: "Um Número, um Nome ou uma Ação" },
    close: { en: "Close", pt: "Fechar" },
    empty: { en: "Nothing Found", pt: "Nada Encontrado" },
    loading: { en: "Searching…", pt: "A procurar…" },
    results: { en: "Results", pt: "Resultados" },
    job: { en: "Job", pt: "Trabalho" },
    lead: { en: "Lead", pt: "Pedido" },
    version: { en: "Version", pt: "Versão" },
  },
  searchGroup: {
    action: { en: "Actions", pt: "Ações" },
    job: { en: "Jobs", pt: "Trabalhos" },
    party: { en: "Clients and Suppliers", pt: "Clientes e Fornecedores" },
    lead: { en: "Leads", pt: "Pedidos" },
    material: { en: "Materials", pt: "Materiais" },
    document: { en: "Documents", pt: "Documentos" },
  },
  searchAction: {
    jobAdd: { en: "Add Job", pt: "Adicionar Trabalho" },
    leadAdd: { en: "Add Lead", pt: "Adicionar Pedido" },
    clientAdd: { en: "Add Client", pt: "Adicionar Cliente" },
    visitBook: { en: "Book a Visit", pt: "Marcar Visita" },
    materialOrder: { en: "Order Material", pt: "Encomendar Material" },
    arrivalRecord: { en: "Record Arrival", pt: "Registar Chegada" },
    taskToday: { en: "Today's Tasks", pt: "Tarefas de Hoje" },
  },
  areaGroup: {
    work: { en: "Work", pt: "Trabalho" },
    client: { en: "Clients", pt: "Clientes" },
    company: { en: "Company", pt: "Empresa" },
    own: { en: "Your Space", pt: "O Seu Espaço" },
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
