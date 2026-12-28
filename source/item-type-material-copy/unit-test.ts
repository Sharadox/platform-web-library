import { afterAll, beforeAll, expect, test } from "vitest";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { writeItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-write";
import { copyItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-copy";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
let linenId: string;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
  const { database } = test_.server;
  ({ id: linenId } = await createStockItem(
    database,
    { name: "Linen", sku: "LIN-NAT", unit: "meter" },
    { currency: "EUR" },
  ));
  await writeItemTypeMaterials(database, [
    {
      identifier: "curtain",
      materials: [
        { stockItem: "lin-nat", required: true },
        { required: false },
        { stockItem: "RAIL-9", required: false },
      ],
    },
  ]);
});
afterAll(() => test_.close());

const materials = (taskIds: string[]) =>
  test_.server.database
    .selectFrom("task_material")
    .select(["task_id", "stock_item_id", "quantity"])
    .where("task_id", "in", taskIds)
    .execute();

test("puts each new item's usual materials of the catalogue on its first task, the item's quantity of each, once", async () => {
  const { database } = test_.server;
  const job = await createTestAcceptedJob(test_, [
    { itemType: "curtain", quantity: 2.5, unitAmount: 10_000 },
    { itemType: "cushion", quantity: 1, unitAmount: 2000 },
  ]);
  const [curtainId] = job.itemIds as [string];
  const first = await database
    .selectFrom("task_item")
    .innerJoin("task", "task.id", "task_item.task_id")
    .select("task.id")
    .where("task_item.item_id", "=", curtainId)
    .orderBy("task.position")
    .executeTakeFirstOrThrow();
  const created = await copyItemTypeMaterials(database, job.taskIds);
  expect(created).toHaveLength(1);
  expect((await materials(job.taskIds)).map((row) => [row.task_id, row.stock_item_id, Number(row.quantity)])).toEqual([
    [first.id, linenId, 2.5],
  ]);
  expect(await copyItemTypeMaterials(database, job.taskIds)).toEqual([]);
  expect(await materials(job.taskIds)).toHaveLength(1);
  expect(await copyItemTypeMaterials(database, [])).toEqual([]);
});
