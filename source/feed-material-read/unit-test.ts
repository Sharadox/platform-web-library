import { expect, test } from "vitest";
import { readFeedMaterials, readShownMaterials } from "@sharadox/platform-web-library/feed-material-read";
import { pageOf } from "@sharadox/platform-web-library/test-fixture/operation-answer";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { TaskMaterial } from "@sharadox/platform-web-library/task-material-read/type";

const task = (id: string, jobId: string) => ({ task: { id, jobId, clientId: "client-1" } });
const FEED = {
  feed: {
    now: [task("task-1", "job-1"), task("task-2", "job-1")],
    next: [task("task-3", "job-2")],
    onHold: [],
    assignedToOthers: [task("task-4", "job-3")],
  },
  names: { taskTypes: {}, items: {} },
} as unknown as PlatformFeed;

const material = (fields: Partial<TaskMaterial>): TaskMaterial => ({
  id: "material-1",
  taskId: "task-1",
  itemId: "item-1",
  jobId: "job-1",
  stockItemId: "stock-1",
  name: "Linen Fabric, Natural",
  sku: "LIN-01",
  unit: "meter",
  quantity: 6.5,
  supplierOrderLineId: null,
  state: "in-stock",
  expectedOn: null,
  places: [],
  ...fields,
});

const PLACE = {
  storageLocationId: "location-1",
  warehouseId: "warehouse-1",
  warehouseIdentifier: "workshop",
  quantity: 20,
};

test("one task-material-list per job of the feed, each task's materials as MaterialLocation shows them", async () => {
  const reads: unknown[] = [];
  const screen = createFixtureScreen({
    locale: "pt",
    words: { "platform.warehouse.workshop": "Oficina" },
    results: {
      "task-material-list": (input: { jobId?: string }) => {
        reads.push(input);
        if (input.jobId === "job-1")
          return pageOf("task-material-list", [
            material({
              places: [
                { ...PLACE, code: "F-03" },
                { ...PLACE, code: "F-04" },
              ],
            }),
            material({
              id: "material-2",
              taskId: "task-2",
              name: "Foam",
              unit: "piece",
              quantity: 1,
              state: "pending",
              supplierOrderLineId: "line-1",
              expectedOn: "2027-01-20",
            }),
            material({ id: "material-3", taskId: "task-9", name: "Not in the feed" }),
          ]);
        if (input.jobId === "job-2")
          return pageOf("task-material-list", [
            material({
              id: "material-4",
              taskId: "task-3",
              places: [{ ...PLACE, warehouseIdentifier: "shop", code: "A-01" }],
            }),
          ]);
        return pageOf("task-material-list", []);
      },
    },
  });
  expect(await readFeedMaterials(screen, Promise.resolve(FEED))).toEqual({
    "task-1": [
      {
        name: "Linen Fabric, Natural",
        quantity: "6,5 m",
        state: "in-stock",
        expectedOn: null,
        warehouse: "Oficina",
        code: "F-03",
      },
    ],
    "task-2": [
      { name: "Foam", quantity: "1 peça", state: "pending", expectedOn: "2027-01-20", warehouse: null, code: null },
    ],
    "task-3": [
      {
        name: "Linen Fabric, Natural",
        quantity: "6,5 m",
        state: "in-stock",
        expectedOn: null,
        warehouse: "shop",
        code: "A-01",
      },
    ],
  });
  expect(reads).toEqual([{ jobId: "job-1" }, { jobId: "job-2" }, { jobId: "job-3" }]);
});

test("a job the person may not read whole: each of its tasks read by itself (their own, assigned-task:read)", async () => {
  const reads: unknown[] = [];
  const screen = createFixtureScreen({
    results: {
      "task-material-list": (input: { jobId?: string; taskId?: string }) => {
        reads.push(input);
        if (input.jobId) throw new Error("refused");
        if (input.taskId === "task-2") throw new Error("refused");
        return pageOf("task-material-list", [material({ taskId: input.taskId! })]);
      },
    },
  });
  const materials = await readFeedMaterials(screen, Promise.resolve(FEED));
  expect(Object.keys(materials).sort()).toEqual(["task-1", "task-3", "task-4"]);
  expect(materials["task-1"]![0]!.quantity).toBe("6.5 m");
  expect(reads).toContainEqual({ taskId: "task-1" });
  expect(reads).toContainEqual({ taskId: "task-2" });
});

test("a feed that couldn't be read: no materials", async () => {
  const screen = createFixtureScreen();
  expect(await readFeedMaterials(screen, Promise.reject(new Error("refused")))).toEqual({});
});

test("a job's or an item's tasks' materials by task, as MaterialLocation shows them; none when refused", async () => {
  const screen = createFixtureScreen({
    locale: "en",
    words: {},
    results: {
      "task-material-list": (input: { jobId?: string; itemId?: string }) =>
        input.jobId === "job-1"
          ? pageOf("task-material-list", [material({ places: [{ ...PLACE, code: "F-03" }] })])
          : (() => {
              throw new Error("scope");
            })(),
    },
  });
  expect(await readShownMaterials(screen, { jobId: "job-1" })).toEqual({
    "task-1": [
      {
        name: "Linen Fabric, Natural",
        quantity: "6.5 m",
        state: "in-stock",
        expectedOn: null,
        warehouse: "workshop",
        code: "F-03",
      },
    ],
  });
  expect(await readShownMaterials(screen, { itemId: "item-9" })).toEqual({});
});
