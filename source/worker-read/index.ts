import { sql, type Kysely } from "kysely";
import type { Worker } from "@sharadox/work-web-library/job-estimate/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * The people who do the platform's tasks, for the estimate (work-web-library's `readWorkers`): every account with
 * one of the platform's Roles (`role_link` to the account system's `account_role`), with those Roles and its absences
 * (schedule-web-library's `absence`, whole days), in account order.
 *
 * @example
 * const options = { …, readWorkers: (database) => readPlatformWorkers(database) };
 */
export async function readPlatformWorkers(database: Kysely<PlatformDatabase>): Promise<Worker[]> {
  const { rows } = await sql<{ account_id: string; role_id: string }>`
    select account_role.account_id, account_role.role_id
    from account.account_role as account_role
    join role_link on role_link.role_id = account_role.role_id
    order by account_role.account_id, account_role.role_id
  `.execute(database);
  const accountIds = [...new Set(rows.map((row) => row.account_id))];
  if (accountIds.length === 0) return [];
  const absences = await database
    .selectFrom("absence")
    .select((expression) => [
      "account_id",
      sql<string>`to_char(${expression.ref("starts_on")}, 'YYYY-MM-DD')`.as("starts_on"),
      sql<string>`to_char(${expression.ref("ends_on")}, 'YYYY-MM-DD')`.as("ends_on"),
    ])
    .where("account_id", "in", accountIds)
    .orderBy("starts_on")
    .execute();
  return accountIds.map((accountId) => ({
    accountId,
    roleIds: rows.filter((row) => row.account_id === accountId).map((row) => row.role_id),
    absences: absences
      .filter((absence) => absence.account_id === accountId)
      .map((absence) => ({ startsOn: absence.starts_on, endsOn: absence.ends_on })),
  }));
}
