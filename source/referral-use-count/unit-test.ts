import { afterAll, beforeAll, expect, test } from "vitest";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createReferralCode } from "@sharadox/referral-web-library/referral-code-create";
import { countReferralUses } from "@sharadox/platform-web-library/referral-use-count";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("counts the jobs a code was set on", async () => {
  const referrer = await createParty(platform.database, { name: "Ana", kind: "person", roles: ["referrer"] });
  const client = await createParty(platform.database, { name: "Rui", kind: "person", roles: ["client"] });
  const code = await createReferralCode(
    platform.database,
    { referrerPartyId: referrer, code: "ANA2027" },
    { currency: "EUR", timeZone: "Europe/Lisbon" },
  );
  expect(await countReferralUses(platform.database, code.id)).toBe(0);
  for (const number of ["EX-1", "EX-2"])
    await inTransaction(platform.database, async (transaction) => {
      const job = await transaction
        .insertInto("job")
        .values({ client_party_id: client, number, title: "Sofa" })
        .returning("id")
        .executeTakeFirstOrThrow();
      const referral = await transaction
        .insertInto("job_referral")
        .values({ job_id: job.id, referral_code_id: code.id })
        .returning("id")
        .executeTakeFirstOrThrow();
      await transaction.insertInto("job_referral_coupon").values({ job_referral_id: referral.id }).execute();
    });
  expect(await countReferralUses(platform.database, code.id)).toBe(2);
});
