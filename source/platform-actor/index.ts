import type { Kysely } from "kysely";
import { asActor } from "@sharadox/account-web-library/actor";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Runs `work` in a transaction acting as an account's Application Account in an Application (the platform's, for a
 * request made there): account-web-library's `asActor`, run on the account path, sets the actor of every audited
 * schema at once (`account.actor` and `platform.actor`, the settings their audit triggers read, for the rest of the
 * transaction), then `work` runs on the platform's own path, so every row it makes or changes, in the platform or in
 * the account system (through `onAccountPath`), records that Application Account in `created_by` /
 * `last_updated_by`. Throws when the account has no Application Account there.
 *
 * @example
 * await asPlatformActor(server.database, { accountId: access.accountId, applicationId }, (database) =>
 *   createJob(database, input, options.work),
 * );
 */
export function asPlatformActor<Schema extends PlatformDatabase, Result>(
  database: Kysely<Schema>,
  { accountId, applicationId }: { accountId: string; applicationId: string },
  work: (database: Kysely<Schema>, applicationAccountId: string) => Promise<Result>,
): Promise<Result> {
  return inTransaction(database, async (transaction) => {
    const actor = await onAccountPath(transaction, (account) =>
      asActor(account, { accountId, applicationId }, async (_account, applicationAccountId) => applicationAccountId),
    );
    return work(transaction, actor);
  });
}
