import type {
  EmailText,
  EmailValues,
  EmailWords,
  PlatformEmailIdentifier,
} from "@sharadox/platform-web-library/email-words/type";

/** ` · <value>` when there is one. */
const after = (value: string | undefined) => (value ? ` · ${value}` : "");

const text = (
  subject: (values: EmailValues) => string,
  heading: (values: EmailValues) => string,
  paragraphs: (values: EmailValues) => string[],
  action: string,
): EmailText => ({ subject, heading, paragraphs, action });

const ENGLISH: EmailWords = {
  locale: "en-GB",
  emails: {
    "quotation-sent": text(
      ({ number }) => `Your Quotation${after(number)}`,
      () => "Your Quotation",
      ({ amount }) => [
        `Here is your quotation, attached as a PDF${amount ? `, for ${amount}` : ""}.`,
        "You can read it and accept it online, where the terms are too.",
      ],
      "Open the Quotation",
    ),
    "quotation-follow-up": text(
      ({ number }) => `About Your Quotation${after(number)}`,
      () => "About Your Quotation",
      () => ["We sent you a quotation a few days ago. If you have any question, just reply to this email."],
      "Open the Quotation",
    ),
    "quotation-expiring": text(
      ({ number }) => `Your Quotation Expires Soon${after(number)}`,
      () => "Your Quotation Expires Soon",
      ({ date }) => [`Your quotation is valid until ${date}. Accept it online before then to keep its prices.`],
      "Open the Quotation",
    ),
    "quotation-expired": text(
      ({ number }) => `Your Quotation Has Expired${after(number)}`,
      () => "Your Quotation Has Expired",
      () => ["Your quotation is no longer valid. Reply to this email and we will gladly send you a new one."],
      "Open the Quotation",
    ),
    "quotation-accepted": text(
      ({ number }) => `Quotation Accepted${after(number)}`,
      () => "Thank You",
      () => [
        "Your quotation is accepted. Attached are the quotation and the terms you accepted, to keep.",
        "We will be in touch about the next steps.",
      ],
      "Follow Your Work",
    ),
    "payment-requested": text(
      ({ number }) => `Payment Request${after(number)}`,
      () => "Payment Request",
      ({ amount, date }) => [`We ask for ${amount} by ${date}. The request is attached, with our bank details.`],
      "Pay Online",
    ),
    "payment-reminder": text(
      ({ number }) => `Payment Reminder${after(number)}`,
      () => "Payment Reminder",
      ({ amount, date }) => [
        `${amount} was due on ${date}. If you have already paid, thank you, and please ignore this email.`,
      ],
      "Pay Online",
    ),
    "payment-received": text(
      ({ number }) => `Payment Received${after(number)}`,
      () => "Payment Received",
      ({ amount }) => [`We received your payment of ${amount}. Thank you.`],
      "Follow Your Work",
    ),
    "refund-sent": text(
      ({ number }) => `Refund Sent${after(number)}`,
      () => "Refund Sent",
      ({ amount }) => [`We sent you a refund of ${amount}. It can take a few days to reach your account.`],
      "Follow Your Work",
    ),
    "approval-requested": text(
      ({ number }) => `Your Approval Is Needed${after(number)}`,
      () => "Your Approval Is Needed",
      ({ title }) => [`We need your approval to go on${title ? ` with "${title}"` : ""}. You can answer online.`],
      "Answer Online",
    ),
    "approval-reminder": text(
      ({ number }) => `Waiting for Your Approval${after(number)}`,
      () => "Waiting for Your Approval",
      ({ title }) => [`We are still waiting for your answer${title ? ` about "${title}"` : ""} to go on.`],
      "Answer Online",
    ),
    "appointment-offered": text(
      ({ number }) => `Choose a Time for Your Visit${after(number)}`,
      () => "Choose a Time for Your Visit",
      () => ["Pick the time that suits you best online, and we will confirm it."],
      "Choose a Time",
    ),
    "appointment-confirmed": text(
      ({ date }) => `Visit Confirmed${after(date)}`,
      () => "Visit Confirmed",
      ({ date, time }) => [`We will see you on ${date} at ${time}. The visit is attached for your calendar.`],
      "See the Visit",
    ),
    "appointment-reminder": text(
      ({ time }) => `Visit Tomorrow${after(time)}`,
      () => "Visit Tomorrow",
      ({ date, time }) => [`A reminder: we will see you on ${date} at ${time}.`],
      "See the Visit",
    ),
    "job-ready": text(
      ({ number }) => `Your Order Is Ready${after(number)}`,
      () => "Your Order Is Ready",
      () => ["Your work is ready. We will be in touch to arrange the delivery."],
      "Follow Your Work",
    ),
    "job-delivered": text(
      ({ number }) => `Delivered${after(number)}`,
      () => "Delivered",
      () => ["Your work has been delivered. Thank you for choosing us."],
      "Follow Your Work",
    ),
    "review-request": text(
      () => "How Did We Do?",
      () => "How Did We Do?",
      ({ company }) => [`We hope you are happy with your work. A short review of ${company} would help us a lot.`],
      "Leave a Review",
    ),
    "referral-code-created": text(
      () => "Your Referral Code",
      () => "Your Referral Code",
      ({ code, company }) => [
        `Your referral code is ${code}. Whoever you recommend ${company} to can use it when they contact us, and you earn a commission on their work.`,
      ],
      "See Your Referrals",
    ),
    "commission-paid": text(
      () => "Commission Paid",
      () => "Commission Paid",
      ({ amount }) => [`We paid you ${amount} in commissions. Thank you for recommending us.`],
      "See Your Referrals",
    ),
    "commission-earned": text(
      () => "You Earned a Commission",
      () => "You Earned a Commission",
      ({ amount }) => [`A job you referred earned you ${amount}. Thank you for recommending us.`],
      "See Your Referrals",
    ),
    "your-work-is-here": text(
      () => "Your Work Is Here",
      () => "Your Work Is Here",
      ({ company }) => [`Your account now shows your work with ${company}: quotations, payments, visits and progress.`],
      "See Your Work",
    ),
    "lead-follow-up": text(
      () => "About Your Request",
      () => "About Your Request",
      ({ company }) => [
        `Thank you for contacting ${company}. We would like to hear more about what you need: just reply to this email.`,
      ],
      "Visit Our Site",
    ),
    "job-accepted": text(
      ({ number }) => `Job Accepted${after(number)}`,
      () => "Job Accepted",
      ({ title }) => [`A client accepted a quotation${title ? `: "${title}"` : ""}. Its tasks are in the feed.`],
      "Open the Job",
    ),
    "slot-chosen": text(
      ({ number }) => `Time Chosen${after(number)}`,
      () => "Time Chosen",
      ({ date, time }) => [`A client chose ${date} at ${time} for a visit. Confirm it in the schedule.`],
      "Open the Schedule",
    ),
    "material-arrived": text(
      ({ number }) => `Material Arrived${after(number)}`,
      () => "Material Arrived",
      () => ["A supplier order arrived: the tasks waiting for it can go on."],
      "Open the Feed",
    ),
    "invoice-failed": text(
      ({ number }) => `Invoice Not Issued${after(number)}`,
      () => "Invoice Not Issued",
      () => ["The invoicing service refused an invoice. It is tried again every hour; check its details."],
      "Open the Invoices",
    ),
    "invoice-queued": text(
      ({ number }) => `Invoice To Record${after(number)}`,
      () => "Invoice To Record",
      () => [
        "A document waits in To Invoice: make it in your invoicing program, then record it there with its number, ATCUD and PDF.",
      ],
      "Open To Invoice",
    ),
    "approval-answered": text(
      ({ number }) => `Approval Answered${after(number)}`,
      () => "Approval Answered",
      ({ title }) => [`A client answered an approval${title ? `: "${title}"` : ""}.`],
      "Open the Job",
    ),
    "task-ready": text(
      ({ number }) => `Task Ready${after(number)}`,
      () => "Task Ready",
      ({ title }) => [`A task is no longer blocked and can start${title ? `: "${title}"` : ""}.`],
      "Open the Feed",
    ),
    "party-link-ambiguous": text(
      () => "Choose the Client of This Account",
      () => "Choose the Client of This Account",
      ({ name }) => [`${name ?? "An account"} signed in with an email several clients have. Choose which is theirs.`],
      "Open the Clients",
    ),
    "dispute-opened": text(
      ({ number }) => `Payment Disputed${after(number)}`,
      () => "Payment Disputed",
      ({ amount }) => [
        `A client disputed a payment${amount ? ` of ${amount}` : ""} with their bank. Answer it in the payment provider before its deadline.`,
      ],
      "Open Finance",
    ),
    "lead-created": text(
      () => "New Lead",
      () => "New Lead",
      ({ name }) => [`${name ?? "Someone"} asked about our work. Answer them and plan a follow-up.`],
      "Open the Leads",
    ),
  },
  number: "Number",
  job: "Job",
  amount: "Amount",
  dueDate: "Due Date",
  date: "Date",
  time: "Time",
  address: "Address",
  closing: "Best regards,",
  disable: "Don't want these emails? Turn them off in your account's Communications settings.",
};

const PORTUGUESE: EmailWords = {
  locale: "pt-PT",
  emails: {
    "quotation-sent": text(
      ({ number }) => `O Seu Orçamento${after(number)}`,
      () => "O Seu Orçamento",
      ({ amount }) => [
        `Segue o seu orçamento, em anexo em PDF${amount ? `, no valor de ${amount}` : ""}.`,
        "Pode lê-lo e aceitá-lo online, onde também estão os termos.",
      ],
      "Abrir o Orçamento",
    ),
    "quotation-follow-up": text(
      ({ number }) => `Sobre o Seu Orçamento${after(number)}`,
      () => "Sobre o Seu Orçamento",
      () => ["Enviámos-lhe um orçamento há alguns dias. Se tiver alguma dúvida, basta responder a este email."],
      "Abrir o Orçamento",
    ),
    "quotation-expiring": text(
      ({ number }) => `O Seu Orçamento Expira em Breve${after(number)}`,
      () => "O Seu Orçamento Expira em Breve",
      ({ date }) => [`O seu orçamento é válido até ${date}. Aceite-o online até lá para manter os preços.`],
      "Abrir o Orçamento",
    ),
    "quotation-expired": text(
      ({ number }) => `O Seu Orçamento Expirou${after(number)}`,
      () => "O Seu Orçamento Expirou",
      () => ["O seu orçamento já não é válido. Responda a este email e teremos todo o gosto em enviar-lhe um novo."],
      "Abrir o Orçamento",
    ),
    "quotation-accepted": text(
      ({ number }) => `Orçamento Aceite${after(number)}`,
      () => "Obrigado",
      () => [
        "O seu orçamento foi aceite. Seguem em anexo o orçamento e os termos que aceitou, para guardar.",
        "Entraremos em contacto sobre os próximos passos.",
      ],
      "Acompanhar o Seu Trabalho",
    ),
    "payment-requested": text(
      ({ number }) => `Pedido de Pagamento${after(number)}`,
      () => "Pedido de Pagamento",
      ({ amount, date }) => [`Pedimos ${amount} até ${date}. O pedido segue em anexo, com os nossos dados bancários.`],
      "Pagar Online",
    ),
    "payment-reminder": text(
      ({ number }) => `Lembrete de Pagamento${after(number)}`,
      () => "Lembrete de Pagamento",
      ({ amount, date }) => [`${amount} venceu a ${date}. Se já pagou, obrigado, e ignore este email.`],
      "Pagar Online",
    ),
    "payment-received": text(
      ({ number }) => `Pagamento Recebido${after(number)}`,
      () => "Pagamento Recebido",
      ({ amount }) => [`Recebemos o seu pagamento de ${amount}. Obrigado.`],
      "Acompanhar o Seu Trabalho",
    ),
    "refund-sent": text(
      ({ number }) => `Reembolso Enviado${after(number)}`,
      () => "Reembolso Enviado",
      ({ amount }) => [`Enviámos-lhe um reembolso de ${amount}. Pode demorar alguns dias a chegar à sua conta.`],
      "Acompanhar o Seu Trabalho",
    ),
    "approval-requested": text(
      ({ number }) => `Precisamos da Sua Aprovação${after(number)}`,
      () => "Precisamos da Sua Aprovação",
      ({ title }) => [
        `Precisamos da sua aprovação para continuar${title ? ` com "${title}"` : ""}. Pode responder online.`,
      ],
      "Responder Online",
    ),
    "approval-reminder": text(
      ({ number }) => `À Espera da Sua Aprovação${after(number)}`,
      () => "À Espera da Sua Aprovação",
      ({ title }) => [`Continuamos à espera da sua resposta${title ? ` sobre "${title}"` : ""} para continuar.`],
      "Responder Online",
    ),
    "appointment-offered": text(
      ({ number }) => `Escolha a Hora da Sua Visita${after(number)}`,
      () => "Escolha a Hora da Sua Visita",
      () => ["Escolha online a hora que lhe for mais conveniente, e nós confirmamos."],
      "Escolher a Hora",
    ),
    "appointment-confirmed": text(
      ({ date }) => `Visita Confirmada${after(date)}`,
      () => "Visita Confirmada",
      ({ date, time }) => [`Até ${date} às ${time}. A visita segue em anexo para o seu calendário.`],
      "Ver a Visita",
    ),
    "appointment-reminder": text(
      ({ time }) => `Visita Amanhã${after(time)}`,
      () => "Visita Amanhã",
      ({ date, time }) => [`Um lembrete: vemo-nos a ${date} às ${time}.`],
      "Ver a Visita",
    ),
    "job-ready": text(
      ({ number }) => `A Sua Encomenda Está Pronta${after(number)}`,
      () => "A Sua Encomenda Está Pronta",
      () => ["O seu trabalho está pronto. Entraremos em contacto para combinar a entrega."],
      "Acompanhar o Seu Trabalho",
    ),
    "job-delivered": text(
      ({ number }) => `Entregue${after(number)}`,
      () => "Entregue",
      () => ["O seu trabalho foi entregue. Obrigado pela sua preferência."],
      "Acompanhar o Seu Trabalho",
    ),
    "review-request": text(
      () => "Como Correu?",
      () => "Como Correu?",
      ({ company }) => [`Esperamos que esteja satisfeito. Uma breve avaliação da ${company} ajudava-nos muito.`],
      "Deixar uma Avaliação",
    ),
    "referral-code-created": text(
      () => "O Seu Código de Recomendação",
      () => "O Seu Código de Recomendação",
      ({ code, company }) => [
        `O seu código de recomendação é ${code}. Quem recomendar à ${company} pode usá-lo ao contactar-nos, e ganha uma comissão pelo trabalho dessa pessoa.`,
      ],
      "Ver as Suas Recomendações",
    ),
    "commission-paid": text(
      () => "Comissão Paga",
      () => "Comissão Paga",
      ({ amount }) => [`Pagámos-lhe ${amount} em comissões. Obrigado pelas recomendações.`],
      "Ver as Suas Recomendações",
    ),
    "commission-earned": text(
      () => "Ganhou uma Comissão",
      () => "Ganhou uma Comissão",
      ({ amount }) => [`Um trabalho que recomendou rendeu-lhe ${amount}. Obrigado pela recomendação.`],
      "Ver as Suas Recomendações",
    ),
    "your-work-is-here": text(
      () => "O Seu Trabalho Está Aqui",
      () => "O Seu Trabalho Está Aqui",
      ({ company }) => [
        `A sua conta mostra agora o seu trabalho com a ${company}: orçamentos, pagamentos, visitas e progresso.`,
      ],
      "Ver o Seu Trabalho",
    ),
    "lead-follow-up": text(
      () => "Sobre o Seu Pedido",
      () => "Sobre o Seu Pedido",
      ({ company }) => [
        `Obrigado por contactar a ${company}. Gostaríamos de saber mais sobre o que precisa: basta responder a este email.`,
      ],
      "Visitar o Nosso Site",
    ),
    "job-accepted": text(
      ({ number }) => `Trabalho Aceite${after(number)}`,
      () => "Trabalho Aceite",
      ({ title }) => [`Um cliente aceitou um orçamento${title ? `: "${title}"` : ""}. As tarefas estão no feed.`],
      "Abrir o Trabalho",
    ),
    "slot-chosen": text(
      ({ number }) => `Hora Escolhida${after(number)}`,
      () => "Hora Escolhida",
      ({ date, time }) => [`Um cliente escolheu ${date} às ${time} para uma visita. Confirme-a na agenda.`],
      "Abrir a Agenda",
    ),
    "material-arrived": text(
      ({ number }) => `Material Chegou${after(number)}`,
      () => "Material Chegou",
      () => ["Chegou uma encomenda a fornecedor: as tarefas à espera dela podem continuar."],
      "Abrir o Feed",
    ),
    "invoice-failed": text(
      ({ number }) => `Fatura Não Emitida${after(number)}`,
      () => "Fatura Não Emitida",
      () => ["O serviço de faturação recusou uma fatura. É tentada de novo a cada hora; verifique os dados."],
      "Abrir as Faturas",
    ),
    "invoice-queued": text(
      ({ number }) => `Fatura Por Registar${after(number)}`,
      () => "Fatura Por Registar",
      () => [
        "Um documento espera em Por Faturar: emita-o no seu programa de faturação e registe-o aí com o número, o ATCUD e o PDF.",
      ],
      "Abrir Por Faturar",
    ),
    "approval-answered": text(
      ({ number }) => `Aprovação Respondida${after(number)}`,
      () => "Aprovação Respondida",
      ({ title }) => [`Um cliente respondeu a uma aprovação${title ? `: "${title}"` : ""}.`],
      "Abrir o Trabalho",
    ),
    "task-ready": text(
      ({ number }) => `Tarefa Pronta${after(number)}`,
      () => "Tarefa Pronta",
      ({ title }) => [`Uma tarefa já não está bloqueada e pode começar${title ? `: "${title}"` : ""}.`],
      "Abrir o Feed",
    ),
    "party-link-ambiguous": text(
      () => "Escolha o Cliente Desta Conta",
      () => "Escolha o Cliente Desta Conta",
      ({ name }) => [`${name ?? "Uma conta"} entrou com um email que vários clientes têm. Escolha qual é o seu.`],
      "Abrir os Clientes",
    ),
    "dispute-opened": text(
      ({ number }) => `Pagamento Contestado${after(number)}`,
      () => "Pagamento Contestado",
      ({ amount }) => [
        `Um cliente contestou um pagamento${amount ? ` de ${amount}` : ""} junto do banco. Responda no serviço de pagamentos antes do prazo.`,
      ],
      "Abrir as Finanças",
    ),
    "lead-created": text(
      () => "Novo Pedido",
      () => "Novo Pedido",
      ({ name }) => [`${name ?? "Alguém"} perguntou pelo nosso trabalho. Responda e marque um seguimento.`],
      "Abrir os Pedidos",
    ),
  },
  number: "Número",
  job: "Trabalho",
  amount: "Valor",
  dueDate: "Data Limite",
  date: "Data",
  time: "Hora",
  address: "Morada",
  closing: "Com os melhores cumprimentos,",
  disable: "Não quer estes emails? Desative-os nas definições de Comunicações da sua conta.",
};

/**
 * The emails a client may turn off (the reminders, the review request and a lead's follow-up), registered as
 * Communications going by Email (`registerPlatformCommunications`); documents, payment requests and receipts can't be.
 */
export const PLATFORM_OPTIONAL_EMAILS: readonly PlatformEmailIdentifier[] = [
  "quotation-follow-up",
  "quotation-expiring",
  "payment-reminder",
  "approval-reminder",
  "appointment-reminder",
  "review-request",
  "lead-follow-up",
];

/** Everything the platform's emails and staff Communications say, in English and Portuguese. */
export const PLATFORM_EMAIL_WORDS: Readonly<Record<"en" | "pt", EmailWords>> = { en: ENGLISH, pt: PORTUGUESE };

/**
 * The emails' words in a language: Portuguese for any Portuguese tag (`pt`, `pt-PT`), English otherwise.
 *
 * @example
 * readEmailWords("pt").emails["quotation-sent"].subject({ company, number }); // "O Seu Orçamento · LPD-2027-0001"
 */
export function readEmailWords(locale: string): EmailWords {
  return locale.toLowerCase().startsWith("pt") ? PORTUGUESE : ENGLISH;
}
