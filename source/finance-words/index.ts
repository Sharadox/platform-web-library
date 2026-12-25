import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The Finance area's own words, in English and European Portuguese (Title Case for labels, Portuguese with its small
 * words in lowercase): its sections and what they say beyond payment-web-library's and invoice-web-library's words,
 * which the sections reuse.
 */
export const FINANCE_WORDS = {
  section: {
    owed: { en: "Owed", pt: "Em Dívida" },
    received: { en: "Received", pt: "Recebido" },
    toInvoice: { en: "To Invoice", pt: "Por Faturar" },
    invoice: { en: "Invoices", pt: "Faturas" },
    refund: { en: "Refunds and Disputes", pt: "Reembolsos e Contestações" },
    export: { en: "Exports", pt: "Exportações" },
  },
  description: {
    invoice: {
      en: "Every invoice and receipt issued, the latest first.",
      pt: "Todas as faturas e recibos emitidos, os mais recentes primeiro.",
    },
    refund: {
      en: "Give money back for a payment, all or part of it, or record that a client disputed it.",
      pt: "Devolva dinheiro de um pagamento, no todo ou em parte, ou registe que um cliente o contestou.",
    },
    owed: {
      en: "Requests sent and not fully paid yet, overdue first.",
      pt: "Pedidos enviados e ainda não pagos por inteiro, os em atraso primeiro.",
    },
    received: {
      en: "Money received, the latest first. A refund asks you to confirm it's you.",
      pt: "Dinheiro recebido, o mais recente primeiro. Um reembolso pede que confirme que é você.",
    },
    toInvoice: {
      en: "Documents waiting to be issued by the invoicing program; failed ones are tried again every hour. Those made in your own invoicing program wait to be recorded here.",
      pt: "Documentos à espera de serem emitidos pelo programa de faturação; os que falharam são tentados de novo a cada hora. Os feitos no seu programa de faturação esperam ser registados aqui.",
    },
    export: {
      en: "A month's documents and payments for the accountant.",
      pt: "Os documentos e pagamentos de um mês para o contabilista.",
    },
  },
  owed: {
    none: { en: "Nothing Owed", pt: "Nada em Dívida" },
    noneText: {
      en: "Requests show here once sent and until they are paid.",
      pt: "Os pedidos aparecem aqui depois de enviados e até serem pagos.",
    },
  },
  received: {
    choosePayer: { en: "Choose who paid.", pt: "Escolha quem pagou." },
  },
  toInvoice: {
    record: { en: "Documents To Record", pt: "Documentos por Registar" },
    recordButton: { en: "Record", pt: "Registar" },
    close: { en: "Close", pt: "Fechar" },
    none: { en: "Nothing Waiting", pt: "Nada em Espera" },
    noneText: {
      en: "Every document has been issued.",
      pt: "Todos os documentos foram emitidos.",
    },
  },
  refund: {
    refund: { en: "Refund", pt: "Reembolso" },
    dispute: { en: "Dispute", pt: "Contestação" },
    amount: { en: "Amount", pt: "Valor" },
    payment: { en: "Of the Payment", pt: "Do Pagamento" },
    reason: { en: "Reason", pt: "Motivo" },
    day: { en: "Day", pt: "Dia" },
    none: { en: "No Refunds or Disputes", pt: "Sem Reembolsos nem Contestações" },
    noneText: {
      en: "Refunds and the disputes a payer's bank opens show here.",
      pt: "Os reembolsos e as contestações abertas pelo banco de quem pagou aparecem aqui.",
    },
    open: { en: "Open", pt: "Em Aberto" },
    won: { en: "Won", pt: "Ganha" },
    lost: { en: "Lost", pt: "Perdida" },
  },
  export: {
    title: { en: "Accountant's Exports", pt: "Exportações para o Contabilista" },
    month: { en: "Month", pt: "Mês" },
    saft: { en: "Download SAF-T", pt: "Descarregar SAF-T" },
    saftPending: {
      en: "The SAF-T file is being prepared. Please try again in a moment.",
      pt: "O ficheiro SAF-T está a ser preparado. Tente novamente daqui a pouco.",
    },
    saftEmpty: { en: "No documents that month.", pt: "Sem documentos nesse mês." },
    saftReady: { en: "SAF-T file ready.", pt: "Ficheiro SAF-T pronto." },
    saftElsewhere: {
      en: "Your invoicing program makes the SAF-T file: export it from there for the accountant.",
      pt: "O ficheiro SAF-T é feito pelo seu programa de faturação: exporte-o de lá para o contabilista.",
    },
    invoiceCsv: { en: "Download Documents (CSV)", pt: "Descarregar Documentos (CSV)" },
    paymentCsv: { en: "Download Payments (CSV)", pt: "Descarregar Pagamentos (CSV)" },
    downloaded: { en: "Downloaded.", pt: "Descarregado." },
    preparing: { en: "Preparing…", pt: "A preparar…" },
  },
  csv: {
    number: { en: "Number", pt: "Número" },
    atcud: { en: "ATCUD", pt: "ATCUD" },
    kind: { en: "Type", pt: "Tipo" },
    state: { en: "State", pt: "Estado" },
    day: { en: "Date", pt: "Data" },
    customer: { en: "Client", pt: "Cliente" },
    payer: { en: "Payer", pt: "Pagador" },
    total: { en: "Total", pt: "Total" },
    tax: { en: "VAT", pt: "IVA" },
    method: { en: "Method", pt: "Método" },
    amount: { en: "Amount", pt: "Valor" },
    refunded: { en: "Refunded", pt: "Reembolsado" },
    reference: { en: "Reference", pt: "Referência" },
    currency: { en: "Currency", pt: "Moeda" },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;
