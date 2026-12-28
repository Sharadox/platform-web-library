import type { Kysely } from "kysely";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import type { PaymentScheduleStep } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

const MOMENT_TABLES = {
  acceptance: "payment_schedule_step_at_acceptance",
  "before-delivery": "payment_schedule_step_before_delivery",
  "on-delivery": "payment_schedule_step_on_delivery",
} as const;
const GATE_TABLES = {
  start: "payment_schedule_step_gate_start",
  delivery: "payment_schedule_step_gate_delivery",
} as const;

/**
 * The company's payment schedule as its rows keep it (`payment_schedule_step`, with its moment and gate, retired
 * steps left out), in order, each with its row's id. A database without any step yet (before `preparePlatform` first
 * ran) gets the configuration's `paymentSchedule` written first, in the caller's transaction.
 *
 * @example
 * const steps = await readPaymentScheduleSteps(transaction, server.configuration);
 * // [{ key: "deposit", basisPoints: 5000, when: "acceptance", gate: "start", stepId }, …]
 */
export async function readPaymentScheduleSteps(
  database: Kysely<PlatformDatabase>,
  configuration: Pick<PlatformConfiguration, "paymentSchedule">,
): Promise<PaymentScheduleStep[]> {
  return inTransaction(database, async (transaction) => {
    const select = () =>
      transaction
        .selectFrom("payment_schedule_step as step")
        .select(["step.id", "step.key", "step.basis_points", "step.position"])
        .select((expression) => [
          expression
            .exists(
              expression
                .selectFrom("payment_schedule_step_at_acceptance as mark")
                .whereRef("mark.payment_schedule_step_id", "=", "step.id"),
            )
            .as("acceptance"),
          expression
            .exists(
              expression
                .selectFrom("payment_schedule_step_on_delivery as mark")
                .whereRef("mark.payment_schedule_step_id", "=", "step.id"),
            )
            .as("on_delivery"),
          expression
            .exists(
              expression
                .selectFrom("payment_schedule_step_gate_start as mark")
                .whereRef("mark.payment_schedule_step_id", "=", "step.id"),
            )
            .as("gate_start"),
          expression
            .exists(
              expression
                .selectFrom("payment_schedule_step_gate_delivery as mark")
                .whereRef("mark.payment_schedule_step_id", "=", "step.id"),
            )
            .as("gate_delivery"),
          expression
            .exists(
              expression
                .selectFrom("configuration_retired as retired")
                .where("retired.table_name", "=", "payment_schedule_step")
                .whereRef("retired.row_id", "=", "step.id"),
            )
            .as("retired"),
        ])
        .orderBy("step.position")
        .orderBy("step.id")
        .execute();
    let rows = await select();
    if (rows.length === 0) {
      for (const [position, step] of configuration.paymentSchedule.entries()) {
        const { id } = await transaction
          .insertInto("payment_schedule_step")
          .values({ key: step.key, basis_points: step.basisPoints, position })
          .returning("id")
          .executeTakeFirstOrThrow();
        await transaction.insertInto(MOMENT_TABLES[step.when]).values({ payment_schedule_step_id: id }).execute();
        if (step.gate)
          await transaction.insertInto(GATE_TABLES[step.gate]).values({ payment_schedule_step_id: id }).execute();
      }
      rows = await select();
    }
    return rows
      .filter((row) => !row.retired)
      .map((row) => ({
        key: row.key,
        basisPoints: row.basis_points,
        when: row.acceptance ? "acceptance" : row.on_delivery ? "on-delivery" : "before-delivery",
        ...(row.gate_start ? { gate: "start" as const } : row.gate_delivery ? { gate: "delivery" as const } : {}),
        stepId: row.id,
      }));
  });
}
