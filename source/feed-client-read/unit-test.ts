import { expect, test } from "vitest";
import { readFeedClientNames } from "@sharadox/platform-web-library/feed-client-read";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";

const feedOf = (clientIds: string[]): PlatformFeed =>
  ({
    feed: { now: clientIds.map((clientId) => ({ task: { clientId } })), next: [], onHold: [], assignedToOthers: [] },
    names: { taskTypes: {}, items: {} },
  }) as unknown as PlatformFeed;

test("the names of the feed's clients, each read once; those the person may not read left out", async () => {
  const asked: unknown[] = [];
  const screen = createFixtureScreen({
    results: {
      "party-read": (input: unknown) => {
        asked.push(input);
        if ((input as { partyId: string }).partyId === "hidden") throw new Error("authorization");
        return { name: `Client ${(input as { partyId: string }).partyId}` };
      },
    },
  });
  expect(await readFeedClientNames(screen, Promise.resolve(feedOf(["a", "b", "a", "hidden"])))).toEqual({
    a: "Client a",
    b: "Client b",
  });
  expect(asked).toEqual([{ partyId: "a" }, { partyId: "b" }, { partyId: "hidden" }]);
});

test("a feed that couldn't be read has no names", async () => {
  expect(await readFeedClientNames(createFixtureScreen(), Promise.reject(new Error("refused")))).toEqual({});
});
