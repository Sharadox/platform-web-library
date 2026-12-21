import type { Kysely } from "kysely";
import { readParty } from "@sharadox/party-web-library/party-read";
import type { PartyDatabase } from "@sharadox/party-web-library/party-database/type";
import type { InvoiceCustomer } from "@sharadox/invoice-web-library/invoice/type";

/**
 * An invoice's customer as invoice-web-library's providers need it, from the party: its id as the provider's customer
 * code, its name, tax number, main email and billing address (else its first). Throws for a party that isn't there.
 *
 * @example
 * const options: InvoiceOptions = { …, readCustomer: (partyId) => readCustomer(database, partyId) };
 */
export async function readCustomer<Schema>(database: Kysely<Schema>, partyId: string): Promise<InvoiceCustomer> {
  const party = await readParty(database as unknown as Kysely<PartyDatabase>, partyId);
  if (!party) throw new Error(`the customer ${partyId} is not a party`);
  const email = party.emails[0];
  const address = party.addresses.find((candidate) => candidate.billing) ?? party.addresses[0];
  return {
    code: party.id,
    name: party.name,
    ...(party.taxNumber ? { taxNumber: party.taxNumber } : {}),
    ...(email ? { email } : {}),
    ...(address
      ? {
          address: {
            line1: address.line1,
            ...(address.line2 ? { line2: address.line2 } : {}),
            postalCode: address.postalCode,
            locality: address.locality,
            countryCode: address.countryCode,
          },
        }
      : {}),
  };
}
