import { afterAll, beforeAll, expect, test } from "vitest";
import { findOrCreatePreparedAccount } from "@sharadox/account-web-library/prepared-account";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { PLATFORM_SEED_CLIENT_EMAIL, seedPlatform } from "@sharadox/platform-web-library/platform-seed";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;

beforeAll(async () => {
  subject = await createTestPlatformServer();
});
afterAll(() => subject.close());

test("seeds two clients, a referrer with a code and a draft job, once", async () => {
  expect(await seedPlatform(subject.server)).toBe(true);
  const { database } = subject.platform;
  const parties = await database.selectFrom("party").select("name").orderBy("name").execute();
  expect(parties).toEqual([{ name: "Ana Silva" }, { name: "Casa do Exemplo, Lda." }, { name: "Rui Costa" }]);
  expect(
    await database
      .selectFrom("party_email")
      .select("address")
      .where("address", "=", PLATFORM_SEED_CLIENT_EMAIL)
      .execute(),
  ).toHaveLength(1);
  expect(await database.selectFrom("referral_code").select("code").execute()).toEqual([{ code: "RUICOSTA" }]);
  expect(await database.selectFrom("job").select("title").execute()).toEqual([{ title: "Living Room Curtains" }]);
  expect(await seedPlatform(subject.server)).toBe(false);
  expect(await database.selectFrom("party").select("id").execute()).toHaveLength(3);
});

test("brings the preview staff back every time, the seed made or not", async () => {
  const { database } = subject.platform;
  const accountId = await onAccountPath(database, (account) =>
    findOrCreatePreparedAccount(account, {
      keyring: subject.server.account.keyring,
      account: { name: "Workshop", identifier: "workshop", email: "administration+workshop@sharadox.com" },
      what: "the workshop's preview account",
    }),
  );
  expect(await seedPlatform(subject.server)).toBe(false);
  expect(
    await database
      .selectFrom("staff_member_account")
      .select("account_id")
      .where("account_id", "=", accountId)
      .execute(),
  ).toHaveLength(1);
});
