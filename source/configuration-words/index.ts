import type { ScreenSection } from "@sharadox/platform-web-library/client-words/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The Configuration area's words, in English and European Portuguese (Title Case for labels, Portuguese with its
 * small words in lowercase).
 *
 * @example
 * CONFIGURATION_WORDS.section["tax-rates"].pt; // "Taxas de IVA"
 */
export const CONFIGURATION_WORDS = {
  section: {
    "item-types": { en: "Item Types and Base Prices", pt: "Tipos de Peça e Preços Base" },
    "task-types": { en: "Task Types and Roles", pt: "Tipos de Tarefa e Funções" },
    "task-templates": { en: "Task Templates", pt: "Modelos de Tarefas" },
    "payment-schedule": { en: "Payment Schedule", pt: "Plano de Pagamentos" },
    warehouses: { en: "Warehouses", pt: "Armazéns" },
    "tax-rates": { en: "Tax Rates", pt: "Taxas de IVA" },
    "terms-versions": { en: "Terms Versions", pt: "Versões dos Termos" },
    staff: { en: "Staff", pt: "Equipa" },
  },
  /** What each section of the Configuration area is, under its title: plain words. */
  sectionText: {
    "item-types": {
      en: "The kinds of pieces you work on, such as sofas or curtains, and their starting prices.",
      pt: "Os tipos de peça com que trabalha, como sofás ou cortinados, e os seus preços base.",
    },
    "task-types": {
      en: "The kinds of work done, such as cutting or sewing, and which Role does each one.",
      pt: "Os tipos de trabalho feito, como cortar ou coser, e que Função faz cada um.",
    },
    "task-templates": {
      en: "Lists of tasks added at once to every new piece of a given type.",
      pt: "Listas de tarefas adicionadas de uma vez a cada nova peça de um certo tipo.",
    },
    "payment-schedule": {
      en: "How a job's price is split into payments, such as part on acceptance and the rest on delivery.",
      pt: "Como o preço de um trabalho é dividido em pagamentos, como uma parte na aceitação e o resto na entrega.",
    },
    warehouses: {
      en: "The places where stock is kept.",
      pt: "Os sítios onde o stock é guardado.",
    },
    "tax-rates": {
      en: "The VAT rates used in quotations and invoices.",
      pt: "As taxas de IVA usadas em orçamentos e faturas.",
    },
    "terms-versions": {
      en: "The terms and conditions clients accept. Each version is kept exactly as it was.",
      pt: "Os termos e condições que os clientes aceitam. Cada versão é guardada tal como era.",
    },
    staff: {
      en: "The people on the team and their Roles.",
      pt: "As pessoas da equipa e as suas Funções.",
    },
  },
  field: {
    basePrice: { en: "Base Price", pt: "Preço Base" },
    noBasePrice: { en: "Priced by Hand", pt: "Preço à Mão" },
    unit: { en: "Unit", pt: "Unidade" },
    taxRate: { en: "Tax Rate", pt: "Taxa de IVA" },
    withdrawal: { en: "Right of Withdrawal", pt: "Direito de Livre Resolução" },
    roles: { en: "Roles", pt: "Funções" },
    duration: { en: "Duration", pt: "Duração" },
    minutes: { en: "min", pt: "min" },
    flags: { en: "Kind", pt: "Tipo" },
    tasks: { en: "Tasks", pt: "Tarefas" },
    after: { en: "Waits For", pt: "Espera por" },
    nothing: { en: "Nothing", pt: "Nada" },
    identifier: { en: "Identifier", pt: "Identificador" },
    identifierHint: {
      en: "Lowercase words joined by hyphens (standard-23); its name comes from the configuration's words.",
      pt: "Palavras em minúsculas unidas por hífenes (standard-23); o nome vem das palavras da configuração.",
    },
    rate: { en: "Rate", pt: "Taxa" },
    default: { en: "Default", pt: "Predefinida" },
    hourlyCost: { en: "Hourly Cost", pt: "Custo por Hora" },
    noHourlyCost: { en: "Not Set", pt: "Por Definir" },
    effectiveFrom: { en: "From", pt: "A Partir de" },
    account: { en: "Account", pt: "Conta" },
    linked: { en: "Linked", pt: "Associada" },
    unlinked: { en: "Not Linked", pt: "Não Associada" },
    name: { en: "Name", pt: "Nome" },
    workTypes: { en: "Work Types", pt: "Tipos de Trabalho" },
    noWorkTypes: { en: "None Yet", pt: "Ainda Nenhum" },
    accountId: { en: "Account ID", pt: "ID da Conta" },
    accountIdHint: {
      en: "The Account's ID, as Account Settings shows it.",
      pt: "O ID da Conta, como as Definições da Conta o mostram.",
    },
    decrease: { en: "Decrease", pt: "Diminuir" },
    increase: { en: "Increase", pt: "Aumentar" },
  },
  unit: {
    unit: { en: "Per Piece", pt: "Por Unidade" },
    meter: { en: "Per Meter", pt: "Por Metro" },
    "square-meter": { en: "Per Square Meter", pt: "Por Metro Quadrado" },
  },
  withdrawal: {
    "excluded-personalized": { en: "Excluded (Made to Measure)", pt: "Excluído (Feito por Medida)" },
    service: { en: "Service", pt: "Serviço" },
    standard: { en: "Standard (14 Days)", pt: "Normal (14 Dias)" },
  },
  flag: {
    visit: { en: "Visit", pt: "Visita" },
    beforeAcceptance: { en: "Before Acceptance", pt: "Antes da Aceitação" },
    labor: { en: "Labor", pt: "Mão de Obra" },
    gate: { en: "Waits for the Delivery Payment", pt: "Espera pelo Pagamento da Entrega" },
  },
  action: {
    edit: { en: "Edit", pt: "Editar" },
    save: { en: "Save", pt: "Guardar" },
    cancel: { en: "Cancel", pt: "Cancelar" },
    saving: { en: "Saving…", pt: "A guardar…" },
    saved: { en: "Saved.", pt: "Guardado." },
    delete: { en: "Delete", pt: "Eliminar" },
    deleting: { en: "Deleting…", pt: "A eliminar…" },
    deleted: { en: "Deleted.", pt: "Eliminado." },
    add: { en: "Add", pt: "Adicionar" },
    addTaxRate: { en: "Add Tax Rate", pt: "Adicionar Taxa" },
    addStaff: { en: "Add Staff Member", pt: "Adicionar Membro da Equipa" },
    setWorkTypes: { en: "Set Work Types", pt: "Definir Tipos de Trabalho" },
    linkAccount: { en: "Link Account", pt: "Associar Conta" },
    unlink: { en: "Unlink", pt: "Desassociar" },
    setHourlyCost: { en: "Set Hourly Cost", pt: "Definir Custo por Hora" },
  },
  notice: {
    linkAccount: {
      en: "Linked to the Account this person signs in with, their tasks and time are theirs.",
      pt: "Associado à Conta com que esta pessoa entra, as tarefas e o tempo são seus.",
    },
    accountIdInvalid: { en: "That isn't an Account ID.", pt: "Isso não é um ID de Conta." },
    addTaxRate: {
      en: "A new rate, named by its identifier until the words give it a name.",
      pt: "Uma nova taxa, chamada pelo identificador até as palavras lhe darem um nome.",
    },
    addStaff: {
      en: "Someone who works on the jobs; linked to their Account once they have one.",
      pt: "Alguém que trabalha nos trabalhos; associado à sua Conta quando a tiver.",
    },
    readOnly: {
      en: "Set in the company's configuration for now: the application has no way to change it here yet.",
      pt: "Definido na configuração da empresa por agora: a aplicação ainda não o permite alterar aqui.",
    },
    paymentSchedule: {
      en: "The payment schedule (how much is asked at acceptance, before and on delivery) is read from the company's configuration; changing it here comes later.",
      pt: "O plano de pagamentos (quanto se pede na aceitação, antes e na entrega) vem da configuração da empresa; alterá-lo aqui virá depois.",
    },
    termsVersions: {
      en: "The quotation terms are kept as versioned PDFs; managing their versions here comes with the documents.",
      pt: "Os termos do orçamento ficam guardados como PDFs com versões; geri-los aqui virá com os documentos.",
    },
    roles: {
      en: "Who has which Role is set in the account system for now.",
      pt: "Quem tem cada Função é definido no sistema de contas por agora.",
    },
    noTaskTypes: { en: "No Task Types Yet", pt: "Ainda sem Tipos de Tarefa" },
    noItemTypes: { en: "No Item Types Yet", pt: "Ainda sem Tipos de Peça" },
    noTaxRates: { en: "No Tax Rates Yet", pt: "Ainda sem Taxas" },
    noStaff: { en: "No Staff Yet", pt: "Ainda sem Equipa" },
    noTasks: { en: "No tasks: its items need none.", pt: "Sem tarefas: as suas peças não precisam de nenhuma." },
    identifierInvalid: {
      en: "Use lowercase letters, digits and hyphens.",
      pt: "Use letras minúsculas, algarismos e hífenes.",
    },
    taken: { en: "That identifier is taken.", pt: "Esse identificador já existe." },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;

/**
 * The Configuration area's sections (`/<locale>/configuration`), in the plan's order, for its side menu.
 *
 * @example
 * saySections(CONFIGURATION_SECTIONS, "en"); // [{ key: "item-types", label: "Item Types and Base Prices" }, …]
 */
export const CONFIGURATION_SECTIONS: readonly ScreenSection[] = (
  [
    "item-types",
    "task-types",
    "task-templates",
    "payment-schedule",
    "warehouses",
    "tax-rates",
    "terms-versions",
    "staff",
  ] as const
).map((key) => ({ key, label: CONFIGURATION_WORDS.section[key], text: CONFIGURATION_WORDS.sectionText[key] }));
