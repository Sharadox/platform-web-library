import { sql, type Kysely } from "kysely";
import type { Blocker } from "@sharadox/work-web-library/task-state/type";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Quantities are `numeric(12, 3)`: compared in thousandths, so text decimals never round wrong. */
const thousandths = (quantity: string | number) => Math.round(Number(quantity) * 1000);

/**
 * What the other libraries block the given tasks with (work-web-library's `readOutsideBlockers`), by task id:
 * - **material:** a task material bought for it (`task_material_line`) whose supplier order line hasn't fully arrived
 *   (with the order's expected day), or one taken from stock whose free stock (on hand less the reservations of other
 *   items not released) is short of its quantity;
 * - **payment:** an unpaid request of the job opening the start (every item task waits) or the delivery (the tasks of
 *   types waiting for it, `gate: "delivery"`);
 * - **appointment:** a visit task without a confirmed (or done) appointment, naming the tentative or planned one when
 *   there is one.
 *
 * @example
 * const options = { …, readOutsideBlockers: (database, taskIds) => readOutsideBlockers(database, taskIds, flow) };
 */
export async function readOutsideBlockers(
  database: Kysely<PlatformDatabase>,
  taskIds: readonly string[],
  { options }: Pick<PlatformFlow, "options">,
): Promise<Map<string, readonly Blocker[]>> {
  const blockers = new Map<string, Blocker[]>();
  const add = (taskId: string, blocker: Blocker) => blockers.set(taskId, [...(blockers.get(taskId) ?? []), blocker]);
  const places = await readTaskPlaces(database, taskIds);
  if (places.size === 0) return blockers;
  const ids = [...places.keys()];

  const materials = await database
    .selectFrom("task_material as material")
    .leftJoin("task_material_line as bought", "bought.task_material_id", "material.id")
    .leftJoin("supplier_order_line as line", "line.id", "bought.supplier_order_line_id")
    .leftJoin("supplier_order_expected as expected", "expected.supplier_order_id", "line.supplier_order_id")
    .select((expression) => [
      "material.task_id",
      "material.stock_item_id",
      "material.quantity",
      "bought.supplier_order_line_id",
      "line.quantity as line_quantity",
      sql<string | null>`to_char(${expression.ref("expected.date")}, 'YYYY-MM-DD')`.as("expected_on"),
      expression
        .selectFrom("supplier_order_line_arrived as arrived")
        .select(sql<string>`coalesce(sum(arrived.quantity), 0)`.as("arrived"))
        .whereRef("arrived.supplier_order_line_id", "=", "line.id")
        .as("arrived"),
    ])
    .where("material.task_id", "in", ids)
    .orderBy("material.id")
    .execute();
  const stockItemIds = [
    ...new Set(materials.filter((row) => !row.supplier_order_line_id).map((row) => row.stock_item_id)),
  ];
  const onHand = new Map<string, number>();
  const reserved: { stockItemId: string; itemId: string | null; quantity: number }[] = [];
  if (stockItemIds.length > 0) {
    for (const row of await database
      .selectFrom("stock_level")
      .select(["stock_item_id", sql<string>`sum(quantity)`.as("quantity")])
      .where("stock_item_id", "in", stockItemIds)
      .groupBy("stock_item_id")
      .execute())
      onHand.set(row.stock_item_id, thousandths(row.quantity));
    for (const row of await database
      .selectFrom("stock_reservation as reservation")
      .leftJoin("item_stock_reservation as link", "link.stock_reservation_id", "reservation.id")
      .select(["reservation.stock_item_id", "reservation.quantity", "link.item_id"])
      .where("reservation.stock_item_id", "in", stockItemIds)
      .where((expression) =>
        expression.not(
          expression.exists(
            expression
              .selectFrom("stock_reservation_released as released")
              .whereRef("released.stock_reservation_id", "=", "reservation.id"),
          ),
        ),
      )
      .execute())
      reserved.push({ stockItemId: row.stock_item_id, itemId: row.item_id, quantity: thousandths(row.quantity) });
  }
  for (const row of materials) {
    if (row.supplier_order_line_id) {
      if (thousandths(row.arrived!) < thousandths(row.line_quantity!))
        add(row.task_id, { kind: "material", subjectId: row.supplier_order_line_id, expectedOn: row.expected_on });
      continue;
    }
    const itemId = places.get(row.task_id)!.itemId;
    const others = reserved
      .filter(
        (reservation) => reservation.stockItemId === row.stock_item_id && (!itemId || reservation.itemId !== itemId),
      )
      .reduce((sum, reservation) => sum + reservation.quantity, 0);
    if ((onHand.get(row.stock_item_id) ?? 0) - others < thousandths(row.quantity))
      add(row.task_id, { kind: "material", subjectId: row.stock_item_id, expectedOn: null });
  }

  const deliveryTypes = new Set(
    (await database.selectFrom("task_type_gate_delivery").select("task_type_id").execute()).map(
      (row) => row.task_type_id,
    ),
  );
  for (const jobId of new Set([...places.values()].map((place) => place.jobId))) {
    const unpaid = (await listJobPaymentRequests(database, jobId, options.payment))
      .map(({ request }) => request)
      .filter((request) => request.state !== "paid" && request.state !== "canceled");
    for (const [taskId, place] of places) {
      if (place.jobId !== jobId) continue;
      for (const request of unpaid)
        if (
          (request.gates.includes("start") && place.itemId) ||
          (request.gates.includes("delivery") && deliveryTypes.has(place.taskTypeId))
        )
          add(taskId, { kind: "payment", subjectId: request.id, expectedOn: null });
    }
  }

  const visits = await database
    .selectFrom("task")
    .innerJoin("task_type_visit as visit", "visit.task_type_id", "task.task_type_id")
    .leftJoin("task_appointment as link", "link.task_id", "task.id")
    .select((expression) => [
      "task.id",
      "link.appointment_id",
      expression
        .or([
          expression.exists(
            expression
              .selectFrom("appointment_confirmed as confirmed")
              .whereRef("confirmed.appointment_id", "=", "link.appointment_id"),
          ),
          expression.exists(
            expression
              .selectFrom("appointment_done as done")
              .whereRef("done.appointment_id", "=", "link.appointment_id"),
          ),
        ])
        .as("confirmed"),
      expression
        .exists(
          expression
            .selectFrom("appointment_canceled as canceled")
            .whereRef("canceled.appointment_id", "=", "link.appointment_id"),
        )
        .as("canceled"),
    ])
    .where("task.id", "in", ids)
    .execute();
  for (const visit of visits)
    if (!visit.confirmed || visit.canceled)
      add(visit.id, {
        kind: "appointment",
        subjectId: visit.canceled ? null : visit.appointment_id,
        expectedOn: null,
      });
  return blockers;
}
