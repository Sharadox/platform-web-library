import { afterAll, beforeAll, expect, test } from "vitest";
import { sql } from "kysely";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
});
afterAll(() => test_.close());

test("speaks to a client in the language chosen for them, else the company's first", async () => {
  const { server } = test_;
  const english = await createParty(server.database, { name: "Ann", kind: "person", language: "en" });
  const unknown = await createParty(server.database, { name: "Jean", kind: "person", language: "fr" });
  const none = await createParty(server.database, { name: "Rui", kind: "person" });
  expect(await readPartyLanguage(server, english)).toBe("en");
  expect(await readPartyLanguage(server, unknown)).toBe("pt");
  expect(await readPartyLanguage(server, none)).toBe("pt");
  expect(await readPartyLanguage(server, "01900000-0000-7000-8000-000000000000")).toBe("pt");
});

test("speaks to a linked client in their account's language", async () => {
  const { server } = test_;
  const partyId = await createParty(server.database, { name: "Ana", kind: "person", language: "en" });
  const { accountId } = await onAccountPath(server.database, (account) => createTestAccount(account, "ana-language"));
  await linkParty(server.database, { partyId, accountId });
  await sql`update account.account_language set language_id = (select id from account.language where identifier = 'pt')
    where account_id = ${accountId}`.execute(server.database);
  expect(await readPartyLanguage(server, partyId)).toBe("pt");
});
