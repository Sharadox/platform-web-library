import { afterAll, beforeAll, expect, test } from "vitest";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { may } from "@sharadox/account-web-library/authorization-check";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;

beforeAll(async () => {
  test_ = await createTestPlatformServer();
});
afterAll(() => test_.close());

const ask = (token: string, applicationIdentifier: string, actionIdentifier: string, way: "read" | "write") =>
  onAccountPath(test_.platform.database, async (database) => {
    const access = (await readAccess(database, { token, applicationIdentifier }))!;
    return may(database, { access, applicationIdentifier: "example-platform", actionIdentifier, way });
  });

test("sets the platform's Application up with its Actions, Roles and owner", async () => {
  expect(Object.keys(test_.roleIds).sort()).toEqual([
    "administration",
    "example-platform-index",
    "installer",
    "workshop",
  ]);
  expect(test_.server.configuration.application.identifier).toBe("example-platform");
  expect(test_.server.database).toBe(test_.platform.database);
});

test("signs a person in on the parent, with the platform Roles given", async () => {
  const rita = await test_.createCaller("rita", { roles: ["workshop"] });
  expect(await ask(rita.token, "example", "assigned-task", "write")).toEqual({ allowed: true });
  expect(await ask(rita.token, "example", "job", "write")).toMatchObject({ allowed: false });
  expect(await ask(rita.token, "example", "own-work", "read")).toEqual({ allowed: true });
});

test("gives an agent an Access of the platform itself, limited when told", async () => {
  const agent = await test_.createCaller("agent", {
    roles: ["administration"],
    type: "artificial-intelligence",
    authorizations: [{ action: "job", way: "read" }],
    authenticatedAt: new Date(),
  });
  expect(await ask(agent.token, "example-platform", "job", "read")).toEqual({ allowed: true });
  expect(await ask(agent.token, "example-platform", "job", "write")).toMatchObject({ allowed: false });
});
