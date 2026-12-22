import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The Referrals and Your Referrals areas' own words, in English and European Portuguese (Title Case for labels,
 * Portuguese with its small words in lowercase): their sections and what they say beyond referral-web-library's words,
 * which the sections reuse.
 */
export const REFERRAL_AREA_WORDS = {
  section: {
    code: { en: "Codes", pt: "Códigos" },
    commission: { en: "Commissions", pt: "Comissões" },
    payout: { en: "Payouts", pt: "Pagamentos de Comissões" },
  },
  description: {
    code: {
      en: "Each referrer's codes: what the client gets and what the referrer earns.",
      pt: "Os códigos de cada pessoa que recomenda: o que o cliente recebe e o que quem recomenda ganha.",
    },
    commission: {
      en: "Earned and not yet earned. Select one referrer's earned commissions to pay them together.",
      pt: "Ganhas e ainda não ganhas. Selecione as comissões ganhas de quem recomenda para as pagar juntas.",
    },
    payout: {
      en: "Cash needs the referrer's document before it is marked paid; tax withheld is shown.",
      pt: "Em dinheiro, é preciso o documento de quem recomenda antes de marcar como pago; o imposto retido é mostrado.",
    },
  },
  own: {
    code: { en: "Your Code", pt: "O Seu Código" },
    commission: { en: "Your Commissions", pt: "As Suas Comissões" },
    payout: { en: "Your Payouts", pt: "Os Seus Pagamentos" },
  },
  refusal: {
    chooseReferrer: { en: "Choose the referrer.", pt: "Escolha quem recomenda." },
  },
} as const satisfies Record<string, Record<string, PlatformText>>;
