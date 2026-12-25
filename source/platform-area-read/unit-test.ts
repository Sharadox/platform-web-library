import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { runPlatformOperation } from "@sharadox/platform-web-library/platform-operation-run";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { readPlatformAreaKeys } from "@sharadox/platform-web-library/platform-area-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

/** A Role permitting every way of every staff Action. */
const OFFICE: PlatformRole = {
  identifier: "office-test",
  actions: Object.fromEntries(
    PLATFORM_ACTIONS.filter((action) => !action.identifier.startsWith("own-")).map((action) => [
      action.identifier,
      Object.keys(action.ways) as Way[],
    ]),
  ),
};
/** A Role doing only its assigned tasks. */
const WORKER: PlatformRole = { identifier: "worker-test", actions: { "assigned-task": ["read", "write"] } };

let test_: TestPlatformServer;
const access = async (caller: TestPlatformCaller) =>
  (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: caller.token, applicationIdentifier: "example" }),
  ))!;

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, OFFICE, WORKER],
  });
});
afterAll(() => test_.close());

test("staff see the areas their Roles may read, in the menu's order", async () => {
  const rita = await test_.createCaller("rita", { roles: ["worker-test"] });
  expect(await readPlatformAreaKeys(test_.server, await access(rita))).toEqual(["home", "feed", "scan"]);
  const office = await test_.createCaller("office", { roles: ["office-test"] });
  expect(await readPlatformAreaKeys(test_.server, await access(office))).toEqual([
    "home",
    "feed",
    "scan",
    "job",
    "client",
    "lead",
    "schedule",
    "stock",
    "finance",
    "report",
    "referral",
    "configuration",
  ]);
});

test("a client's own areas show only once the account is linked to a Party", async () => {
  const eva = await test_.createCaller("eva");
  expect(await readPlatformAreaKeys(test_.server, await access(eva))).toEqual([]);
  const manager = await test_.createCaller("manager", { roles: ["office-test"] });
  const registry = createPlatformRegistry(test_.server, { roleIds: test_.roleIds });
  const managerAccess = await access(manager);
  const created = await runPlatformOperation({
    server: test_.server,
    registry,
    access: managerAccess,
    name: "party-create",
    input: { name: "Eva", kind: "person", roles: ["client"] },
  });
  const { partyId } = (created as { result: { partyId: string } }).result;
  await runPlatformOperation({
    server: test_.server,
    registry,
    access: managerAccess,
    name: "party-link",
    input: { partyId, accountId: eva.accountId },
  });
  expect(await readPlatformAreaKeys(test_.server, await access(eva))).toEqual(["home", "work", "yourReferral"]);
});

test("no Access reads no area", async () => {
  expect(await readPlatformAreaKeys(test_.server, null)).toEqual([]);
});

test("with a page's memory, the menu's ways are the page's: asked once for both", async () => {
  const { createPlatformCallMemory } = await import("@sharadox/platform-web-library/platform-call-memory");
  const rita = await access(await test_.createCaller("rita-memory", { roles: ["worker-test"] }));
  const memory = createPlatformCallMemory();
  expect(await readPlatformAreaKeys(test_.server, rita, memory)).toEqual(["home", "feed", "scan"]);
  expect(await memory.ways.get("assigned-task:read")).toEqual({ allowed: true });
});
