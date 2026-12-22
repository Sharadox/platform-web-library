import type { Kysely } from "kysely";
import { sql } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { PlatformWorkType } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/**
 * Makes the work types exactly the configuration's (`workTypes`): each made when missing, grouping exactly its task
 * types (by identifier, without regard to case); a work type left out goes, with its staff members' links (staff
 * give it again once it is declared again). Writing the same work types again changes nothing. Throws for a task
 * type that isn't there (`checkPlatformConfiguration` refuses it first).
 *
 * @example
 * await writeWorkTypes(database, [{ identifier: "upholstery", taskTypes: ["upholstery", "foam"] }]);
 */
export function writeWorkTypes(
  database: Kysely<PlatformDatabase>,
  workTypes: readonly PlatformWorkType[],
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const declared = workTypes.map(({ identifier }) => identifier.toLowerCase());
    let gone = transaction.deleteFrom("work_type");
    if (declared.length > 0) gone = gone.where(sql<boolean>`lower(identifier) <> all(${sql.val(declared)}::text[])`);
    await gone.execute();
    const taskTypes = new Map(
      (await transaction.selectFrom("task_type").select(["id", "identifier"]).execute()).map(({ id, identifier }) => [
        identifier.toLowerCase(),
        id,
      ]),
    );
    for (const workType of workTypes) {
      await transaction
        .insertInto("work_type")
        .values({ identifier: workType.identifier })
        .onConflict((conflict) => conflict.expression(sql`lower(identifier)`).doNothing())
        .execute();
      const { id } = await transaction
        .selectFrom("work_type")
        .select("id")
        .where(sql<boolean>`lower(identifier) = lower(${workType.identifier})`)
        .executeTakeFirstOrThrow();
      const ids = workType.taskTypes.map((taskType) => {
        const taskTypeId = taskTypes.get(taskType.toLowerCase());
        if (taskTypeId === undefined)
          throw new Error(`the work type "${workType.identifier}" names "${taskType}", which is not a task type`);
        return taskTypeId;
      });
      let unlinked = transaction.deleteFrom("work_type_task_type").where("work_type_id", "=", id);
      if (ids.length > 0) unlinked = unlinked.where(sql<boolean>`task_type_id <> all(${sql.val(ids)}::uuid[])`);
      await unlinked.execute();
      for (const taskTypeId of ids)
        await transaction
          .insertInto("work_type_task_type")
          .values({ work_type_id: id, task_type_id: taskTypeId })
          .onConflict((conflict) => conflict.columns(["work_type_id", "task_type_id"]).doNothing())
          .execute();
    }
  });
}
