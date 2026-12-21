import type { Kysely } from "kysely";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * The Parties an account acts for: the one linked to it (`party_account`) first, then the companies that Party
 * speaks for (`party_contact_person`), oldest first. Empty for an account with no linked Party. A client's own work
 * (`own-work`) and a referrer's own referrals (`own-referral`) are those Parties'.
 *
 * @example
 * const partyIds = await readCallerParties(database, accountId); // [personPartyId, companyPartyId]
 */
export async function readCallerParties(database: Kysely<PlatformDatabase>, accountId: string): Promise<string[]> {
  const linked = await database
    .selectFrom("party_account")
    .select("party_id")
    .where("account_id", "=", accountId)
    .executeTakeFirst();
  if (!linked) return [];
  const companies = await database
    .selectFrom("party_contact_person")
    .select("company_party_id")
    .where("person_party_id", "=", linked.party_id)
    .orderBy("created_at")
    .orderBy("id")
    .execute();
  return [linked.party_id, ...companies.map((company) => company.company_party_id)];
}
