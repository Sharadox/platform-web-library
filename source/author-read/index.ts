import type { Kysely } from "kysely";
import { decryptAccountName } from "@sharadox/account-web-library/account-name-field";
import type { FieldKeyring } from "@sharadox/field-encryption-web-library/field-keyring/type";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Who wrote each record, by the Application Account in its `created_by`: the staff member's name when the Account is
 * a staff member's, else the Account's Name. A record a system job wrote, or whose author's Account is gone, has none.
 * Notes and a job's history name their authors with it. The Account's Name is stored encrypted: `keyring` (the account
 * server's) opens it.
 *
 * @example
 * const authors = await readAuthors(database, keyring, notes.map((note) => note.created_by));
 * authorOf(authors, note.created_by); // "Ana Teixeira"
 */
export async function readAuthors(
  database: Kysely<PlatformDatabase>,
  keyring: FieldKeyring,
  applicationAccountIds: readonly (string | null)[],
) {
  const ids = [...new Set(applicationAccountIds.filter((given) => given !== null))];
  if (ids.length === 0) return new Map<string, string>();
  const stored = await onAccountPath(database, (account) =>
    account
      .selectFrom("application_account")
      .innerJoin("account", "account.id", "application_account.account_id")
      .select(["application_account.id", "account.id as account_id", "account.name_ciphertext"])
      .where("application_account.id", "in", ids)
      .execute(),
  );
  const accounts = await Promise.all(
    stored.map(async (row) => ({
      id: row.id,
      account_id: row.account_id,
      name: await decryptAccountName(keyring, row.name_ciphertext),
    })),
  );
  // Every Application Account belongs to an Account, so the accounts found are never none here.
  const staff = await database
    .selectFrom("staff_member_account")
    .innerJoin("staff_member", "staff_member.id", "staff_member_account.staff_member_id")
    .select(["staff_member_account.account_id", "staff_member.name"])
    .where(
      "staff_member_account.account_id",
      "in",
      accounts.map((row) => row.account_id),
    )
    .execute();
  return new Map(
    accounts.map((row) => [row.id, staff.find((member) => member.account_id === row.account_id)?.name ?? row.name]),
  );
}

/**
 * A record's author by its `created_by`: none for a system job's. `created_by` is set to null when its Application
 * Account goes, and every Application Account has an Account, so an author is always found.
 *
 * @example
 * authorOf(await readAuthors(database, keyring, [by]), by); // "Ana Teixeira", or null for the system
 */
export function authorOf(authors: ReadonlyMap<string, string>, createdBy: string | null) {
  return createdBy === null ? null : authors.get(createdBy)!;
}
