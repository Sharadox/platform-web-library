import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The feed's and the scanner's words, and those of the shared task pieces (`TaskCard`, `TaskStrip`, `BlockerList`,
 * `MaterialLocation`, `TimerBar`), in English and European Portuguese: Title Case for labels, buttons and headings
 * (Portuguese with its small words in lowercase), sentences for the rest. A `{subject}` or `{day}` is filled in by
 * `fillText`. The work library's own words (task states, Start, Finish…) stay in `WORK_WORDS`.
 */
export const FEED_WORDS = {
  section: {
    scan: { en: "Scan a Code", pt: "Ler um Código" },
    scanned: { en: "Scanned", pt: "Lido" },
    task: { en: "Your Tasks Here", pt: "As Suas Tarefas Aqui" },
    strip: { en: "Every Task of the Item", pt: "Todas as Tarefas do Artigo" },
  },
  filter: {
    title: { en: "Filters", pt: "Filtros" },
    more: { en: "More Filters", pt: "Mais Filtros" },
    deadline: { en: "Deadline", pt: "Prazo" },
    search: { en: "Search", pt: "Procurar" },
    searchClear: { en: "Clear the Search", pt: "Limpar a Procura" },
    clear: { en: "Clear Filters", pt: "Limpar Filtros" },
    higher: { en: "Higher Priority", pt: "Prioridade Maior" },
    lower: { en: "Lower Priority", pt: "Prioridade Menor" },
    workTypes: { en: "Work Types", pt: "Tipos de Trabalho" },
    everyWorkType: { en: "Every Work Type", pt: "Todos os Tipos de Trabalho" },
    ownWorkTypes: { en: "Your Work Types", pt: "Os Seus Tipos de Trabalho" },
    showingOwn: { en: "Showing your work types: {names}.", pt: "A mostrar os seus tipos de trabalho: {names}." },
    showingChosen: { en: "Showing these work types: {names}.", pt: "A mostrar estes tipos de trabalho: {names}." },
    showingEvery: { en: "Showing every work type.", pt: "A mostrar todos os tipos de trabalho." },
    chooseDates: { en: "Choose Dates", pt: "Escolher Datas" },
    start: { en: "From", pt: "De" },
    end: { en: "To", pt: "Até" },
    previousMonth: { en: "Previous Month", pt: "Mês Anterior" },
    nextMonth: { en: "Next Month", pt: "Mês Seguinte" },
    nothing: { en: "Nothing Matches", pt: "Nada Corresponde" },
    nothingText: {
      en: "No task matches these filters. Clear some to see more.",
      pt: "Nenhuma tarefa corresponde a estes filtros. Limpe alguns para ver mais.",
    },
  },
  task: {
    priority: { en: "Priority", pt: "Prioridade" },
    materials: { en: "Materials", pt: "Materiais" },
    notes: { en: "Notes", pt: "Notas" },
    after: { en: "After {subject}", pt: "Depois de {subject}" },
    strip: { en: "Tasks in Order", pt: "Tarefas por Ordem" },
    step: { en: "Step {subject}", pt: "Passo {subject}" },
  },
  blocker: {
    dependency: {
      staff: {
        subject: { en: "Waiting for {subject}", pt: "À Espera de {subject}" },
        plain: { en: "Waiting for Another Task", pt: "À Espera de Outra Tarefa" },
      },
      client: {
        subject: { en: "Waiting for {subject}", pt: "À Espera de {subject}" },
        plain: { en: "Waiting for Earlier Work", pt: "À Espera de Trabalho Anterior" },
      },
    },
    material: {
      supplier: {
        subject: { en: "Waiting for {subject} From the Supplier", pt: "À Espera de {subject} do Fornecedor" },
        plain: { en: "Waiting for Material From the Supplier", pt: "À Espera de Material do Fornecedor" },
      },
      stock: {
        subject: { en: "Not Enough {subject} in Stock", pt: "Sem {subject} Suficiente em Stock" },
        plain: { en: "Not Enough Material in Stock", pt: "Sem Material Suficiente em Stock" },
      },
    },
    approval: {
      staff: { en: "Waiting for the Client's Approval", pt: "À Espera da Aprovação do Cliente" },
      client: { en: "Waiting for Your Approval", pt: "À Espera da Sua Aprovação" },
    },
    payment: {
      staff: { en: "Waiting for the Client's Payment", pt: "À Espera do Pagamento do Cliente" },
      client: { en: "Waiting for Your Payment", pt: "À Espera do Seu Pagamento" },
    },
    appointment: {
      staff: { en: "Waiting for a Visit to Be Booked", pt: "À Espera da Marcação da Visita" },
      client: { en: "Waiting for a Visit Date", pt: "À Espera de uma Data de Visita" },
    },
    expected: { en: "Expected {day}", pt: "Previsto para {day}" },
    list: { en: "What It Waits For", pt: "Por Que Espera" },
  },
  material: {
    arrived: { en: "Arrived", pt: "Chegou" },
    partlyArrived: { en: "Partly Arrived", pt: "Chegou em Parte" },
    pending: { en: "Not Arrived Yet", pt: "Ainda Não Chegou" },
    inStock: { en: "In Stock", pt: "Em Stock" },
    short: { en: "Not Enough in Stock", pt: "Sem Stock Suficiente" },
    expected: { en: "Expected {day}", pt: "Previsto para {day}" },
    map: { en: "Show on Map of Shelves", pt: "Mostrar no Mapa das Prateleiras" },
    nowhere: { en: "No Place Yet", pt: "Ainda sem Local" },
  },
  timer: {
    label: { en: "Running Timer", pt: "Cronómetro a Contar" },
    elapsed: { en: "Time So Far", pt: "Tempo até Agora" },
    stopping: { en: "Stopping…", pt: "A parar…" },
  },
  scan: {
    aim: { en: "Point the camera at the label's QR code.", pt: "Aponte a câmara para o código QR da etiqueta." },
    hint: {
      en: "Scan an item's label to see its tasks, or a shelf's label to see what is there.",
      pt: "Leia a etiqueta de um artigo para ver as suas tarefas, ou a de uma prateleira para ver o que lá está.",
    },
    unknown: {
      en: "That isn't one of the application's labels. Scan an item's or a shelf's label.",
      pt: "Isso não é uma etiqueta da aplicação. Leia a etiqueta de um artigo ou de uma prateleira.",
    },
    item: { en: "Item Type", pt: "Tipo de Artigo" },
    opening: { en: "Opening…", pt: "A abrir…" },
    labelCode: { en: "Label Code", pt: "Código da Etiqueta" },
    openItem: { en: "Open the Item", pt: "Abrir o Artigo" },
    openLocation: { en: "Open the Location", pt: "Abrir o Local" },
    here: { en: "What Is Here", pt: "O Que Está Aqui" },
    emptyText: { en: "Nothing is kept here yet.", pt: "Ainda nada está guardado aqui." },
    none: { en: "No Item or Location Has This Code", pt: "Nenhum Artigo ou Local Tem Este Código" },
    noneText: {
      en: "Check the code and scan or type it again.",
      pt: "Confirme o código e leia-o ou escreva-o de novo.",
    },
    again: { en: "Scan Again", pt: "Ler de Novo" },
    noTasks: { en: "Nothing for You Here", pt: "Nada para Si Aqui" },
    noTasksText: {
      en: "This item has no open task of yours.",
      pt: "Este artigo não tem nenhuma tarefa sua por fazer.",
    },
  },
} as const satisfies Record<string, object>;

/**
 * A text in the locale with its `{place}`s filled in (a place without a value stays as it is).
 *
 * @example
 * fillText(FEED_WORDS.blocker.expected, "en", { day: "4 January 2027" }); // "Expected 4 January 2027"
 */
export function fillText(text: PlatformText, locale: PlatformLocale, values: Readonly<Record<string, string>>): string {
  return text[locale].replace(/\{(\w+)\}/g, (place, name: string) => values[name] ?? place);
}
