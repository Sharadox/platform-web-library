import { afterAll, beforeAll, expect, test } from "vitest";
import { createPlatformApiRoute } from "@sharadox/platform-web-library/platform-api-route";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ADDRESS = "https://platform.example.com/api/job/list";

let test_: TestPlatformServer;
let agent: TestPlatformCaller;

beforeAll(async () => {
  test_ = await createTestPlatformServer();
  agent = await test_.createCaller("agent", { roles: ["administration"], type: "artificial-intelligence" });
});
afterAll(() => test_.close());

test("serves GET and POST for every operation, with the registry made once or given", async () => {
  const headers = { authorization: `Bearer ${agent.token}` };
  const route = createPlatformApiRoute(test_.server, {
    cookieNames: { access: "access", current: "access-current" },
  });
  expect((await route.GET(new Request(ADDRESS, { headers }))).status).toBe(200);
  expect((await route.POST(new Request(ADDRESS, { method: "POST", headers, body: "{}" }))).status).toBe(200);
  const given = createPlatformApiRoute(test_.server, { registry: createPlatformRegistry(test_.server) });
  expect((await given.GET(new Request(ADDRESS, { headers }))).status).toBe(200);
  expect((await createPlatformApiRoute(test_.server).GET(new Request(ADDRESS))).status).toBe(401);
});
