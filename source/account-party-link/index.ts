import { createApplicationCommunication } from "@sharadox/account-web-library/communication";
import { readVerifiedEmails } from "@sharadox/account-web-library/verified-email-read";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { linkPartyOnSignIn } from "@sharadox/party-web-library/party-sign-in-link";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import type { PartySignInLink } from "@sharadox/party-web-library/party-sign-in-link/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The Communication telling a client their work is in the platform, once linked (its words are the application's). */
export const YOUR_WORK_IS_HERE_COMMUNICATION = "your-work-is-here";

/**
 * Links a signed-in account to its client, on each of its requests until it has one (party-web-library's
 * `linkPartyOnSignIn`, comparing the account's verified emails, `readVerifiedEmails`, with the parties'): all or
 * nothing. Linked, the account gets the Communication `your-work-is-here` in the platform (when it has an Application
 * Account there and hasn't turned it off); several clients matching, staff are asked to choose (a `party_choice` with
 * its `party_choice_party` rows: the "Choose the Client of This Account" task), once while that choice is open.
 * Answers what came of it.
 *
 * @example
 * const link = await linkAccountParty(server, access.accountId); // { outcome: "linked", partyId }
 */
export function linkAccountParty(server: PlatformServer, accountId: string): Promise<PartySignInLink> {
  return inTransaction(server.database, async (database) => {
    const link = await linkPartyOnSignIn(database, {
      accountId,
      readVerifiedEmails: (id) => onAccountPath(database, (account) => readVerifiedEmails(account, id)),
    });
    if (link.outcome === "linked") {
      const applicationId = await readPlatformApplicationId({ ...server, database });
      await onAccountPath(database, (account) =>
        createApplicationCommunication(account, {
          accountId,
          applicationId,
          identifier: YOUR_WORK_IS_HERE_COMMUNICATION,
          ...(server.now ? { now: server.now().getTime() } : {}),
        }),
      );
    }
    if (link.outcome === "ambiguous") {
      const choice = await database
        .insertInto("party_choice")
        .values({ account_id: accountId })
        .onConflict((conflict) => conflict.column("account_id").doNothing())
        .returning("id")
        .executeTakeFirst();
      if (choice)
        await database
          .insertInto("party_choice_party")
          .values(link.partyIds.map((partyId) => ({ party_choice_id: choice.id, party_id: partyId })))
          .execute();
    }
    return link;
  });
}
