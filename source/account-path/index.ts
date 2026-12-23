import { sql, type Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { AccountServerDatabase } from "@sharadox/account-web-library/account-database/type";

/** The platform's connections' search path: its own schema, then the account system's, then `public`. */
export const PLATFORM_SEARCH_PATH = "platform, account, public";

/** The search path the account system's functions need: they name their tables without a schema. */
export const ACCOUNT_SEARCH_PATH = "account, public";

/**
 * Runs account-web-library's functions on the platform's connection (in its transaction when it is one, else a new
 * one) with the account schema first, then puts the path the transaction had back (a new one's end does it by itself,
 * so it costs one statement besides the work's). The account functions name their
 * tables without a schema, and the platform's schema has tables of the same names (file-web-library's `file`,
 * `file_png`…), so on the platform's own path (`platform, account, public`) they would read the platform's.
 *
 * @example
 * const emails = await onAccountPath(database, (account) => readVerifiedEmails(account, accountId));
 */
export function onAccountPath<Result, Schema>(
  database: Kysely<Schema>,
  work: (database: Kysely<AccountServerDatabase>) => Promise<Result>,
): Promise<Result> {
  const setPath = (transaction: Kysely<Schema>, path: string) =>
    sql`select set_config('search_path', ${path}, true)`.execute(transaction);
  // Its own transaction: the path set for it lasts until its end, which puts the connection's back.
  if (!database.isTransaction)
    return database.transaction().execute(async (transaction) => {
      await setPath(transaction, ACCOUNT_SEARCH_PATH);
      return work(transaction as unknown as Kysely<AccountServerDatabase>);
    });
  return inTransaction(database, async (transaction) => {
    const { rows } = await sql<{ path: string }>`select current_setting('search_path') as path`.execute(transaction);
    await setPath(transaction, ACCOUNT_SEARCH_PATH);
    let result: Result;
    try {
      result = await work(transaction as unknown as Kysely<AccountServerDatabase>);
    } catch (error) {
      // A failed statement aborted the transaction (its rollback restores the path): the work's error is the one to tell.
      await setPath(transaction, rows[0]!.path).catch(() => undefined);
      throw error;
    }
    await setPath(transaction, rows[0]!.path);
    return result;
  });
}
