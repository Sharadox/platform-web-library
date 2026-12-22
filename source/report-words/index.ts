/**
 * The words of the reports' CSV exports (`report-operation`), each in English and Portuguese: their column headers.
 * The payments ledger takes Finance's own (`FINANCE_WORDS.csv`), so the server's export matches the screen's.
 *
 * @example
 * say(REPORT_WORDS.time.staffMember, "pt"); // "Funcionário"
 */
export const REPORT_WORDS = {
  time: {
    staffMember: { en: "Staff Member", pt: "Funcionário" },
    minutes: { en: "Minutes", pt: "Minutos" },
    laborMinutes: { en: "Labor Minutes", pt: "Minutos de Mão de Obra" },
    cost: { en: "Cost", pt: "Custo" },
    uncostedMinutes: { en: "Uncosted Minutes", pt: "Minutos sem Custo" },
    currency: { en: "Currency", pt: "Moeda" },
  },
  profit: {
    job: { en: "Job", pt: "Trabalho" },
    title: { en: "Title", pt: "Título" },
    net: { en: "Net", pt: "Líquido" },
    labor: { en: "Labor", pt: "Mão de Obra" },
    materials: { en: "Materials", pt: "Materiais" },
    cost: { en: "Cost", pt: "Custo" },
    profit: { en: "Profit", pt: "Lucro" },
    margin: { en: "Margin", pt: "Margem" },
    uncostedMinutes: { en: "Uncosted Minutes", pt: "Minutos sem Custo" },
    uncostedMaterials: { en: "Uncosted Materials", pt: "Materiais sem Custo" },
    currency: { en: "Currency", pt: "Moeda" },
  },
} as const;
