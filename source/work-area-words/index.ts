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
    file: { en: "Files", pt: "Ficheiros" },
    oneQuotation: { en: "Quotation", pt: "Orçamento" },
    onePayment: { en: "Payment", pt: "Pagamento" },
    oneApproval: { en: "Approval", pt: "Aprovação" },
    visit: { en: "Visit", pt: "Visita" },
    visits: { en: "Visits", pt: "Visitas" },
  },
  description: {
    status: {
      en: "How the job is going, step by step.",
      pt: "Como está o trabalho, passo a passo.",
    },
    toDo: {
      en: "What is waiting for you: quotations to answer, payments due, choices to approve and visit times to choose.",
      pt: "O que está à sua espera: orçamentos para responder, pagamentos a fazer, escolhas para aprovar e horas de visita para escolher.",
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
      en: "What you have paid for this job and what is still to pay.",
      pt: "O que já pagou por este trabalho e o que ainda falta pagar.",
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
    approvalFile: {
      en: "Photos and documents for this approval. Add yours (a room, a fabric you like, a plan): we see them at once.",
      pt: "Fotografias e documentos para esta aprovação. Adicione as suas (uma divisão, um tecido de que gosta, uma planta): vemo-las de imediato.",
    },
    file: {
      en: "Photos and documents of this job. Add yours (a room, a fabric you like, a plan): we see them at once.",
      pt: "Fotografias e documentos deste trabalho. Adicione as suas (uma divisão, um tecido de que gosta, uma planta): vemo-las de imediato.",
    },
  },
  entry: {
    open: { en: "Open", pt: "Abrir" },
    review: { en: "Review", pt: "Rever" },
    pay: { en: "Pay", pt: "Pagar" },
    quotationVersion: { en: "{document} · Version {version}", pt: "{document} · Versão {version}" },
    quotationWaiting: { en: "Waiting for Your Answer", pt: "À Espera da Sua Resposta" },
    validUntil: { en: "Valid until {day}", pt: "Válido até {day}" },
    paymentDue: { en: "Due by {day}", pt: "A pagar até {day}" },
    paymentOverdue: { en: "Overdue since {day}", pt: "Em atraso desde {day}" },
    paymentPartly: { en: "Partly Paid", pt: "Pago em Parte" },
    paymentToPay: { en: "To Pay", pt: "Por Pagar" },
    paymentLate: { en: "Overdue", pt: "Em Atraso" },
    approvalWaiting: { en: "Waiting for Your Approval", pt: "À Espera da Sua Aprovação" },
    visit: { en: "Choose a Visit Time", pt: "Escolha a Hora da Visita" },
    visitWaiting: { en: "Waiting for Your Choice", pt: "À Espera da Sua Escolha" },
    visitSlots: { en: "{count} times offered", pt: "{count} horas propostas" },
    choose: { en: "Choose", pt: "Escolher" },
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
  file: {
    add: { en: "Add Files", pt: "Adicionar Ficheiros" },
    for: { en: "For", pt: "Para" },
    job: { en: "This Job", pt: "Este Trabalho" },
    hint: {
      en: "Drop photos or PDFs here, or choose them. Photos up to 25 MB, PDFs up to 20 MB.",
      pt: "Largue aqui fotografias ou PDFs, ou escolha-os. Fotografias até 25 MB, PDFs até 20 MB.",
    },
    photoHint: {
      en: "Drop photos here, or choose them. Up to 25 MB each.",
      pt: "Largue aqui fotografias, ou escolha-as. Até 25 MB cada.",
    },
    choose: { en: "Choose Files", pt: "Escolher Ficheiros" },
    close: { en: "Close", pt: "Fechar" },
    done: { en: "Uploaded.", pt: "Enviado." },
    failed: { en: "Something went wrong. Try again.", pt: "Algo correu mal. Tente de novo." },
    refusal: {
      size: {
        en: "Too large: photos up to 25 MB, PDFs up to 20 MB.",
        pt: "Demasiado grande: fotografias até 25 MB, PDFs até 20 MB.",
      },
      dimensions: {
        en: "Too large: photos up to 12,000 pixels a side.",
        pt: "Demasiado grande: fotografias até 12 000 píxeis de lado.",
      },
      type: {
        en: "Only photos (JPEG, PNG, HEIC, WebP, AVIF, GIF) and PDFs.",
        pt: "Só fotografias (JPEG, PNG, HEIC, WebP, AVIF, GIF) e PDFs.",
      },
      extension: {
        en: "This file isn't what its name says. Check it and try again.",
        pt: "Este ficheiro não é o que o nome diz. Verifique-o e tente de novo.",
      },
      mismatch: {
        en: "This file isn't what its name says. Check it and try again.",
        pt: "Este ficheiro não é o que o nome diz. Verifique-o e tente de novo.",
      },
      empty: { en: "This file is empty.", pt: "Este ficheiro está vazio." },
      name: { en: "This file's name is too long.", pt: "O nome deste ficheiro é demasiado longo." },
      unsafe: {
        en: "This file can't be accepted. Try another one.",
        pt: "Este ficheiro não pode ser aceite. Tente outro.",
      },
      polyglot: {
        en: "This file can't be accepted. Try another one.",
        pt: "Este ficheiro não pode ser aceite. Tente outro.",
      },
      corrupt: { en: "This file is damaged. Try another one.", pt: "Este ficheiro está danificado. Tente outro." },
      send: {
        en: "The file didn't reach us. Check the connection and try again.",
        pt: "O ficheiro não chegou. Verifique a ligação e tente de novo.",
      },
      "file-limit": {
        en: "This already has 50 files, the most it can have.",
        pt: "Isto já tem 50 ficheiros, o máximo que pode ter.",
      },
    },
  },
} as const satisfies Record<string, object>;

/** The Your Work page's sections, in order, for its side menu. */
export const WORK_SECTIONS: readonly PlatformPageSection[] = [
  { key: "to-do", label: WORK_AREA_WORDS.section.toDo, text: WORK_AREA_WORDS.description.toDo },
  { key: "active", label: WORK_AREA_WORDS.section.active, text: WORK_AREA_WORDS.description.active },
  { key: "past", label: WORK_AREA_WORDS.section.past, text: WORK_AREA_WORDS.description.past },
  { key: "quotation", label: WORK_AREA_WORDS.section.quotation, text: WORK_AREA_WORDS.description.quotation },
];

/** A client's job page's sections, in order, for its side menu. */
export const WORK_JOB_SECTIONS: readonly PlatformPageSection[] = [
  { key: "status", label: WORK_AREA_WORDS.section.status, text: WORK_AREA_WORDS.description.status },
  { key: "item", label: WORK_AREA_WORDS.section.item, text: WORK_AREA_WORDS.description.item },
  { key: "approval", label: WORK_AREA_WORDS.section.approval, text: WORK_AREA_WORDS.description.approval },
  { key: "payment", label: WORK_AREA_WORDS.section.payment, text: WORK_AREA_WORDS.description.payment },
  { key: "invoice", label: WORK_AREA_WORDS.section.invoice, text: WORK_AREA_WORDS.description.invoice },
  { key: "visits", label: WORK_AREA_WORDS.section.visits, text: WORK_AREA_WORDS.description.visits },
  { key: "document", label: WORK_AREA_WORDS.section.document, text: WORK_AREA_WORDS.description.document },
  { key: "file", label: WORK_AREA_WORDS.section.file, text: WORK_AREA_WORDS.description.file },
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
