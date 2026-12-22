import type { Kysely } from "kysely";
import { z } from "zod";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { createStockOperations } from "@sharadox/stock-web-library/stock-operation";
import { createStockReservation } from "@sharadox/stock-web-library/stock-reservation-create";
import { listStockReservations } from "@sharadox/stock-web-library/stock-reservation-list";
import { readItemTypeMaterials } from "@sharadox/platform-web-library/item-type-material-read";
import { readStockUnits } from "@sharadox/platform-web-library/stock-unit-read";
import { readTaskMaterials } from "@sharadox/platform-web-library/task-material-read";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";

type Database = Kysely<PlatformDatabase>;

const id = z.uuid();
const unit = z.enum(["meter", "square-meter", "piece", "kilogram"]);
/** A quantity above zero (kept to three decimals, `numeric(12, 3)`). */
const quantity = z.number().positive().max(999_999_999);

const place = z.object({
  storageLocationId: id,
  warehouseId: id,
  warehouseIdentifier: z.string(),
  code: z.string(),
  quantity: z.number(),
});
const material = z.object({
  id,
  taskId: id,
  itemId: id.nullable(),
  jobId: id,
  stockItemId: id,
  name: z.string(),
  sku: z.string(),
  unit,
  quantity: z.number(),
  supplierOrderLineId: id.nullable(),
  state: z.enum(["pending", "partly-arrived", "arrived", "in-stock", "short"]),
  expectedOn: z.iso.date().nullable(),
  places: z.array(place),
});
const reservation = z.object({
  id,
  stockItemId: id,
  name: z.string(),
  sku: z.string(),
  unit,
  quantity: z.number(),
  released: z.boolean(),
  createdAt: z.date(),
});
const itemTypeMaterial = z.object({
  itemTypeId: id,
  itemType: z.string(),
  position: z.number().int(),
  required: z.boolean(),
  sku: z.string().nullable(),
  stockItemId: id.nullable(),
});

/** One of a task, an item or a job: what a material list is of. */
const target = z
  .object({ taskId: id.optional(), itemId: id.optional(), jobId: id.optional() })
  .refine(
    (value) => [value.taskId, value.itemId, value.jobId].filter((given) => given !== undefined).length === 1,
    "give one of taskId, itemId and jobId",
  );

/** The tasks of a task, an item or a job (its items' and its own). */
async function targetTasks(database: Database, { taskId, itemId, jobId }: z.infer<typeof target>) {
  if (taskId !== undefined) return [taskId];
  if (itemId !== undefined)
    return (await database.selectFrom("task_item").select("task_id").where("item_id", "=", itemId).execute()).map(
      (row) => row.task_id,
    );
  const ofItems = await database
    .selectFrom("task_item")
    .innerJoin("item", "item.id", "task_item.item_id")
    .select("task_item.task_id")
    .where("item.job_id", "=", jobId!)
    .execute();
  const own = await database.selectFrom("task_job").select("task_id").where("job_id", "=", jobId!).execute();
  return [...ofItems, ...own].map((row) => row.task_id);
}

/** Adds a material to a task, taken from stock or bought on a supplier order line of the same stock item. */
function addMaterial(
  database: Database,
  input: { taskId: string; stockItemId: string; quantity: number; supplierOrderLineId?: string },
) {
  return inTransaction(database, async (transaction) => {
    const task = await transaction
      .selectFrom("task")
      .leftJoin("task_item", "task_item.task_id", "task.id")
      .select(["task.id", "task_item.item_id"])
      .where("task.id", "=", input.taskId)
      .executeTakeFirst();
    if (!task) throw new WorkRefusal("task-missing", { taskId: input.taskId });
    const stockItem = await transaction
      .selectFrom("stock_item")
      .select("id")
      .where("id", "=", input.stockItemId)
      .executeTakeFirst();
    if (!stockItem) throw new WorkRefusal("stock-item-missing", { stockItemId: input.stockItemId });
    if (input.supplierOrderLineId !== undefined) {
      const line = await transaction
        .selectFrom("supplier_order_line")
        .select("stock_item_id")
        .where("id", "=", input.supplierOrderLineId)
        .executeTakeFirst();
      if (!line)
        throw new WorkRefusal("supplier-order-line-missing", { supplierOrderLineId: input.supplierOrderLineId });
      if (line.stock_item_id !== input.stockItemId)
        throw new WorkRefusal("supplier-order-line-other", { supplierOrderLineId: input.supplierOrderLineId });
    }
    const { id: taskMaterialId } = await transaction
      .insertInto("task_material")
      .values({ task_id: input.taskId, stock_item_id: input.stockItemId, quantity: input.quantity })
      .returning("id")
      .executeTakeFirstOrThrow();
    if (input.supplierOrderLineId !== undefined) {
      await transaction
        .insertInto("task_material_line")
        .values({ task_material_id: taskMaterialId, supplier_order_line_id: input.supplierOrderLineId })
        .execute();
      if (task.item_id)
        await transaction
          .insertInto("item_supplier_order_line")
          .values({ item_id: task.item_id, supplier_order_line_id: input.supplierOrderLineId })
          .onConflict((conflict) => conflict.columns(["item_id", "supplier_order_line_id"]).doNothing())
          .execute();
    }
    return { taskMaterialId };
  });
}

/** An item's reservations, with their stock items' names, SKUs and units, released ones too. */
async function listItemReservations(database: Database, itemId: string) {
  const ids = (
    await database
      .selectFrom("item_stock_reservation")
      .select("stock_reservation_id")
      .where("item_id", "=", itemId)
      .execute()
  ).map((row) => row.stock_reservation_id);
  if (ids.length === 0) return [];
  const reservations = await listStockReservations(database, { stockReservationIds: ids, released: true });
  const stockItemIds = [...new Set(reservations.map((row) => row.stockItemId))];
  const items = await database
    .selectFrom("stock_item")
    .select(["id", "name", "sku"])
    .where("id", "in", stockItemIds)
    .execute();
  const units = await readStockUnits(database, stockItemIds);
  return reservations.map((row) => {
    const item = items.find((found) => found.id === row.stockItemId)!;
    return { ...row, name: item.name, sku: item.sku, unit: units.get(row.stockItemId)! };
  });
}

/**
 * The platform's own operations on materials, joining the work's tasks and items to the stock's catalogue, orders
 * and reservations (no domain library holds these links):
 * - `task-material-list`: the materials of a task, an item or a job (`readTaskMaterials`: what, how much, arrived or
 *   in stock, expected when, and where; no costs), what `MaterialLocation` shows;
 * - `task-material-add` (from stock, or bought on a supplier order line of the same stock item, which then names the
 *   task's item too: `item_supplier_order_line`) and `task-material-remove`;
 * - `item-reservation-list` and `item-reservation-create`: stock set aside for an item (`item_stock_reservation`;
 *   releasing is the stock's `stock-reservation-release`);
 * - `item-supplier-line-list`: the supplier order lines bought for an item, with their costs (stock-web-library's
 *   `supplier-order-line-list`);
 * - `item-type-material-list`: the materials each item type usually needs (`itemTypes[].materials`), with the
 *   catalogue item of each SKU once there is one.
 *
 * Each is `{ name, way, description, input, output, run }`, as the domain libraries' operations, for the registry.
 *
 * @example
 * const operations = createMaterialOperations(options);
 * await operations["task-material-add"].run(database, { taskId, stockItemId, quantity: 6 });
 */
export function createMaterialOperations(options: Pick<PlatformOptions, "stock">) {
  const lines = createStockOperations(options.stock)["supplier-order-line-list"];
  return {
    "task-material-list": {
      name: "task-material-list",
      way: "read" as const,
      description:
        "Lists the materials of a task, an item (its tasks') or a job (its items' tasks and its own), oldest first: each stock item's name, SKU and unit, the quantity, whether it is bought on a supplier order line (pending, partly arrived or arrived, with the order's expected day) or taken from stock (in stock, or short when the free stock less other items' reservations doesn't cover it), and where the stock item is by warehouse and location code. No costs.",
      input: target,
      output: z.array(material),
      run: async (database: Database, input: z.infer<typeof target>) =>
        readTaskMaterials(database, await targetTasks(database, input)),
    },
    "task-material-add": {
      name: "task-material-add",
      way: "write" as const,
      description:
        "Adds a material a task needs: a stock item and a quantity (above zero, kept to three decimals), taken from stock unless a supplier order line of the same stock item is given (bought for it: the line then names the task's item too). Refusals: task-missing, stock-item-missing, supplier-order-line-missing, supplier-order-line-other.",
      input: z.object({ taskId: id, stockItemId: id, quantity, supplierOrderLineId: id.optional() }),
      output: z.object({ taskMaterialId: id }),
      run: (
        database: Database,
        input: { taskId: string; stockItemId: string; quantity: number; supplierOrderLineId?: string },
      ) => addMaterial(database, input),
    },
    "task-material-remove": {
      name: "task-material-remove",
      way: "write" as const,
      description:
        "Removes a material from its task (the supplier order line it was bought on stays the item's). Refusal: task-material-missing.",
      input: z.object({ taskMaterialId: id }),
      output: z.null(),
      run: async (database: Database, { taskMaterialId }: { taskMaterialId: string }) => {
        const removed = await database.deleteFrom("task_material").where("id", "=", taskMaterialId).executeTakeFirst();
        if (removed.numDeletedRows === 0n) throw new WorkRefusal("task-material-missing", { taskMaterialId });
        return null;
      },
    },
    "item-reservation-list": {
      name: "item-reservation-list",
      way: "read" as const,
      description:
        "Lists the stock set aside for an item, oldest first, released reservations too: each stock item's name, SKU and unit, the quantity and whether it was released.",
      input: z.object({ itemId: id }),
      output: z.array(reservation),
      run: (database: Database, { itemId }: { itemId: string }) => listItemReservations(database, itemId),
    },
    "item-reservation-create": {
      name: "item-reservation-create",
      way: "write" as const,
      description:
        "Sets stock aside for an item (a quantity of a stock item, even beyond the free stock, which then shows what is missing); release it with stock-reservation-release. Refusals: item-missing, stock-item-missing, quantity-invalid.",
      input: z.object({ itemId: id, stockItemId: id, quantity }),
      output: reservation.omit({ name: true, sku: true, unit: true }),
      run: (database: Database, { itemId, ...input }: { itemId: string; stockItemId: string; quantity: number }) =>
        inTransaction(database, async (transaction) => {
          const item = await transaction.selectFrom("item").select("id").where("id", "=", itemId).executeTakeFirst();
          if (!item) throw new WorkRefusal("item-missing", { itemId });
          const created = await createStockReservation(transaction, input, options.stock);
          await transaction
            .insertInto("item_stock_reservation")
            .values({ item_id: itemId, stock_reservation_id: created.id })
            .execute();
          return created;
        }),
    },
    "item-supplier-line-list": {
      name: "item-supplier-line-list",
      way: "read" as const,
      description:
        "Lists the supplier order lines bought for an item, each with its order's number, supplier, state and expected day, its cost, and what arrived where.",
      input: z.object({ itemId: id }),
      output: lines.output,
      run: async (database: Database, { itemId }: { itemId: string }) => {
        const supplierOrderLineIds = (
          await database
            .selectFrom("item_supplier_order_line")
            .select("supplier_order_line_id")
            .where("item_id", "=", itemId)
            .orderBy("id")
            .execute()
        ).map((row) => row.supplier_order_line_id);
        return lines.run(database as never, { supplierOrderLineIds });
      },
    },
    "item-type-material-list": {
      name: "item-type-material-list",
      way: "read" as const,
      description:
        "Lists the materials item types usually need (every type's, or one's), by item type and position: whether each is required, the catalogue item's SKU it names, and that stock item once the catalogue has it.",
      input: z.object({ itemTypeId: id.optional() }),
      output: z.array(itemTypeMaterial),
      run: (database: Database, input: { itemTypeId?: string }) => readItemTypeMaterials(database, input),
    },
  };
}
