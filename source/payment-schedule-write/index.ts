import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { readEditedRows } from "@sharadox/platform-web-library/configuration-edited-read";
import { writeRetiredRows } from "@sharadox/platform-web-library/configuration-retired-write";
import { deleteUnusedRows } from "@sharadox/platform-web-library/unused-row-delete";
import type { PaymentScheduleStep } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Each moment's type table: when a step's payment is requested. */
export const PAYMENT_SCHEDULE_MOMENT_TABLES = {
  acceptance: "payment_schedule_step_at_acceptance",
  "before-delivery": "payment_schedule_step_before_delivery",
  "on-delivery": "payment_schedule_step_on_delivery",
} as const;

/** Each gate's presence table: what a step's payment unblocks. */
export const PAYMENT_SCHEDULE_GATE_TABLES = {
  start: "payment_schedule_step_gate_start",
  delivery: "payment_schedule_step_gate_delivery",
} as const;

type MarkTable =
  | (typeof PAYMENT_SCHEDULE_MOMENT_TABLES)[keyof typeof PAYMENT_SCHEDULE_MOMENT_TABLES]
  | (typeof PAYMENT_SCHEDULE_GATE_TABLES)[keyof typeof PAYMENT_SCHEDULE_GATE_TABLES];

/** Makes a step's row among `tables` exactly the one in `wanted` (none when it is undefined). */
async function writeMark(
  database: Kysely<PlatformDatabase>,
  stepId: string,
  tables: readonly MarkTable[],
  wanted: MarkTable | undefined,
): Promise<void> {
  for (const table of tables) {
    if (table === wanted)
      await database
        .insertInto(table)
        .values({ payment_schedule_step_id: stepId })
        .onConflict((conflict) => conflict.column("payment_schedule_step_id").doNothing())
        .execute();
    else await database.deleteFrom(table).where("payment_schedule_step_id", "=", stepId).execute();
  }
}

/**
 * Keeps the payment schedule's rows (`payment_schedule_step`, its moment and gate tables) in step with the
 * configuration's `paymentSchedule`, all or nothing: each step by its key, in the declared order, with its share,
 * moment and gate. A step left out is deleted, unless a payment request uses it: then it is kept, after the declared
 * ones, and marked retired (`configuration_retired`) until it is declared again. A step staff edited
 * (`configuration_edited`) is never overwritten or deleted. Writing the same schedule again changes nothing.
 *
 * @example
 * await writePaymentSchedule(database, configuration.paymentSchedule);
 */
export function writePaymentSchedule(
  database: Kysely<PlatformDatabase>,
  steps: readonly PaymentScheduleStep[],
): Promise<void> {
  return inTransaction(database, async (transaction) => {
    const edited = await readEditedRows(transaction, "payment_schedule_step");
    const existing = await transaction
      .selectFrom("payment_schedule_step")
      .select(["id", "key", "basis_points", "position"])
      .orderBy("position")
      .orderBy("id")
      .execute();
    const byKey = new Map(existing.map((row) => [row.key.toLowerCase(), row]));
    for (const [position, step] of steps.entries()) {
      const row = byKey.get(step.key.toLowerCase());
      if (row && edited.has(row.id)) continue;
      let id: string;
      if (row) {
        id = row.id;
        if (row.basis_points !== step.basisPoints || row.position !== position)
          await transaction
            .updateTable("payment_schedule_step")
            .set({ basis_points: step.basisPoints, position })
            .where("id", "=", id)
            .execute();
      } else
        ({ id } = await transaction
          .insertInto("payment_schedule_step")
          .values({ key: step.key, basis_points: step.basisPoints, position })
          .returning("id")
          .executeTakeFirstOrThrow());
      await writeMark(
        transaction,
        id,
        Object.values(PAYMENT_SCHEDULE_MOMENT_TABLES),
        PAYMENT_SCHEDULE_MOMENT_TABLES[step.when],
      );
      await writeMark(
        transaction,
        id,
        Object.values(PAYMENT_SCHEDULE_GATE_TABLES),
        step.gate && PAYMENT_SCHEDULE_GATE_TABLES[step.gate],
      );
    }
    const declared = new Set(steps.map((step) => step.key.toLowerCase()));
    const kept: string[] = [];
    for (const row of existing) {
      if (declared.has(row.key.toLowerCase()) || edited.has(row.id)) continue;
      if (await deleteUnusedRows(transaction, "payment_schedule_step", { id: row.id })) continue;
      const position = steps.length + kept.length;
      kept.push(row.id);
      if (row.position !== position)
        await transaction.updateTable("payment_schedule_step").set({ position }).where("id", "=", row.id).execute();
    }
    await writeRetiredRows(transaction, "payment_schedule_step", kept);
  });
}
