import type { Kysely } from "kysely";
import { identifierRowId } from "@sharadox/account-web-library/identifier-row";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { PLATFORM_OPTIONAL_EMAILS } from "@sharadox/platform-web-library/email-words";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Registers the emails a client may turn off (`PLATFORM_OPTIONAL_EMAILS`) as the account system's Communications
 * going by Email only (a `communication` row with its `communication_contact` type, never the bell's), so each shows
 * in the client's Communications settings from the start, to turn off for each of their Emails. Run by
 * `preparePlatform`; running it again changes nothing.
 *
 * @example
 * await registerPlatformCommunications(transaction);
 */
export async function registerPlatformCommunications(database: Kysely<PlatformDatabase>): Promise<void> {
  await onAccountPath(database, async (account) => {
    for (const identifier of PLATFORM_OPTIONAL_EMAILS) {
      const communicationId = await identifierRowId(account, "communication", identifier);
      // A new Communication goes on every type: these go by Email alone.
      await account.deleteFrom("communication_application").where("communication_id", "=", communicationId).execute();
    }
  });
}
