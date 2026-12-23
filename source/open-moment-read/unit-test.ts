import { afterAll, beforeAll, expect, test } from "vitest";
import { zonedParts } from "@sharadox/time-web-library/zoned-time";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { readOpenMoment } from "@sharadox/platform-web-library/open-moment-read";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const LISBON = "Europe/Lisbon";
const CHRISTMAS = [{ from: "2026-12-23", to: "2027-01-03" }];

test("a moment in a closure moves to the start of the first day after it; any other stays", () => {
  const during = new Date("2026-12-23T10:00:00Z");
  expect(readOpenMoment(during, CHRISTMAS, LISBON)).toEqual(new Date("2027-01-04T00:00:00Z"));
  const open = new Date("2026-12-22T10:00:00Z");
  expect(readOpenMoment(open, CHRISTMAS, LISBON)).toBe(open);
  // Closures one after the other are skipped together.
  expect(readOpenMoment(during, [...CHRISTMAS, { from: "2027-01-04", to: "2027-01-05" }], LISBON)).toEqual(
    new Date("2027-01-06T00:00:00Z"),
  );
  expect(readOpenMoment(during, [], LISBON)).toBe(during);
});

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let planner: TestPlatformCaller;

beforeAll(async () => {
  const today = zonedParts(new Date(), LISBON).date;
  const later = new Date(Date.parse(`${today}T12:00:00Z`) + 9 * 86_400_000).toISOString().slice(0, 10);
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    scheduling: { ...EXAMPLE_PLATFORM_CONFIGURATION.scheduling, closures: [{ from: today, to: later }] },
    roles: [
      ...EXAMPLE_PLATFORM_CONFIGURATION.roles,
      { identifier: "planner", actions: { appointment: ["create", "read", "write", "delete"] } },
    ],
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  planner = await test_.createCaller("ana", { roles: ["planner"], type: "artificial-intelligence" });
});
afterAll(() => test_.close());

test("the slots suggested start on the first open day after a closure", async () => {
  const response = await answerPlatformApi(
    new Request("https://platform.example.com/api/appointment/slot-suggest", {
      method: "POST",
      headers: { authorization: `Bearer ${planner.token}` },
      body: JSON.stringify({ count: 3 }),
    }),
    options,
  );
  const { result } = await response.json();
  const closed = test_.server.configuration.scheduling.closures![0]!.to;
  expect(result.slots).toHaveLength(3);
  for (const slot of result.slots) expect(zonedParts(new Date(slot.startsAt), LISBON).date > closed).toBe(true);
});
