import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { onAccountPath, PLATFORM_SEARCH_PATH } from "@sharadox/platform-web-library/account-path";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("gives the account system and the platform's tables in one database, on the platform's path", async () => {
  const { rows } = await sql<{ path: string }>`select current_setting('search_path') as path`.execute(
    platform.database,
  );
  expect(rows[0]!.path).toBe(PLATFORM_SEARCH_PATH);
  expect(await platform.database.selectFrom("job").select("id").execute()).toEqual([]);
  expect(platform.server.database).toBe(platform.database);
  expect(platform.server.application.identifier).toBe("example");
});

test("the account functions work on it through the account path", async () => {
  const accountId = await onAccountPath(platform.database, (database) =>
    createTestAccount(database, "ana").then((account) => account.accountId),
  );
  await inTransaction(platform.database, async (transaction) => {
    const party = await transaction
      .insertInto("party")
      .values({ name: "Ana Silva" })
      .returning("id")
      .executeTakeFirstOrThrow();
    await transaction.insertInto("party_person").values({ party_id: party.id }).execute();
    await transaction.insertInto("party_account").values({ party_id: party.id, account_id: accountId }).execute();
  });
  expect(await platform.database.selectFrom("party_account").select("account_id").execute()).toEqual([
    { account_id: accountId },
  ]);
});
