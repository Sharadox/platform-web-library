import { sql, type Kysely } from "kysely";
import { databaseErrorCode } from "@sharadox/database-web-library/database-error-code";
import { inTransaction } from "@sharadox/database-web-library/transaction";

/** The codes of a delete a foreign key refuses (`RESTRICT`, `NO ACTION`). */
const KEPT_CODES: ReadonlySet<string | undefined> = new Set(["23001", "23503"]);

/**
 * Deletes one row of a table (`id`), or every row of it, unless another row's key keeps one, inside a savepoint, so
 * the refusal doesn't spoil the transaction it runs in: all or nothing. Answers whether they went (false: something
 * still uses one, to be marked retired or tried again later). Other errors are passed on.
 *
 * @example
 * if (!(await deleteUnusedRows(transaction, "warehouse", { id: warehouseId }))) retired.push(warehouseId);
 */
export function deleteUnusedRows<Schema>(
  database: Kysely<Schema>,
  table: string,
  { id }: { id?: string } = {},
): Promise<boolean> {
  return inTransaction(database, async (transaction) => {
    await sql`savepoint unused_row_delete`.execute(transaction);
    try {
      await sql`delete from ${sql.table(table)} ${id === undefined ? sql`` : sql`where id = ${id}`}`.execute(
        transaction,
      );
    } catch (error) {
      await sql`rollback to savepoint unused_row_delete`.execute(transaction);
      if (KEPT_CODES.has(databaseErrorCode(error))) return false;
      throw error;
    }
    await sql`release savepoint unused_row_delete`.execute(transaction);
    return true;
  });
}
