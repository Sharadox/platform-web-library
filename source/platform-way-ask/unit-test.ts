import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { createPlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory";
import { askPlatformWay } from "@sharadox/platform-web-library/platform-way-ask";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
let worker: Access;

beforeAll(async () => {
  test_ = await createTestPlatformServer(EXAMPLE_PLATFORM_CONFIGURATION);
  const caller = await test_.createCaller("worker", { roles: ["installer"] });
  worker = (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: caller.token, applicationIdentifier: "example" }),
  ))!;
});
afterAll(() => test_.close());

test("the account system's answer, asked once per memory and every time without one", async () => {
  const memory = createPlatformCallMemory();
  const first = askPlatformWay(test_.server, worker, "job", "create", memory);
  expect(askPlatformWay(test_.server, worker, "job", "create", memory)).toBe(first);
  expect(await first).toMatchObject({ allowed: false });
  expect(await askPlatformWay(test_.server, worker, "appointment", "write")).toMatchObject({ allowed: true });
  expect([...memory.ways.keys()]).toEqual(["job:create"]);
});
