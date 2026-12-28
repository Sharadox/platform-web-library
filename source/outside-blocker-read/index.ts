import type { Kysely } from "kysely";
import type { Blocker } from "@sharadox/work-web-library/task-state/type";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import { readTaskMaterials } from "@sharadox/platform-web-library/task-material-read";
import type { PlatformFlow } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * What the other libraries block the given tasks with (work-web-library's `readOutsideBlockers`), by task id:
 * - **material:** a task material (`readTaskMaterials`) bought for it whose supplier order line hasn't fully arrived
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

  for (const material of await readTaskMaterials(database, ids)) {
    if (material.state === "pending" || material.state === "partly-arrived")
      add(material.taskId, {
        kind: "material",
        subjectId: material.supplierOrderLineId,
        expectedOn: material.expectedOn,
      });
    if (material.state === "short")
      add(material.taskId, { kind: "material", subjectId: material.stockItemId, expectedOn: null });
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
