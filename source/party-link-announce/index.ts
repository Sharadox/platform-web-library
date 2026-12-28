import type { Kysely } from "kysely";
import { createApplicationCommunication } from "@sharadox/account-web-library/communication";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformApplicationId } from "@sharadox/platform-web-library/platform-application-read";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformMessageSend } from "@sharadox/platform-web-library/platform-message/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The Communication telling a client their work is in the platform, once linked (its words are the application's). */
export const YOUR_WORK_IS_HERE_COMMUNICATION = "your-work-is-here";

/**
 * Tells an account just linked to its client that its work is here, in the change's transaction: the Communication
 * `your-work-is-here` in the platform (when it has an Application Account there and hasn't turned it off) and, with
 * `send`, the email of the same name to the client.
 *
 * @example
 * await announceLinkedParty(server, transaction, { accountId, partyId, send });
 */
export async function announceLinkedParty(
  server: PlatformServer,
  database: Kysely<PlatformDatabase>,
  { accountId, partyId, send }: { accountId: string; partyId: string; send?: PlatformMessageSend },
): Promise<void> {
  const applicationId = await readPlatformApplicationId({ ...server, database });
  await onAccountPath(database, (account) =>
    createApplicationCommunication(account, {
      accountId,
      applicationId,
      identifier: YOUR_WORK_IS_HERE_COMMUNICATION,
      ...(server.now ? { now: server.now().getTime() } : {}),
    }),
  );
  await send?.({ identifier: "your-work-is-here", audience: "client", subjectId: partyId, jobId: null }, database);
}
