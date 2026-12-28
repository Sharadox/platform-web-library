import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * A client's address for its work: its first address (the one it was given first), or null while it has none. A job
 * made without an address, or a visit booked for a job without one, is at this address.
 *
 * @example
 * const addressId = await readClientAddress(database, job.clientPartyId); // "0195…" or null
 */
export async function readClientAddress(database: Kysely<PlatformDatabase>, partyId: string): Promise<string | null> {
  const found = await database
    .selectFrom("party_address")
    .select("address_id")
    .where("party_id", "=", partyId)
    .orderBy("id")
    .executeTakeFirst();
  return found?.address_id ?? null;
}
