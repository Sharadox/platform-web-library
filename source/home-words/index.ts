import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** Home's words, in English and European Portuguese. */
export const HOME_WORDS = {
  greeting: {
    morning: { en: "Good Morning", pt: "Bom Dia" },
    afternoon: { en: "Good Afternoon", pt: "Boa Tarde" },
    evening: { en: "Good Evening", pt: "Boa Noite" },
  },
  intro: {
    page: {
      en: "Your start page: what needs you today, at a glance. Everything else is in the menu.",
      pt: "A sua página inicial: o que precisa de si hoje, num relance. Tudo o resto está no menu.",
    },
  },
  section: {
    glance: { en: "The Business at a Glance", pt: "O Negócio Num Relance" },
    action: { en: "Needs Your Action", pt: "Precisa da Sua Ação" },
    schedule: { en: "Today's Schedule", pt: "Agenda de Hoje" },
    task: { en: "Your Tasks Today", pt: "As Suas Tarefas de Hoje" },
    toDo: { en: "What to Do Next", pt: "O Que Fazer a Seguir" },
    job: { en: "Your Jobs", pt: "Os Seus Trabalhos" },
    document: { en: "Your Documents", pt: "Os Seus Documentos" },
  },
  description: {
    glance: {
      en: "The numbers that matter today. Choose one to see what is behind it.",
      pt: "Os números que importam hoje. Escolha um para ver o que está por trás.",
    },
    action: {
      en: "Things waiting for someone in the office. Each opens the list where you deal with it.",
      pt: "Coisas à espera de alguém no escritório. Cada uma abre a lista onde trata dela.",
    },
    schedule: {
      en: "The visits booked for today, in order.",
      pt: "As visitas marcadas para hoje, por ordem.",
    },
    task: {
      en: "The work given to you, with Start, Hold and Finish on each one.",
      pt: "O trabalho que lhe foi dado, com Começar, Pausar e Terminar em cada um.",
    },
    toDo: {
      en: "What we are waiting for from you: a quotation to answer, a payment to make, a visit time to choose.",
      pt: "O que esperamos de si: um orçamento a responder, um pagamento a fazer, uma hora de visita a escolher.",
    },
    job: {
      en: "The work we are doing for you, and how far along each job is.",
      pt: "O trabalho que estamos a fazer para si, e em que ponto está cada um.",
    },
    document: {
      en: "The quotations we sent you, to read again or download.",
      pt: "Os orçamentos que lhe enviámos, para ler de novo ou descarregar.",
    },
  },
  tile: {
    openJobs: { en: "Open Jobs", pt: "Trabalhos Abertos" },
    openJobsNote: { en: "Accepted, booked, in progress or delivered", pt: "Aceites, marcados, em curso ou entregues" },
    owed: { en: "Owed to the Company", pt: "Em Dívida à Empresa" },
    owedNote: { en: "Payment requests not paid yet", pt: "Pedidos de pagamento ainda por pagar" },
    newLeads: { en: "New Leads", pt: "Pedidos Novos" },
    newLeadsNote: { en: "Not answered yet", pt: "Ainda sem resposta" },
    toOrder: { en: "Materials to Order", pt: "Materiais a Encomendar" },
    toOrderNote: { en: "Below their minimum in stock", pt: "Abaixo do mínimo em stock" },
    leads: { en: "Leads to Answer", pt: "Pedidos a Responder" },
    leadsNote: { en: "People who asked for something", pt: "Pessoas que pediram algo" },
    quoted: { en: "Quotations Waiting", pt: "Orçamentos à Espera" },
    quotedNote: { en: "Sent, waiting for the client's answer", pt: "Enviados, à espera da resposta do cliente" },
    overdue: { en: "Payments Overdue", pt: "Pagamentos em Atraso" },
    overdueNote: { en: "Past their due date", pt: "Passaram a data de pagamento" },
  },
  empty: {
    schedule: { en: "No Visits Today", pt: "Sem Visitas Hoje" },
    scheduleText: {
      en: "Nothing is booked for today. Visits you book show here on their day.",
      pt: "Nada está marcado para hoje. As visitas que marcar aparecem aqui no seu dia.",
    },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;
