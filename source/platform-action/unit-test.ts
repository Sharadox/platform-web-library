import { expect, test } from "vitest";
import { WAYS } from "@sharadox/account-web-library/way";
import {
  PLATFORM_ACTIONS,
  PLATFORM_EVERY_WAY,
  everyWayBut,
  platformBanRole,
  platformIndexRole,
} from "@sharadox/platform-web-library/platform-action";

const ways = (identifier: string) => {
  const action = PLATFORM_ACTIONS.find((candidate) => candidate.identifier === identifier)!;
  return WAYS.filter((way) => action.ways[way]).map(
    (way) => `${way}${action.ways[way]!.requiresAuthentication ? "!" : ""}`,
  );
};

test("declares the plan's Actions, each a kebab-case noun once", () => {
  const identifiers = PLATFORM_ACTIONS.map((action) => action.identifier);
  expect(new Set(identifiers).size).toBe(identifiers.length);
  for (const identifier of identifiers) expect(identifier).toMatch(/^[a-z]+(-[a-z]+)*$/);
  expect(identifiers).toHaveLength(29);
});

test("gives each Action its ways, a fresh Authentication where money or the configuration moves", () => {
  expect(ways("job")).toEqual(["create", "read", "write", "delete"]);
  expect(ways("assigned-task")).toEqual(["read", "write"]);
  expect(ways("priority")).toEqual(["write"]);
  expect(ways("payment")).toEqual(["create", "read", "delete!"]);
  expect(ways("invoice")).toEqual(["create", "read", "delete!"]);
  expect(ways("referral")).toEqual(["create", "read", "write!", "delete"]);
  expect(ways("staff")).toEqual(["read", "write!"]);
  expect(ways("configuration")).toEqual(["read", "write!"]);
  expect(ways("report")).toEqual(["read"]);
  expect(ways("own-work")).toEqual(["read", "write"]);
  expect(ways("own-referral")).toEqual(["create", "read"]);
  // The owner's Roles (2026-12-21): the workshop's view of open jobs, receiving goods apart from the rest of stock,
  // a stock use apart, and system administration apart from the staff's business data.
  expect(ways("open-job")).toEqual(["read"]);
  expect(ways("stock-arrival")).toEqual(["create", "read"]);
  expect(ways("stock-use")).toEqual(["write"]);
  expect(ways("staff-access")).toEqual(["read", "write!"]);
  expect(ways("platform-setting")).toEqual(["read", "write!"]);
});

test("every way of every Action, or of all but some: the administrator's and the manager's", () => {
  expect(Object.keys(PLATFORM_EVERY_WAY)).toHaveLength(29);
  expect(PLATFORM_EVERY_WAY.payment).toEqual(["create", "read", "delete"]);
  const manager = everyWayBut(["staff-access", "platform-setting", "payment:delete"]);
  expect(manager["staff-access"]).toBeUndefined();
  expect(manager["platform-setting"]).toBeUndefined();
  expect(manager.payment).toEqual(["create", "read"]);
  expect(manager.job).toEqual(["create", "read", "write", "delete"]);
});

test("the Index Role lets every account use its own work and referrals; it and the Ban Role carry the platform's prefix", () => {
  const configuration = { application: { identifier: "a", parentIdentifier: "b", rolePrefix: "platform" } };
  expect(platformIndexRole(configuration)).toEqual({
    identifier: "platform-index",
    actions: { "own-work": ["read", "write"], "own-referral": ["create", "read"] },
  });
  expect(platformBanRole(configuration)).toBe("platform-ban");
});
