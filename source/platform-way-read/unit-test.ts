import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformWays } from "@sharadox/platform-web-library/platform-way-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
let workshop: Access;

beforeAll(async () => {
  test_ = await createTestPlatformServer();
  const caller = await test_.createCaller("rita", { roles: ["workshop"] });
  workshop = (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: caller.token, applicationIdentifier: "example" }),
  ))!;
});
afterAll(() => test_.close());

test("answers each way the account may do, by `action:way`", async () => {
  expect(
    await readPlatformWays(test_.server, workshop, [
      { action: "assigned-task", way: "write" },
      { action: "job", way: "create" },
    ]),
  ).toEqual({ "assigned-task:write": true, "job:create": false });
});

test("no Access may do nothing, and no question answers nothing", async () => {
  expect(await readPlatformWays(test_.server, null, [{ action: "job", way: "read" }])).toEqual({ "job:read": false });
  expect(await readPlatformWays(test_.server, workshop, [])).toEqual({});
});

test("a way that only needs a fresh Authentication is the account's: the screen shows it, the server asks to confirm", async () => {
  const caller = await test_.createCaller("micael", { roles: ["administration"] });
  const office = (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: caller.token, applicationIdentifier: "example" }),
  ))!;
  expect(
    await readPlatformWays(test_.server, office, [
      { action: "configuration", way: "write" },
      { action: "configuration", way: "read" },
    ]),
  ).toEqual({ "configuration:write": true, "configuration:read": true });
  expect(await readPlatformWays(test_.server, workshop, [{ action: "configuration", way: "write" }])).toEqual({
    "configuration:write": false,
  });
});
