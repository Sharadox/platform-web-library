import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createTestApplication, joinTestApplication } from "@sharadox/account-web-library/test-application";
import { setAccountName } from "@sharadox/account-web-library/account-name-set";
import { createParty } from "@sharadox/party-web-library/party-create";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { asPlatformActor } from "@sharadox/platform-web-library/platform-actor";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
let accountId: string;
let applicationId: string;

beforeAll(async () => {
  platform = await createTestPlatform();
  ({ accountId, applicationId } = await onAccountPath(platform.database, async (database) => {
    const { accountId } = await createTestAccount(database, "ana");
    const applicationId = await createTestApplication(database, accountId, "example-platform");
    await joinTestApplication(database, { accountId, applicationId });
    return { accountId, applicationId };
  }));
});
afterAll(() => platform.close());

test("writes in the platform and the account system in one transaction as the account's Application Account", async () => {
  const { partyId, actor } = await asPlatformActor(
    platform.database,
    { accountId, applicationId },
    async (database, actor) => {
      const partyId = await createParty(database, { name: "Ana Silva", kind: "person" });
      await onAccountPath(database, (account) =>
        setAccountName(account, { keyring: platform.server.keyring, accountId, name: "Ana Silva" }),
      );
      return { partyId, actor };
    },
  );
  const party = await platform.database
    .selectFrom("party")
    .select("created_by")
    .where("id", "=", partyId)
    .executeTakeFirstOrThrow();
  expect(party.created_by).toBe(actor);
  const account = await onAccountPath(platform.database, (database) =>
    database.selectFrom("account").select("last_updated_by").where("id", "=", accountId).executeTakeFirstOrThrow(),
  );
  expect(account.last_updated_by).toBe(actor);
});

test("outside it, rows record nobody", async () => {
  const partyId = await createParty(platform.database, { name: "Rui Costa", kind: "person" });
  const party = await platform.database
    .selectFrom("party")
    .select("created_by")
    .where("id", "=", partyId)
    .executeTakeFirstOrThrow();
  expect(party.created_by).toBeNull();
});

test("throws when the account has no Application Account there", async () => {
  const other = await onAccountPath(platform.database, (database) => createTestAccount(database, "eva"));
  await expect(
    asPlatformActor(platform.database, { accountId: other.accountId, applicationId }, async () => "done"),
  ).rejects.toThrow("no Application Account");
});
