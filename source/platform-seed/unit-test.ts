import { afterAll, beforeAll, expect, test } from "vitest";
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
