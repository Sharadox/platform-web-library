import { afterAll, beforeAll, expect, test } from "vitest";
import { sql, type Kysely } from "kysely";
import { createMemoryDatabase } from "@sharadox/database-web-library/memory-database";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { MemoryDatabase } from "@sharadox/database-web-library/memory-database/type";
import { ACCOUNT_SEARCH_PATH, onAccountPath, PLATFORM_SEARCH_PATH } from "@sharadox/platform-web-library/account-path";

let memory: MemoryDatabase<object>;
const path = async <Schema>(database: Kysely<Schema>) =>
  (await sql<{ path: string }>`select current_setting('search_path') as path`.execute(database)).rows[0]!.path;

beforeAll(async () => {
  memory = await createMemoryDatabase();
  await sql`create schema platform; create schema account;
    create table platform.file (name text); insert into platform.file values ('platform');
    create table account.file (name text); insert into account.file values ('account')`.execute(memory.database);
  await sql`select set_config('search_path', ${PLATFORM_SEARCH_PATH}, false)`.execute(memory.database);
});
afterAll(() => memory.close());

test("runs the account system's functions with its schema first, then puts the platform's path back", async () => {
  const read = <Schema>(database: Kysely<Schema>) =>
    sql<{ name: string }>`select name from file`.execute(database).then(({ rows }) => rows[0]!.name);
  expect(await read(memory.database)).toBe("platform");
  expect(await onAccountPath(memory.database, (database) => read(database))).toBe("account");
  expect(await path(memory.database)).toBe(PLATFORM_SEARCH_PATH);
  expect(ACCOUNT_SEARCH_PATH).toBe("account, public");
});

test("inside a platform transaction it switches back to the platform's path for the rest of it", async () => {
  await inTransaction(memory.database, async (transaction) => {
    expect(await onAccountPath(transaction, (database) => path(database))).toBe(ACCOUNT_SEARCH_PATH);
    expect(await path(transaction)).toBe(PLATFORM_SEARCH_PATH);
  });
});

test("puts the path back when the work throws", async () => {
  await expect(
    inTransaction(memory.database, async (transaction) => {
      await onAccountPath(transaction, () => Promise.reject(new Error("refused"))).catch(() => undefined);
      expect(await path(transaction)).toBe(PLATFORM_SEARCH_PATH);
      throw new Error("done");
    }),
  ).rejects.toThrow("done");
});

test("a failing statement in the work is the error told, not the path's", async () => {
  await expect(
    onAccountPath(memory.database, (database) => sql`select * from missing_table`.execute(database)),
  ).rejects.toThrow(/missing_table/);
  expect(await path(memory.database)).toBe(PLATFORM_SEARCH_PATH);
});
