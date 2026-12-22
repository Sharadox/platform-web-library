import { sql, type Kysely } from "kysely";
import { z } from "zod";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Where a material bought for an item stands, as its client sees it. */
export const ITEM_ORDER_STATES = ["to-order", "ordered", "arrived", "canceled"] as const;

const id = z.uuid();

/**
 * The materials bought for a job's items, as the client's page shows them ("Waiting for Fabric From the Supplier"):
 * each supplier order line linked to an item (`item_supplier_order_line`, or `task_material_line` through one of the
 * item's tasks), with the stock item's name, the quantity, and whether it is still to order, ordered, arrived (in
 * full) or canceled; never a cost or a supplier. Items in their order; only items with a material bought.
 */
async function listItemOrderStatus(database: Kysely<PlatformDatabase>, { jobId }: { jobId: string }) {
  const job = await database.selectFrom("job").select("id").where("id", "=", jobId).executeTakeFirst();
  if (!job) throw new WorkRefusal("job-missing", { jobId });
  const { rows } = await sql<{
    item_id: string;
    line_id: string;
    name: string;
    quantity: string;
    arrived: string;
    placed: boolean;
    canceled: boolean;
  }>`
    with linked as (
      select item_supplier_order_line.item_id, item_supplier_order_line.supplier_order_line_id as line_id,
        item_supplier_order_line.id as link_id
      from item_supplier_order_line
      union
      select task_item.item_id, task_material_line.supplier_order_line_id, task_material_line.id
      from task_material_line
      join task_material on task_material.id = task_material_line.task_material_id
      join task_item on task_item.task_id = task_material.task_id
    )
    select distinct on (item.position, item.id, linked.line_id) item.id as item_id, linked.line_id, stock_item.name,
      supplier_order_line.quantity::text as quantity,
      coalesce((select sum(arrived.quantity) from supplier_order_line_arrived arrived
        where arrived.supplier_order_line_id = linked.line_id), 0)::text as arrived,
      exists (select 1 from supplier_order_placed where supplier_order_placed.supplier_order_id = supplier_order_line.supplier_order_id) as placed,
      exists (select 1 from supplier_order_canceled where supplier_order_canceled.supplier_order_id = supplier_order_line.supplier_order_id) as canceled,
      linked.link_id
    from item
    join linked on linked.item_id = item.id
    join supplier_order_line on supplier_order_line.id = linked.line_id
    join stock_item on stock_item.id = supplier_order_line.stock_item_id
    where item.job_id = ${jobId}
    order by item.position, item.id, linked.line_id, linked.link_id
  `.execute(database);
  const state = (row: (typeof rows)[number]) =>
    row.canceled
      ? "canceled"
      : Number(row.arrived) >= Number(row.quantity)
        ? "arrived"
        : row.placed
          ? "ordered"
          : "to-order";
  const items = new Map<string, { itemId: string; materials: unknown[] }>();
  for (const row of rows) {
    const item = items.get(row.item_id) ?? { itemId: row.item_id, materials: [] };
    item.materials.push({
      name: row.name,
      quantity: Number(row.quantity),
      arrived: Number(row.arrived),
      state: state(row),
    });
    items.set(row.item_id, item);
  }
  return { items: [...items.values()] };
}

/**
 * `item-order-status-list`: the materials bought for a job's items and where each stands (to order, ordered,
 * arrived, canceled), with no cost or supplier, for the client's own job (`own-work`), the workshop's open jobs and
 * staff (`item:read`). `{ name, way, description, input, output, run }`, for the registry.
 *
 * @example
 * const { items } = await createItemOrderStatusOperations()["item-order-status-list"].run(database, { jobId });
 */
export function createItemOrderStatusOperations() {
  return {
    "item-order-status-list": {
      name: "item-order-status-list",
      way: "read" as const,
      description:
        "Lists the materials bought from suppliers for a job's items, each item with its materials: the material's name, the quantity ordered and arrived, and whether it is still to order, ordered, arrived in full or canceled. No costs and no suppliers.",
      input: z.object({ jobId: id }),
      output: z.object({
        items: z.array(
          z.object({
            itemId: id,
            materials: z.array(
              z.object({
                name: z.string(),
                quantity: z.number(),
                arrived: z.number(),
                state: z.enum(ITEM_ORDER_STATES),
              }),
            ),
          }),
        ),
      }),
      run: (database: Kysely<PlatformDatabase>, input: { jobId: string }) => listItemOrderStatus(database, input),
    },
  };
}
