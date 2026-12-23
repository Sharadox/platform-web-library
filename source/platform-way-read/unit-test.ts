import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { readPlatformWays } from "@sharadox/platform-web-library/platform-way-read";
import { createPlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory";
import { PLATFORM_AREAS } from "@sharadox/platform-web-library/platform-area";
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

/** The statements sent to the database while `work` runs, by their text. */
async function recordStatements(work: () => Promise<unknown>): Promise<string[]> {
  const sent: string[] = [];
  let prototype = Object.getPrototypeOf(test_.server.database.getExecutor()) as Record<string, unknown> | null;
  while (prototype && !Object.hasOwn(prototype, "executeQuery")) prototype = Object.getPrototypeOf(prototype);
  const original = prototype!.executeQuery as (...input: unknown[]) => unknown;
  prototype!.executeQuery = function (this: unknown, ...input: unknown[]) {
    sent.push((input[0] as { sql: string }).sql);
    return original.apply(this, input);
  };
  try {
    await work();
  } finally {
    prototype!.executeQuery = original;
  }
  return sent;
}

// The menu asks every area's read ways on every page (some 24): one by one, each was its own transaction of five
// statements, some 145 round trips to the database before a page could show its areas.
test("asks every way at once, in a few statements however many, and keeps the answers in the memory", async () => {
  const ways = PLATFORM_AREAS.flatMap((area) => area.read);
  const one = await readPlatformWays(test_.server, workshop, ways);
  const memory = createPlatformCallMemory();
  let together: Record<string, boolean> = {};
  const sent = await recordStatements(async () => {
    together = await readPlatformWays(test_.server, workshop, ways, memory);
  });
  expect(together).toEqual(one);
  expect(one["assigned-task:read"]).toBe(true);
  expect(sent.length).toBeLessThanOrEqual(10);
  expect(memory.ways.size).toBe(new Set(ways.map(({ action, way }) => `${action}:${way}`)).size);
  // Asked again with the memory, nothing is sent.
  expect(await recordStatements(() => readPlatformWays(test_.server, workshop, ways, memory))).toEqual([]);
});
