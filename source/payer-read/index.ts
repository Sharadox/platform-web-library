import type { Kysely } from "kysely";
import { readParty } from "@sharadox/party-web-library/party-read";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { Payer } from "@sharadox/payment-web-library/payment/type";

/**
 * A payment request's payer as payment-web-library's checkouts need it, from the party: a party with a tax number pays
 * as a business (Stripe's methods differ), anyone else as a consumer; its name and main email. Throws for a party that
 * isn't there (a key keeps payers from going).
 *
 * @example
 * const options: PaymentOptions = { …, readPayer: readPayer };
 */
export async function readPayer<Schema>(transaction: Kysely<Schema>, partyId: string): Promise<Payer> {
  const party = await readParty(transaction as unknown as Kysely<PartyDatabase>, partyId);
  if (!party) throw new Error(`the payer ${partyId} is not a party`);
  const email = party.emails[0];
  return {
    partyId,
    kind: party.taxNumber ? "business" : "consumer",
    name: party.name,
    ...(email ? { email } : {}),
  };
}
