import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The words of the refusals the domain libraries (work, leads) and the platform's own operations give without words
 * of their own, in English and European Portuguese: what went wrong and, where it helps, what to do. `platform-words`
 * reads them after its own and before the libraries' (`explainPlatformRefusal`); a test fails while any refusal code
 * thrown has no words in either language.
 *
 * @example
 * REFUSAL_WORDS["job-closed"].en; // "This job is closed: it can't change anymore."
 */
export const REFUSAL_WORDS = {
  // Change orders.
  "change-order-applied": {
    en: "This change was already made to the job.",
    pt: "Esta alteração já foi feita ao trabalho.",
  },
  "change-order-conflict": {
    en: "This change touches the same piece twice: remove or reprice each piece once.",
    pt: "Esta alteração mexe duas vezes na mesma peça: remova ou mude o preço de cada peça uma só vez.",
  },
  "change-order-empty": {
    en: "This change has nothing in it yet: add, remove or reprice a piece first.",
    pt: "Esta alteração ainda não tem nada: adicione, remova ou mude o preço de uma peça primeiro.",
  },
  // Dates, durations and amounts.
  "date-range-invalid": {
    en: "The first day must come before the last.",
    pt: "O primeiro dia tem de vir antes do último.",
  },
  "duration-invalid": {
    en: "The duration must be a whole number of minutes, more than zero.",
    pt: "A duração tem de ser um número inteiro de minutos, maior que zero.",
  },
  "hourly-cost-invalid": {
    en: "The hourly cost must be an amount of zero or more, with a start date.",
    pt: "O custo por hora tem de ser um valor de zero ou mais, com uma data de início.",
  },
  "discount-invalid": {
    en: "A discount is a percentage or an amount, one of them, with a description.",
    pt: "Um desconto é uma percentagem ou um valor, só um deles, com uma descrição.",
  },
  "discount-missing": { en: "This discount is gone.", pt: "Este desconto já não existe." },
  "priority-invalid": {
    en: "The priority must be a whole number between -1000 and 1000.",
    pt: "A prioridade tem de ser um número inteiro entre -1000 e 1000.",
  },
  "position-invalid": {
    en: "That position isn't one in the list.",
    pt: "Essa posição não existe na lista.",
  },
  "sequence-invalid": {
    en: "The numbering must start from a whole number of zero or more.",
    pt: "A numeração tem de começar num número inteiro de zero ou mais.",
  },
  "tax-rate-invalid": {
    en: "That tax rate isn't valid: check its percentage.",
    pt: "Essa taxa de imposto não é válida: verifique a percentagem.",
  },
  "tax-rate-unknown": {
    en: "That tax rate isn't one of the company's.",
    pt: "Essa taxa de imposto não é uma das da empresa.",
  },
  "tax-rate-in-use": {
    en: "This tax rate is in use (it is the default, or an item type or an item has it), so it can't be deleted.",
    pt: "Esta taxa de imposto está em uso (é a predefinida, ou um tipo de artigo ou um artigo tem-na), por isso não pode ser eliminada.",
  },
  "price-invalid": {
    en: "That price isn't valid: type an amount, like 12.50.",
    pt: "Esse preço não é válido: escreva um valor, como 12,50.",
  },
  // The configuration.
  "identifier-invalid": {
    en: "Use lowercase letters, digits and hyphens.",
    pt: "Use letras minúsculas, algarismos e hífenes.",
  },
  "identifier-duplicate": {
    en: "Two of these share the same identifier: give each its own.",
    pt: "Dois destes têm o mesmo identificador: dê a cada um o seu.",
  },
  "role-unknown": {
    en: "That Role isn't one of the application's.",
    pt: "Essa função não é uma das da aplicação.",
  },
  "template-loop": {
    en: "These tasks wait for each other in a circle: one of them must come first.",
    pt: "Estas tarefas esperam umas pelas outras em círculo: uma delas tem de vir primeiro.",
  },
  "template-unknown": {
    en: "A task waits for one that isn't in the list.",
    pt: "Uma tarefa espera por outra que não está na lista.",
  },
  "terms-version-invalid": {
    en: "These terms need a version name and their text in the language chosen.",
    pt: "Estes termos precisam de um nome de versão e do texto na língua escolhida.",
  },
  "terms-version-taken": {
    en: "Terms with this version already exist in this language: give the new ones another version.",
    pt: "Já existem termos com esta versão nesta língua: dê outra versão aos novos.",
  },
  "work-type-unknown": {
    en: "That work type isn't one of the company's.",
    pt: "Esse tipo de trabalho não é um dos da empresa.",
  },
  "payment-schedule-gate-repeated": {
    en: "Two steps of this payment schedule wait for the same thing: keep one.",
    pt: "Dois passos deste plano de pagamentos esperam pela mesma coisa: mantenha um.",
  },
  "payment-schedule-key-repeated": {
    en: "Two steps of this payment schedule have the same name: give each its own.",
    pt: "Dois passos deste plano de pagamentos têm o mesmo nome: dê a cada um o seu.",
  },
  "payment-schedule-share": {
    en: "The steps of a payment schedule must add up to 100%.",
    pt: "Os passos de um plano de pagamentos têm de somar 100%.",
  },
  // Items.
  "item-accepted": {
    en: "This piece was accepted with the quotation: change it with a change order instead.",
    pt: "Esta peça foi aceite com o orçamento: altere-a com um pedido de alteração.",
  },
  "item-amount-invalid": {
    en: "The price must be an amount of zero or more.",
    pt: "O preço tem de ser um valor de zero ou mais.",
  },
  "item-canceled": { en: "This piece was canceled.", pt: "Esta peça foi cancelada." },
  "item-missing": { en: "This piece is gone.", pt: "Esta peça já não existe." },
  "item-not-active": {
    en: "This piece isn't part of the job anymore.",
    pt: "Esta peça já não faz parte do trabalho.",
  },
  "item-not-in-job": { en: "This piece belongs to another job.", pt: "Esta peça pertence a outro trabalho." },
  "item-price-missing": {
    en: "This piece has no price yet: type one, as its type has none.",
    pt: "Esta peça ainda não tem preço: escreva um, pois o seu tipo não tem.",
  },
  "item-quantity-invalid": {
    en: "The quantity must be a whole number, one or more.",
    pt: "A quantidade tem de ser um número inteiro, um ou mais.",
  },
  "item-type-missing": { en: "This kind of piece is gone.", pt: "Este tipo de peça já não existe." },
  "item-type-unknown": {
    en: "That kind of piece isn't one of the company's.",
    pt: "Esse tipo de peça não é um dos da empresa.",
  },
  // Jobs.
  "job-closed": {
    en: "This job is closed: it can't change anymore.",
    pt: "Este trabalho está fechado: já não pode ser alterado.",
  },
  "job-delivered": {
    en: "This job was already delivered.",
    pt: "Este trabalho já foi entregue.",
  },
  "job-in-use": {
    en: "This job still has things that depend on it, so it can't be deleted.",
    pt: "Este trabalho ainda tem coisas que dependem dele, por isso não pode ser apagado.",
  },
  "job-not-accepted": {
    en: "This job's quotation isn't accepted yet.",
    pt: "O orçamento deste trabalho ainda não foi aceite.",
  },
  "job-not-delivered": {
    en: "This job isn't delivered yet.",
    pt: "Este trabalho ainda não foi entregue.",
  },
  "job-quoted": {
    en: "This job has a quotation out: change it through a new quotation version.",
    pt: "Este trabalho tem um orçamento enviado: altere-o com uma nova versão do orçamento.",
  },
  "job-tasks-open": {
    en: "This job still has tasks to finish.",
    pt: "Este trabalho ainda tem tarefas por terminar.",
  },
  "job-referral-missing": {
    en: "This job has no referral code.",
    pt: "Este trabalho não tem código de recomendação.",
  },
  "job-referral-taken": {
    en: "This job already has a referral code: remove it first to use another.",
    pt: "Este trabalho já tem um código de recomendação: remova-o primeiro para usar outro.",
  },
  // Tasks.
  "task-closed": {
    en: "This task is finished or canceled: it can't change anymore.",
    pt: "Esta tarefa está terminada ou cancelada: já não pode ser alterada.",
  },
  "task-not-ready": {
    en: "This task isn't ready yet: the ones before it must be finished first.",
    pt: "Esta tarefa ainda não está pronta: as anteriores têm de ser terminadas primeiro.",
  },
  "task-target-invalid": {
    en: "A task belongs to a piece or to the whole job, one of them.",
    pt: "Uma tarefa pertence a uma peça ou ao trabalho todo, só a um deles.",
  },
  "task-type-missing": { en: "This kind of task is gone.", pt: "Este tipo de tarefa já não existe." },
  "task-type-unknown": {
    en: "That kind of task isn't one of the company's.",
    pt: "Esse tipo de tarefa não é um dos da empresa.",
  },
  "task-not-visit": {
    en: "This task isn't a visit, so it has no appointment.",
    pt: "Esta tarefa não é uma visita, por isso não tem marcação.",
  },
  "task-material-missing": {
    en: "This material isn't on the task anymore.",
    pt: "Este material já não está na tarefa.",
  },
  // Staff and time.
  "staff-member-linked": {
    en: "This person is already linked to an account.",
    pt: "Esta pessoa já está ligada a uma conta.",
  },
  "staff-member-missing": { en: "This person isn't on the staff.", pt: "Esta pessoa não faz parte da equipa." },
  "staff-member-name-invalid": {
    en: "Please type the person's name.",
    pt: "Escreva o nome da pessoa.",
  },
  "time-entry-end-invalid": {
    en: "The time must end after it starts.",
    pt: "O tempo tem de terminar depois de começar.",
  },
  "time-entry-future": {
    en: "Time can't be recorded in the future.",
    pt: "Não se pode registar tempo no futuro.",
  },
  "time-entry-manual": {
    en: "This time was typed by hand: change its minutes instead.",
    pt: "Este tempo foi escrito à mão: altere antes os minutos.",
  },
  "time-entry-minutes-invalid": {
    en: "The minutes must be a whole number, more than zero.",
    pt: "Os minutos têm de ser um número inteiro, maior que zero.",
  },
  "time-entry-missing": { en: "This time entry is gone.", pt: "Este registo de tempo já não existe." },
  "time-entry-not-manual": {
    en: "This time was timed: change its start and end instead.",
    pt: "Este tempo foi cronometrado: altere antes o início e o fim.",
  },
  "time-entry-start-invalid": {
    en: "The start time isn't valid.",
    pt: "A hora de início não é válida.",
  },
  // Leads.
  "follow-up-done": { en: "This follow-up is already done.", pt: "Este seguimento já foi feito." },
  "follow-up-not-found": { en: "This follow-up is gone.", pt: "Este seguimento já não existe." },
  "lead-closed": {
    en: "This lead is closed: it can't change anymore.",
    pt: "Este pedido está fechado: já não pode ser alterado.",
  },
  "lead-not-found": { en: "This lead is gone.", pt: "Este pedido já não existe." },
  // Files.
  "file-kept": {
    en: "This file is still used elsewhere, so it stays.",
    pt: "Este ficheiro ainda é usado noutro sítio, por isso fica.",
  },
  "file-limit": {
    en: "This has as many files as it can hold: delete one first.",
    pt: "Isto já tem o máximo de ficheiros: apague um primeiro.",
  },
  "file-storage": {
    en: "The file couldn't be deleted from storage. Please try again.",
    pt: "Não foi possível apagar o ficheiro do armazenamento. Tente novamente.",
  },
  "thing-id-missing": {
    en: "Please choose what the file is for.",
    pt: "Escolha a que se refere o ficheiro.",
  },
  "thing-id-unexpected": {
    en: "This kind of file isn't for one thing in particular.",
    pt: "Este tipo de ficheiro não se refere a uma coisa em particular.",
  },
  "thing-missing": {
    en: "What this file is for is gone.",
    pt: "Aquilo a que este ficheiro se refere já não existe.",
  },
  // Parties and orders.
  "party-choice-missing": {
    en: "This choice of payer is gone.",
    pt: "Esta escolha de pagador já não existe.",
  },
  "party-choice-party-unknown": {
    en: "That person or company isn't one of those offered.",
    pt: "Essa pessoa ou empresa não é uma das propostas.",
  },
  "supplier-order-line-other": {
    en: "That line of the order is for another stock item.",
    pt: "Essa linha da encomenda é de outro artigo de stock.",
  },
} as const satisfies Record<string, PlatformText>;
