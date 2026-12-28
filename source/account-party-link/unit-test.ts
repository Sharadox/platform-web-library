import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestAccount } from "@sharadox/account-web-library/test-account";
import { joinTestApplication } from "@sharadox/account-web-library/test-application";
import { createParty } from "@sharadox/party-web-library/party-create";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { linkAccountParty, YOUR_WORK_IS_HERE_COMMUNICATION } from "@sharadox/platform-web-library/account-party-link";
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
let applicationId: string;

/** A test account (`<identifier>@example.com`, verified) with its Application Account in the platform. */
const account = (identifier: string) =>
  onAccountPath(subject.platform.database, async (database) => {
    const { accountId } = await createTestAccount(database, identifier);
    await joinTestApplication(database, { accountId, applicationId });
    return accountId;
  });
const communications = (accountId: string) =>
  onAccountPath(subject.platform.database, (database) =>
    database
      .selectFrom("application_communication")
      .innerJoin("communication", "communication.id", "application_communication.communication_id")
      .select(["communication.identifier", "application_communication.application_id"])
      .where("application_communication.account_id", "=", accountId)
      .execute(),
  );
const choices = () =>
  subject.platform.database
    .selectFrom("party_choice")
    .innerJoin("party_choice_party", "party_choice_party.party_choice_id", "party_choice.id")
    .select(["party_choice.account_id", "party_choice_party.party_id"])
    .orderBy("party_choice_party.party_id")
    .execute();

beforeAll(async () => {
  subject = await createTestPlatformServer();
  ({ applicationId } = await preparePlatform(subject.server));
});
afterAll(() => subject.close());

test("links the one client with the account's verified email and tells the account its work is here", async () => {
  const accountId = await account("ana");
  const partyId = await createParty(subject.platform.database, {
    name: "Ana",
    kind: "person",
    roles: ["client"],
    emails: ["ana@example.com"],
  });
  const sent: PlatformMessage[] = [];
  const send = async (message: PlatformMessage) => void sent.push(message);
  expect(await linkAccountParty(subject.server, accountId, { send })).toEqual({ outcome: "linked", partyId });
  // And by email, with `send`.
  expect(sent).toEqual([{ identifier: "your-work-is-here", audience: "client", subjectId: partyId, jobId: null }]);
  expect(await communications(accountId)).toEqual([
    { identifier: YOUR_WORK_IS_HERE_COMMUNICATION, application_id: applicationId },
  ]);
  expect(await linkAccountParty(subject.server, accountId)).toEqual({ outcome: "already-linked", partyId });
  expect(await communications(accountId)).toHaveLength(1);
});

test("with several clients matching, asks staff to choose, once while the choice is open", async () => {
  const accountId = await account("rui");
  const first = await createParty(subject.platform.database, {
    name: "Rui",
    kind: "person",
    emails: ["rui@example.com"],
  });
  const second = await createParty(subject.platform.database, {
    name: "Rui Lda.",
    kind: "company",
    emails: ["rui@example.com"],
  });
  const sent: PlatformMessage[] = [];
  const send = async (message: PlatformMessage) => void sent.push(message);
  expect(await linkAccountParty(subject.server, accountId, { send })).toEqual({
    outcome: "ambiguous",
    partyIds: expect.arrayContaining([first, second]),
  });
  await linkAccountParty(subject.server, accountId, { send });
  const [choice] = await subject.platform.database
    .selectFrom("party_choice")
    .select("id")
    .where("account_id", "=", accountId)
    .execute();
  // Staff hear it once.
  expect(sent).toEqual([{ identifier: "party-link-ambiguous", audience: "staff", subjectId: choice!.id, jobId: null }]);
  expect(await choices()).toEqual(
    [first, second].sort().map((partyId) => ({ account_id: accountId, party_id: partyId })),
  );
  expect(await communications(accountId)).toEqual([]);
});

test("with no client matching, does nothing", async () => {
  const accountId = await account("eva");
  expect(await linkAccountParty(subject.server, accountId)).toEqual({ outcome: "none" });
});

test("dates the Communication by the server's clock when it has one", async () => {
  const accountId = await account("lia");
  await createParty(subject.platform.database, { name: "Lia", kind: "person", emails: ["lia@example.com"] });
  const now = new Date("2027-01-04T10:00:00Z");
  await linkAccountParty({ ...subject.server, now: () => now }, accountId);
  const [entry] = await onAccountPath(subject.platform.database, (database) =>
    database.selectFrom("application_communication").select("created_at").where("account_id", "=", accountId).execute(),
  );
  expect(entry!.created_at).toEqual(now);
});
