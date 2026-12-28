import { testLeadView } from "@sharadox/lead-web-library/lead-test-view";
import type { LeadView } from "@sharadox/lead-web-library/lead-card/type";
import type { LeadState } from "@sharadox/lead-web-library/lead-query/type";

/**
 * For fixtures: a state's leads as the Leads area shows them, with Luis Pires Decor-like messages and long names.
 *
 * @example
 * const leads = testLeads("new");
 */
export function testLeads(state: LeadState): LeadView[] {
  const base = { state, createdAt: new Date("2027-01-04T09:15:00Z") };
  const all: Record<LeadState, LeadView[]> = {
    new: [
      testLeadView({
        ...base,
        id: "0193f0a0-0000-7000-8000-000000000111",
        partyId: "0193f0a0-0000-7000-8000-0000000000a1",
        partyName: "Maria Fernandes Albuquerque de Sousa Coutinho",
        messageText:
          "Boa tarde, gostava de um orçamento para estofar um sofá de três lugares e fazer cortinas de linho para a sala, com medição em casa se possível.",
      }),
      testLeadView({
        ...base,
        id: "0193f0a0-0000-7000-8000-000000000112",
        partyId: null,
        source: "manual",
        messageText: "Telefonou a perguntar por cadeiras de jantar; volta a ligar na sexta-feira.",
      }),
    ],
    "following-up": [
      testLeadView({
        ...base,
        id: "0193f0a0-0000-7000-8000-000000000121",
        partyId: "0193f0a0-0000-7000-8000-0000000000a2",
        partyName: "Restaurante O Pescador de Quarteira, Lda.",
        source: "referral",
        messageText: "Vinte cadeiras da esplanada para estofar com tecido de exterior antes da Páscoa.",
        nextFollowUpId: "0193f0a0-0000-7000-8000-000000000301",
        nextFollowUpAt: new Date("2027-01-03T10:00:00Z"),
      }),
    ],
    quoted: [
      testLeadView({
        ...base,
        id: "0193f0a0-0000-7000-8000-000000000131",
        partyId: "0193f0a0-0000-7000-8000-0000000000a3",
        partyName: "Vila Algarvia Guest House",
        messageText: "Cabeceiras estofadas para seis quartos.",
        quotedJobId: "0193f0a0-0000-7000-8000-000000000201",
        closedAt: new Date("2027-01-04T16:00:00Z"),
      }),
    ],
    lost: [
      testLeadView({
        ...base,
        id: "0193f0a0-0000-7000-8000-000000000141",
        partyId: "0193f0a0-0000-7000-8000-0000000000a4",
        partyName: "Rui Costa",
        messageText: "Poltrona antiga para restaurar.",
        lostReasonText: "Preferiu comprar uma nova.",
        closedAt: new Date("2027-01-02T12:00:00Z"),
      }),
    ],
  };
  return all[state];
}
