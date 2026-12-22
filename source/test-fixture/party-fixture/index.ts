import type { Party, PartySummary } from "@sharadox/party-web-library/party/type";

/**
 * For tests and fixtures: a client as `party-read` answers it (a person in Almancil, with two emails, a telephone,
 * a billing address and a note), changed by `changes`.
 *
 * @example
 * const party = testParty({ accountId: null });
 */
export function testParty(changes: Partial<Party> = {}): Party {
  return {
    id: "0193f0a0-0000-7000-8000-0000000000a1",
    name: "Maria Fernandes",
    kind: "person",
    roles: ["client"],
    taxNumber: { countryCode: "PT", value: "123456789" },
    emails: ["maria.fernandes@example.com", "maria@fernandes-arquitetura.example"],
    telephones: ["+351912345678"],
    addresses: [
      {
        id: "0193f0a0-0000-7000-8000-0000000000b1",
        line1: "Rua da Igreja 12, Casa das Buganvílias",
        postalCode: "8135-112",
        locality: "Almancil",
        countryCode: "PT",
        billing: true,
      },
    ],
    language: "pt",
    accountId: null,
    contactPersons: [],
    companies: [],
    notes: [
      {
        id: "0193f0a0-0000-7000-8000-0000000000c1",
        text: "Prefers to be called after 18:00; the sofa's fabric samples went with Vera on Monday.",
        createdAt: new Date("2027-01-04T10:00:00Z"),
        createdBy: null,
      },
    ],
    createdAt: new Date("2027-01-02T10:00:00Z"),
    ...changes,
  };
}

/**
 * For fixtures: a role's parties as `party-list` answers them, with long names that must wrap.
 *
 * @example
 * const suppliers = testParties("supplier");
 */
export function testParties(role: "client" | "supplier" | "referrer"): PartySummary[] {
  const party = (number: number, name: string, changes: Partial<PartySummary> = {}): PartySummary => ({
    id: `0193f0a0-0000-7000-8000-0000000008${number}${role.length}`,
    name,
    kind: "person",
    roles: [role],
    email: null,
    linked: false,
    ...changes,
  });
  const all = {
    client: [
      party(1, "Maria Fernandes Albuquerque de Sousa Coutinho", {
        email: "maria.fernandes.albuquerque@example.com",
        linked: true,
      }),
      party(2, "Vila Algarvia Guest House", { kind: "company", email: "reservas@vila-algarvia.example" }),
      party(3, "João Martins"),
    ],
    supplier: [
      party(1, "Tecidos e Passamanarias do Algarve, Lda.", {
        kind: "company",
        email: "encomendas@tecidos-algarve.example",
      }),
      party(2, "Espumas Sul", { kind: "company" }),
    ],
    referrer: [party(1, "Rui Costa", { roles: ["referrer", "client"], email: "rui.costa@example.com" })],
  };
  return all[role];
}
