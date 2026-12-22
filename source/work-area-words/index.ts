import type { PlatformPageSection } from "@sharadox/platform-web-library/platform-page-section/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The client's own pages' words (Your Work, one job, a quotation, a payment, an approval, a visit and the signed-out
 * welcome), in plain, friendly English and European Portuguese: Title Case for labels (Portuguese with its small words
 * in lowercase), sentences for what they explain. The work, payment, invoice and schedule libraries' screens bring
 * their own words; these are only what the platform's client pages add.
 */
export const WORK_AREA_WORDS = {
  section: {
    toDo: { en: "To Do", pt: "Por Fazer" },
    active: { en: "Active Jobs", pt: "Trabalhos em Curso" },
    past: { en: "Past Jobs", pt: "Trabalhos Anteriores" },
    quotation: { en: "Quotations", pt: "Orçamentos" },
    status: { en: "Status", pt: "Estado" },
    item: { en: "Pieces", pt: "Peças" },
    approval: { en: "Approvals", pt: "Aprovações" },
    payment: { en: "Payments", pt: "Pagamentos" },
    invoice: { en: "Invoices", pt: "Faturas" },
    document: { en: "Documents", pt: "Documentos" },
    oneQuotation: { en: "Quotation", pt: "Orçamento" },
    onePayment: { en: "Payment", pt: "Pagamento" },
    oneApproval: { en: "Approval", pt: "Aprovação" },
    visit: { en: "Visit", pt: "Visita" },
    visits: { en: "Visits", pt: "Visitas" },
  },
  description: {
    toDo: {
      en: "What is waiting for you: quotations to answer, payments due and choices to approve.",
      pt: "O que está à sua espera: orçamentos para responder, pagamentos a fazer e escolhas para aprovar.",
    },
    active: {
      en: "The work we are doing for you now.",
      pt: "O trabalho que estamos a fazer para si agora.",
    },
    past: {
      en: "Work that is finished or was canceled.",
      pt: "Trabalho terminado ou cancelado.",
    },
    quotation: {
      en: "Every quotation we sent you, newest first.",
      pt: "Todos os orçamentos que lhe enviámos, os mais recentes primeiro.",
    },
    item: {
      en: "Each piece, what is done and what is still to do.",
      pt: "Cada peça, o que está feito e o que ainda falta fazer.",
    },
    approval: {
      en: "Fabrics, samples and changes we asked you to approve.",
      pt: "Tecidos, amostras e alterações que lhe pedimos para aprovar.",
    },
    payment: {
      en: "What you have paid and what is still to pay, across all your work with us.",
      pt: "O que já pagou e o que ainda falta pagar, em todo o seu trabalho connosco.",
    },
    invoice: {
      en: "Your invoices and receipts, to download.",
      pt: "As suas faturas e recibos, para descarregar.",
    },
    visits: {
      en: "Our visits for this job: to measure, collect, deliver or install, and the times to choose.",
      pt: "As nossas visitas para este trabalho: para medir, recolher, entregar ou instalar, e as horas para escolher.",
    },
    document: {
      en: "The quotations of this job and the terms you accepted.",
      pt: "Os orçamentos deste trabalho e as condições que aceitou.",
    },
  },
  entry: {
    open: { en: "Open", pt: "Abrir" },
    review: { en: "Review", pt: "Rever" },
    pay: { en: "Pay", pt: "Pagar" },
    quotation: { en: "Quotation {number}", pt: "Orçamento {number}" },
    quotationVersion: { en: "Quotation {number} · Version {version}", pt: "Orçamento {number} · Versão {version}" },
    quotationWaiting: { en: "Waiting for Your Answer", pt: "À Espera da Sua Resposta" },
    validUntil: { en: "Valid until {day}", pt: "Válido até {day}" },
    payment: { en: "Payment {number}", pt: "Pagamento {number}" },
    paymentDue: { en: "Due by {day}", pt: "A pagar até {day}" },
    paymentOverdue: { en: "Overdue since {day}", pt: "Em atraso desde {day}" },
    paymentPartly: { en: "Partly Paid", pt: "Pago em Parte" },
    paymentToPay: { en: "To Pay", pt: "Por Pagar" },
    paymentLate: { en: "Overdue", pt: "Em Atraso" },
    approvalWaiting: { en: "Waiting for Your Approval", pt: "À Espera da Sua Aprovação" },
    job: { en: "Job {number} · {title}", pt: "Trabalho {number} · {title}" },
    jobStarted: { en: "Started {day}", pt: "Começado a {day}" },
    jobEstimate: { en: "Estimated finish {day}", pt: "Fim previsto a {day}" },
    jobCreated: { en: "Asked for on {day}", pt: "Pedido a {day}" },
    terms: { en: "Terms and Conditions", pt: "Termos e Condições" },
    termsDetail: { en: "The version you accepted", pt: "A versão que aceitou" },
    pdf: { en: "Download PDF", pt: "Descarregar PDF" },
  },
  empty: {
    toDo: { en: "Nothing to Do", pt: "Nada por Fazer" },
    toDoText: {
      en: "When we send you a quotation, a payment request or something to approve, it shows here.",
      pt: "Quando lhe enviarmos um orçamento, um pedido de pagamento ou algo para aprovar, aparece aqui.",
    },
    active: { en: "No Work Yet", pt: "Ainda Sem Trabalhos" },
    activeText: {
      en: "Once you accept a quotation, its work shows here. Expected to see something? Ask us to link your account to your details.",
      pt: "Quando aceitar um orçamento, o trabalho aparece aqui. Esperava ver algo? Peça-nos para ligar a sua conta aos seus dados.",
    },
    past: { en: "No Past Jobs", pt: "Sem Trabalhos Anteriores" },
    pastText: {
      en: "Finished work stays here, with its documents.",
      pt: "O trabalho terminado fica aqui, com os seus documentos.",
    },
    quotation: { en: "No Quotations Yet", pt: "Ainda Sem Orçamentos" },
    quotationText: {
      en: "Quotations we send to the email of this account show here.",
      pt: "Os orçamentos que enviarmos para o email desta conta aparecem aqui.",
    },
    item: { en: "No Pieces Yet", pt: "Ainda Sem Peças" },
    itemText: { en: "The pieces of this job show here.", pt: "As peças deste trabalho aparecem aqui." },
    approval: { en: "Nothing to Approve", pt: "Nada para Aprovar" },
    approvalText: {
      en: "When we need your choice (a fabric, a sample, a change), it shows here.",
      pt: "Quando precisarmos da sua escolha (um tecido, uma amostra, uma alteração), aparece aqui.",
    },
    payment: { en: "No Payments Yet", pt: "Ainda Sem Pagamentos" },
    paymentText: {
      en: "Payment requests show here once we send them.",
      pt: "Os pedidos de pagamento aparecem aqui quando os enviarmos.",
    },
    invoice: { en: "No Invoices Yet", pt: "Ainda Sem Faturas" },
    invoiceText: {
      en: "Each payment you make gets its invoice here.",
      pt: "Cada pagamento que fizer tem aqui a sua fatura.",
    },
    visits: { en: "No Visits Yet", pt: "Ainda Sem Visitas" },
    visitsText: {
      en: "When we need to come to you, the visit shows here.",
      pt: "Quando precisarmos de ir até si, a visita aparece aqui.",
    },
    visitChoose: { en: "Choose a Time", pt: "Escolher a Hora" },
    document: { en: "No Documents Yet", pt: "Ainda Sem Documentos" },
    documentText: {
      en: "The quotations of this job show here.",
      pt: "Os orçamentos deste trabalho aparecem aqui.",
    },
  },
  status: {
    state: { en: "State", pt: "Estado" },
    start: { en: "Start", pt: "Início" },
    estimate: { en: "Estimated Finish", pt: "Fim Previsto" },
    estimateUnknown: { en: "We'll Tell You Soon", pt: "Diremos em Breve" },
    progress: { en: "Tasks Done", pt: "Tarefas Feitas" },
    progressValue: { en: "{done} of {all}", pt: "{done} de {all}" },
    noTasks: {
      en: "The tasks are planned once the quotation is accepted.",
      pt: "As tarefas são planeadas quando o orçamento for aceite.",
    },
  },
  item: {
    quantity: { en: "Quantity", pt: "Quantidade" },
    tasks: { en: "Steps in Order", pt: "Passos por Ordem" },
    step: { en: "Step {number}", pt: "Passo {number}" },
    waits: { en: "What It Waits For", pt: "Do Que Está à Espera" },
  },
  gate: {
    signIn: { en: "Sign In", pt: "Iniciar Sessão" },
    signInTitle: { en: "Sign In to Continue", pt: "Inicie Sessão para Continuar" },
    signInText: {
      en: "To see this and answer it, sign in with the email we sent it to. It only takes a code.",
      pt: "Para ver e responder, inicie sessão com o email para onde o enviámos. Basta um código.",
    },
    notYours: { en: "This Isn't on Your Account", pt: "Isto Não Está na Sua Conta" },
    notYoursText: {
      en: "Sign in with the email we sent it to, or ask us to link your account to your details.",
      pt: "Inicie sessão com o email para onde o enviámos, ou peça-nos para ligar a sua conta aos seus dados.",
    },
    missing: { en: "Nothing Here", pt: "Nada Aqui" },
    missingText: {
      en: "This was removed or replaced. Your latest documents are in Your Work.",
      pt: "Isto foi removido ou substituído. Os seus documentos mais recentes estão em O Seu Trabalho.",
    },
  },
  welcome: {
    title: { en: "Follow Your Work With Us", pt: "Acompanhe o Seu Trabalho Connosco" },
    text: {
      en: "Everything about the work we do for you, in one place, from your phone or computer.",
      pt: "Tudo sobre o trabalho que fazemos para si, num só lugar, no telemóvel ou no computador.",
    },
    points: {
      en: [
        "Read and accept your quotations.",
        "Pay safely online.",
        "Approve fabrics, samples and changes.",
        "Choose the time of our visits.",
        "See how each piece is coming along, and download your invoices.",
      ],
      pt: [
        "Leia e aceite os seus orçamentos.",
        "Pague em segurança, online.",
        "Aprove tecidos, amostras e alterações.",
        "Escolha a hora das nossas visitas.",
        "Veja como está cada peça e descarregue as suas faturas.",
      ],
    },
    signInText: {
      en: "Sign in with the email we write to you at. New here? Signing in creates your account.",
      pt: "Inicie sessão com o email para onde lhe escrevemos. É a primeira vez? Ao iniciar sessão cria a sua conta.",
    },
  },
  visit: {
    title: { en: "Your Visit", pt: "A Sua Visita" },
  },
} as const satisfies Record<string, object>;

/** The Your Work page's sections, in order, for its side menu. */
export const WORK_SECTIONS: readonly PlatformPageSection[] = [
  { key: "to-do", label: WORK_AREA_WORDS.section.toDo },
  { key: "active", label: WORK_AREA_WORDS.section.active },
  { key: "past", label: WORK_AREA_WORDS.section.past },
  { key: "quotation", label: WORK_AREA_WORDS.section.quotation },
];

/** A client's job page's sections, in order, for its side menu. */
export const WORK_JOB_SECTIONS: readonly PlatformPageSection[] = [
  { key: "status", label: WORK_AREA_WORDS.section.status },
  { key: "item", label: WORK_AREA_WORDS.section.item },
  { key: "approval", label: WORK_AREA_WORDS.section.approval },
  { key: "payment", label: WORK_AREA_WORDS.section.payment },
  { key: "invoice", label: WORK_AREA_WORDS.section.invoice },
  { key: "visits", label: WORK_AREA_WORDS.section.visits },
  { key: "document", label: WORK_AREA_WORDS.section.document },
];

/**
 * A section's title from a sections list, in the locale.
 *
 * @example
 * sectionTitle(WORK_SECTIONS, "to-do", "pt"); // "Por Fazer"
 */
export function sectionTitle(
  sections: readonly PlatformPageSection[],
  key: string,
  locale: keyof PlatformText,
): string {
  return sections.find((section) => section.key === key)!.label[locale];
}
