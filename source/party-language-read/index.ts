import type { Kysely } from "kysely";
import { readAccountLanguage } from "@sharadox/account-web-library/account-language";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The language to write to a Party in, one of the company's (`company.locales`): its account's when it is linked
 * (the language the person chose, `readAccountLanguage`), else the one chosen when it was made (`party_language`),
 * else the company's first; a language the company doesn't write in (or its base: `pt-PT` → `pt`) is the first.
 *
 * @example
 * const locale = await readPartyLanguage(server, quotation.clientPartyId); // "pt"
 */
export async function readPartyLanguage(
  server: PlatformServer,
  partyId: string,
  database: Kysely<PlatformDatabase> = server.database,
): Promise<string> {
  const { locales } = server.configuration.company;
  const party = await database
    .selectFrom("party")
    .leftJoin("party_account", "party_account.party_id", "party.id")
    .leftJoin("party_language", "party_language.party_id", "party.id")
    .select(["party_account.account_id", "party_language.language_identifier as language"])
    .where("party.id", "=", partyId)
    .executeTakeFirst();
  const chosen = party?.account_id
    ? (
        await onAccountPath(database, (account) =>
          readAccountLanguage({ ...server.account, database: account }, { accountId: party.account_id! }),
        )
      ).chosen
    : party?.language;
  const spoken = (language: string) => locales.find((locale) => locale.toLowerCase() === language.toLowerCase());
  return (chosen && (spoken(chosen) ?? spoken(chosen.split("-")[0]!))) || locales[0]!;
}
