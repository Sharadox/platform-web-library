import { expect, test } from "vitest";
import { readScanTarget } from "@sharadox/platform-web-library/scan-target-read";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";

const ITEM = { id: "item-1", jobId: "job-1", description: "Three-seat sofa" };
const LOCATION = { id: "location-1", code: "F-03", labelCode: "7K3MQXZ9", items: [] };

test("an item's label names the item, asked as typed", async () => {
  const asked: unknown[] = [];
  const screen = createFixtureScreen({
    results: {
      "item-label-read": (input: unknown) => (asked.push(input), ITEM),
      "storage-location-read": (input: unknown) => (asked.push(input), LOCATION),
    },
  });
  expect(await readScanTarget(screen, "7k3m-qxz9")).toEqual({ kind: "item", item: ITEM });
  expect(asked).toEqual([{ code: "7k3m-qxz9" }, { labelCode: "7K3MQXZ9" }]);
});

test("a storage location's label names the location", async () => {
  const screen = createFixtureScreen({ results: { "storage-location-read": LOCATION } });
  expect(await readScanTarget(screen, "7K3MQXZ9")).toEqual({ kind: "location", location: LOCATION });
});

test("a code naming nothing the person may read is nothing; one that can't be a label isn't even asked for", async () => {
  expect(await readScanTarget(createFixtureScreen(), "7K3MQXZ9")).toEqual({ kind: "none", code: "7K3MQXZ9" });
  const asked: string[] = [];
  const screen = createFixtureScreen({
    results: { "storage-location-read": () => (asked.push("location"), LOCATION) },
  });
  expect(await readScanTarget(screen, "not-a-label-code")).toEqual({ kind: "none", code: "not-a-label-code" });
  expect(asked).toEqual([]);
});
