import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readHomeDestination } from "@sharadox/platform-web-library/home-destination-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const WORKER: PlatformRole = { identifier: "worker-test", actions: { "assigned-task": ["read", "write"] } };
const OFFICE: PlatformRole = { identifier: "office-test", actions: { job: ["read"], "assigned-task": ["read"] } };

let test_: TestPlatformServer;
const access = async (caller: TestPlatformCaller) =>
  (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: caller.token, applicationIdentifier: "example" }),
  ))!;

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, WORKER, OFFICE],
  });
});
afterAll(() => test_.close());

test("signed out, the welcome page stays (no destination)", async () => {
  expect(await readHomeDestination(test_.server, null, { locale: "en" })).toBeNull();
});

test("staff go on to their Home (or, on a site without one, their first area)", async () => {
  const rita = await test_.createCaller("rita", { roles: ["worker-test"] });
  expect(await readHomeDestination(test_.server, await access(rita), { locale: "en" })).toBe("/en/home");
  expect(await readHomeDestination(test_.server, await access(rita), { locale: "en", areas: ["feed", "scan"] })).toBe(
    "/en/feed",
  );
  // Only the areas the site has pages for count.
  const office = await test_.createCaller("office", { roles: ["office-test"] });
  expect(await readHomeDestination(test_.server, await access(office), { locale: "pt", areas: ["job"] })).toBe(
    "/pt/job",
  );
});

test("a signed-in client goes to Home once linked to a Party, to Your Work (which says how) before", async () => {
  const eva = await test_.createCaller("eva");
  expect(await readHomeDestination(test_.server, await access(eva), { locale: "en" })).toBe("/en/work");
  const partyId = await createParty(test_.platform.database, { name: "Eva", kind: "person", roles: ["client"] });
  await linkParty(test_.platform.database, { partyId, accountId: eva.accountId });
  expect(await readHomeDestination(test_.server, await access(eva), { locale: "pt" })).toBe("/pt/home");
});

test("a person whose Parties are only referrers goes to Your Referrals, not to an empty Your Work", async () => {
  const rui = await test_.createCaller("rui-referrer");
  const partyId = await createParty(test_.platform.database, { name: "Rui", kind: "person", roles: ["referrer"] });
  await linkParty(test_.platform.database, { partyId, accountId: rui.accountId });
  expect(await readHomeDestination(test_.server, await access(rui), { locale: "en" })).toBe("/en/your-referral");
  // Once also a client, their work comes first again.
  const both = await test_.createCaller("rui-both");
  const client = await createParty(test_.platform.database, {
    name: "Rui Both",
    kind: "person",
    roles: ["referrer", "client"],
  });
  await linkParty(test_.platform.database, { partyId: client, accountId: both.accountId });
  expect(await readHomeDestination(test_.server, await access(both), { locale: "en" })).toBe("/en/home");
});

// The seed's referrer (Rui Costa, the test-referrer account's Email) isn't linked when the account first comes home:
// the link is made after the first area's answer, so the home must not wait for it (test-referrer landed on Your Work).
test("a referrer not linked yet, whose verified Email is a referrer Party's (and no client's), goes to Your Referrals", async () => {
  const caller = await test_.createCaller("rui-costa");
  await createParty(test_.platform.database, {
    name: "Rui Costa",
    kind: "person",
    roles: ["referrer"],
    emails: ["rui-costa@example.com"],
  });
  expect(await readHomeDestination(test_.server, await access(caller), { locale: "en" })).toBe("/en/your-referral");
  // Only the areas the site has pages for: without Your Referrals, Your Work.
  expect(await readHomeDestination(test_.server, await access(caller), { locale: "en", areas: ["work"] })).toBe(
    "/en/work",
  );
  // An Email of a client too (or of several Parties, which staff choose between): Your Work, as before.
  const both = await test_.createCaller("ana-both");
  for (const roles of [["referrer"], ["client"]] as const)
    await createParty(test_.platform.database, {
      name: "Ana",
      kind: "person",
      roles: [...roles],
      emails: ["ana-both@example.com"],
    });
  expect(await readHomeDestination(test_.server, await access(both), { locale: "en" })).toBe("/en/work");
});
