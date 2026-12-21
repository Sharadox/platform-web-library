import { expect, test } from "vitest";
import { WAYS } from "@sharadox/account-web-library/way";
import { PLATFORM_ACTIONS, PLATFORM_INDEX_ROLE } from "@sharadox/platform-web-library/platform-action";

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
  expect(identifiers).toHaveLength(24);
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
});

test("the Index Role lets every account use its own work and referrals", () => {
  expect(PLATFORM_INDEX_ROLE).toEqual({
    identifier: "index",
    actions: { "own-work": ["read", "write"], "own-referral": ["create", "read"] },
  });
});
