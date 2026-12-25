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
    main: { en: "Application", pt: "Aplicação" },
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
  /** What each area is, under its title: plain words, for someone new to applications. */
  areaText: {
    home: { en: "What needs you today, at a glance.", pt: "O que precisa de si hoje, num relance." },
    feed: {
      en: "Your tasks for today and what comes next. Start, pause or finish each one as you work.",
      pt: "As suas tarefas de hoje e o que vem a seguir. Comece, pause ou termine cada uma enquanto trabalha.",
    },
    scan: {
      en: "Point the camera at a label to open the piece, the shelf or the order it belongs to.",
      pt: "Aponte a câmara para uma etiqueta para abrir a peça, a prateleira ou a encomenda a que pertence.",
    },
    job: {
      en: "Every job, from the first draft to delivery: its pieces, quotation, payments and visits.",
      pt: "Todos os trabalhos, do primeiro rascunho à entrega: as suas peças, orçamento, pagamentos e visitas.",
    },
    client: {
      en: "The people and companies you work with: clients, suppliers and those who recommend you.",
      pt: "As pessoas e empresas com quem trabalha: clientes, fornecedores e quem o recomenda.",
    },
    lead: {
      en: "People who asked about your work. Answer them, follow them up, and turn them into jobs.",
      pt: "Pessoas que perguntaram pelo seu trabalho. Responda-lhes, acompanhe-as e transforme-as em trabalhos.",
    },
    schedule: {
      en: "When and where the team goes: collections, deliveries, installations and measuring visits.",
      pt: "Quando e onde a equipa vai: recolhas, entregas, instalações e medições.",
    },
    stock: {
      en: "The materials you keep and buy: how much you have, what to order, and where it is kept.",
      pt: "Os materiais que guarda e compra: quanto tem, o que encomendar e onde está guardado.",
    },
    finance: {
      en: "Money owed and received, invoices, refunds, and the files for the accountant.",
      pt: "Dinheiro em dívida e recebido, faturas, reembolsos e os ficheiros para o contabilista.",
    },
    report: {
      en: "How the business is doing: the profit of each job, and files to download.",
      pt: "Como está o negócio: o lucro de cada trabalho, e ficheiros para descarregar.",
    },
    referral: {
      en: "People who recommend you, their codes, and the commissions they earn.",
      pt: "As pessoas que o recomendam, os seus códigos e as comissões que ganham.",
    },
    configuration: {
      en: "The settings the application works with: prices, tasks, payments, taxes, terms and the team.",
      pt: "As definições com que a aplicação trabalha: preços, tarefas, pagamentos, impostos, termos e a equipa.",
    },
    work: {
      en: "Your jobs with us: what needs your answer, how each job is going, and your documents.",
      pt: "Os seus trabalhos connosco: o que precisa da sua resposta, como está cada trabalho e os seus documentos.",
    },
    yourReferral: {
      en: "Recommend us to friends with your code, and see what you have earned.",
      pt: "Recomende-nos a amigos com o seu código, e veja o que já ganhou.",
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
    operation: { en: "That isn't something the application does.", pt: "Isso não é algo que a aplicação faça." },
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
