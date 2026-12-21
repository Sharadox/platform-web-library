import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readCallerParties } from "@sharadox/platform-web-library/caller-party-read";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("reads the Party linked to the account first, then the companies it speaks for", async () => {
  const { database } = platform;
  const { accountId } = await onAccountPath(database, (account) => createTestAccount(account, "eva"));
  expect(await readCallerParties(database, accountId)).toEqual([]);
  const eva = await createParty(database, { name: "Eva", kind: "person", roles: ["client"] });
  await linkParty(database, { partyId: eva, accountId });
  const company = await createParty(database, { name: "Eva Lda", kind: "company", contactPersonIds: [eva] });
  await createParty(database, { name: "Other", kind: "company" });
  expect(await readCallerParties(database, accountId)).toEqual([eva, company]);
});
