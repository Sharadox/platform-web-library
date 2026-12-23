/**
 * The Reports area's words, each in English and Portuguese (Title Case for labels, Portuguese with its small words in
 * lowercase): its sections (`ReportPage`), the profit table (`ReportProfitTable`), the exports card (`ReportExport`)
 * and the column headers of the reports' CSV exports (`report-operation`). The payments ledger takes Finance's own
 * (`FINANCE_WORDS.csv`), so the server's export matches the screen's.
 *
 * @example
 * say(REPORT_WORDS.time.staffMember, "pt"); // "Funcionário"
 */
export const REPORT_WORDS = {
  section: {
    profit: { en: "Profit per Job", pt: "Lucro por Trabalho" },
    export: { en: "Exports", pt: "Exportações" },
  },
  description: {
    profit: {
      en: "The latest jobs' price without VAT against what their materials and labor cost.",
      pt: "O preço sem IVA dos trabalhos mais recentes face ao custo dos seus materiais e da mão de obra.",
    },
    export: {
      en: "CSV files of a month's time per person, payments and documents, and of the profit of the jobs above.",
      pt: "Ficheiros CSV do tempo por pessoa, dos pagamentos e dos documentos de um mês, e do lucro dos trabalhos acima.",
    },
  },
  table: {
    price: { en: "Price", pt: "Preço" },
    missingCost: { en: "Missing Costs", pt: "Custos em Falta" },
    missingCostText: {
      en: "Some minutes or materials have no cost yet, so the profit is higher than it will be.",
      pt: "Alguns minutos ou materiais ainda não têm custo, por isso o lucro é maior do que será.",
    },
    total: { en: "Total Profit", pt: "Lucro Total" },
    none: { en: "No Jobs Yet", pt: "Ainda sem Trabalhos" },
    noneText: {
      en: "Each job's profit shows here once there are jobs.",
      pt: "O lucro de cada trabalho aparece aqui assim que houver trabalhos.",
    },
    hidden: {
      en: "Prices aren't shown to your account.",
      pt: "Os preços não são mostrados à sua conta.",
    },
  },
  export: {
    title: { en: "Download Reports", pt: "Descarregar Relatórios" },
    month: { en: "Month", pt: "Mês" },
    time: { en: "Download Time per Person", pt: "Descarregar Tempo por Pessoa" },
    ledger: { en: "Download Payments", pt: "Descarregar Pagamentos" },
    invoice: { en: "Download Documents", pt: "Descarregar Documentos" },
    profit: { en: "Download Profit", pt: "Descarregar Lucro" },
    hidden: {
      en: "The reports hold prices, which your account can't see.",
      pt: "Os relatórios contêm preços, que a sua conta não pode ver.",
    },
  },
  time: {
    staffMember: { en: "Staff Member", pt: "Funcionário" },
    minutes: { en: "Minutes", pt: "Minutos" },
    laborMinutes: { en: "Labor Minutes", pt: "Minutos de Mão de Obra" },
    cost: { en: "Cost", pt: "Custo" },
    laborCost: { en: "Labor Cost", pt: "Custo da Mão de Obra" },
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
