import { afterAll, beforeAll, expect, test } from "vitest";
import { joinTestApplication } from "@sharadox/account-web-library/test-application";
import { createParty } from "@sharadox/party-web-library/party-create";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { linkAccountParty } from "@sharadox/platform-web-library/account-party-link";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPeopleOperations } from "@sharadox/platform-web-library/people-operation";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { OWNER_ROLE_CONFIGURATION } from "@sharadox/platform-web-library/test-owner-role-configuration";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const MISSING = "0195f2a4-0000-7000-8000-000000000001";
let test_: TestPlatformServer;
let options: PlatformApiOptions;
let administrator: TestPlatformCaller;
let staleAdministrator: TestPlatformCaller;
let manager: TestPlatformCaller;
let manufacturer: TestPlatformCaller;
let client: TestPlatformCaller;
const sent: PlatformMessage[] = [];

const call = async (caller: TestPlatformCaller, path: string, input: unknown = {}) => {
  const response = await answerPlatformApi(
    new Request(`https://platform.example.com${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${caller.token}` },
      body: JSON.stringify(input),
    }),
    options,
  );
  return { status: response.status, body: await response.json() };
};

beforeAll(async () => {
  test_ = await createTestPlatformServer(OWNER_ROLE_CONFIGURATION);
  const send = async (message: PlatformMessage) => void sent.push(message);
  options = { server: test_.server, registry: createPlatformRegistry(test_.server, { send }) };
  const fresh = new Date(Date.now() + 60_000);
  const agent = { type: "artificial-intelligence" as const, authenticatedAt: fresh };
  administrator = await test_.createCaller("micael", { ...agent, roles: ["administrator"] });
  staleAdministrator = await test_.createCaller("micael-later", {
    type: "artificial-intelligence",
    roles: ["administrator"],
  });
  manager = await test_.createCaller("vera", { ...agent, roles: ["manager"] });
  manufacturer = await test_.createCaller("nilson", { ...agent, roles: ["manufacturer"] });
  client = await test_.createCaller("eva", agent);
});
afterAll(() => test_.close());

test("lists an account whose Email matches several clients, and links the one staff choose", async () => {
  const rui = await test_.createCaller("rui");
  const applicationId = test_.applicationId;
  await onAccountPath(test_.platform.database, (database) =>
    joinTestApplication(database, { accountId: rui.accountId, applicationId }),
  );
  const database = test_.platform.database;
  const person = await createParty(database, { name: "Rui", kind: "person", emails: ["rui@example.com"] });
  const company = await createParty(database, { name: "Rui Lda.", kind: "company", emails: ["rui@example.com"] });
  await linkAccountParty(test_.server, rui.accountId);
  const { body } = await call(manager, "/api/party-choice/list");
  expect(body.result).toEqual({
    items: [
      {
        partyChoiceId: expect.any(String),
        accountId: rui.accountId,
        name: expect.any(String),
        identifier: "rui",
        emails: ["rui@example.com"],
        parties: [
          { partyId: person, name: "Rui" },
          { partyId: company, name: "Rui Lda." },
        ],
        createdAt: expect.any(String),
      },
    ],
    nextCursor: null,
  });
  const { partyChoiceId } = body.result.items[0];
  expect((await call(manager, "/api/party-choice/resolve", { partyChoiceId, partyId: MISSING })).body).toEqual({
    refused: "party-choice-party-unknown",
    detail: { partyId: MISSING },
  });
  expect(await call(manager, "/api/party-choice/resolve", { partyChoiceId, partyId: company })).toEqual({
    status: 200,
    body: { result: null },
  });
  expect(sent).toContainEqual({ identifier: "your-work-is-here", audience: "client", subjectId: company, jobId: null });
  expect((await call(manager, "/api/party-choice/list")).body.result.items).toEqual([]);
  expect((await call(manager, "/api/party-choice/resolve", { partyChoiceId, partyId: company })).body).toEqual({
    refused: "party-choice-missing",
    detail: { partyChoiceId },
  });
  // The client sees its work now.
  expect(
    await database.selectFrom("party_account").select("party_id").where("account_id", "=", rui.accountId).execute(),
  ).toEqual([{ party_id: company }]);
});

test("finds an account by its exact Identifier or verified Email, never a part of one", async () => {
  const nilson = {
    accountId: manufacturer.accountId,
    name: expect.any(String),
    identifier: "nilson",
    staffMemberId: null,
  };
  expect((await call(administrator, "/api/account/list", { identifier: "NILSON" })).body.result.items).toEqual([
    nilson,
  ]);
  expect((await call(administrator, "/api/account/list", { email: "Nilson@Example.com" })).body.result.items).toEqual([
    nilson,
  ]);
  expect((await call(administrator, "/api/account/list", { identifier: "nil" })).body.result.items).toEqual([]);
  expect((await call(administrator, "/api/account/list", { email: "nil@example.com" })).body.result.items).toEqual([]);
  expect((await call(administrator, "/api/account/list", {})).status).toBe(400);
  // Linked to a staff member, it says which.
  const { staffMemberId } = (await call(administrator, "/api/staff/create", { name: "Nilson Tavares" })).body.result;
  await call(administrator, "/api/staff/link", { staffMemberId, accountId: manufacturer.accountId });
  expect(
    (await call(administrator, "/api/account/list", { identifier: "nilson" })).body.result.items[0].staffMemberId,
  ).toBe(staffMemberId);
});

test("gives and takes the configured staff Roles, as system administration only", async () => {
  const gelson = await test_.createCaller("gelson");
  expect((await call(administrator, "/api/staff/role-list", { accountId: gelson.accountId })).body.result).toEqual({
    items: [],
    nextCursor: null,
  });
  expect(
    await call(administrator, "/api/staff/role-add", { accountId: gelson.accountId, role: "manufacturer" }),
  ).toEqual({
    status: 200,
    body: { result: null },
  });
  await call(administrator, "/api/staff/role-add", { accountId: gelson.accountId, role: "manufacturer" });
  await call(administrator, "/api/staff/role-add", { accountId: gelson.accountId, role: "manager" });
  expect(
    (await call(administrator, "/api/staff/role-list", { accountId: gelson.accountId })).body.result.items,
  ).toEqual(["manager", "manufacturer"]);
  await call(administrator, "/api/staff/role-remove", { accountId: gelson.accountId, role: "manager" });
  expect(
    (await call(administrator, "/api/staff/role-list", { accountId: gelson.accountId })).body.result.items,
  ).toEqual(["manufacturer"]);
  for (const refused of ["example-platform-index", "example-platform-ban", "owner"])
    expect(
      (await call(administrator, "/api/staff/role-add", { accountId: gelson.accountId, role: refused })).body,
    ).toEqual({
      refused: "role-unknown",
      detail: { role: refused },
    });
  expect((await call(administrator, "/api/staff/role-add", { accountId: MISSING, role: "manager" })).body).toEqual({
    refused: "account-missing",
    detail: { accountId: MISSING },
  });
});

test("answers role-unknown for a declared Role the account system doesn't have yet", async () => {
  const server = {
    ...test_.server,
    configuration: {
      ...OWNER_ROLE_CONFIGURATION,
      roles: [...OWNER_ROLE_CONFIGURATION.roles, { identifier: "ghost", actions: {} }],
    },
  };
  const operations = createPeopleOperations(server);
  for (const name of ["staff-role-add", "staff-role-remove"] as const)
    await expect(
      operations[name].run(test_.platform.database, { accountId: client.accountId, role: "ghost" }),
    ).rejects.toMatchObject({ reason: "role-unknown" });
});

test("keeps choices to client staff, accounts and Roles to system administration", async () => {
  const input = { accountId: client.accountId, role: "manager" };
  expect((await call(manager, "/api/staff/role-add", input)).status).toBe(403);
  expect((await call(manager, "/api/account/list", { identifier: "eva" })).status).toBe(403);
  expect((await call(manager, "/api/staff/role-list", { accountId: client.accountId })).status).toBe(403);
  expect((await call(staleAdministrator, "/api/staff/role-add", input)).body).toEqual({ refused: "authentication" });
  for (const caller of [manufacturer, client]) {
    expect((await call(caller, "/api/party-choice/list")).status).toBe(403);
    expect((await call(caller, "/api/party-choice/resolve", { partyChoiceId: MISSING, partyId: MISSING })).status).toBe(
      403,
    );
    expect((await call(caller, "/api/account/list", { identifier: "eva" })).status).toBe(403);
    expect((await call(caller, "/api/staff/role-add", input)).status).toBe(403);
  }
});
