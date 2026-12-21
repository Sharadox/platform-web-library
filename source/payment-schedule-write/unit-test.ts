import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createMoney } from "@sharadox/money-web-library/money";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { TEST_PAYMENT_OPTIONS } from "@sharadox/payment-web-library/test-payment-configuration";
import { writePaymentSchedule } from "@sharadox/platform-web-library/payment-schedule-write";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PaymentScheduleStep } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
const SCHEDULE: PaymentScheduleStep[] = [
  { key: "deposit", basisPoints: 5000, when: "acceptance", gate: "start" },
  { key: "remaining", basisPoints: 5000, when: "before-delivery", gate: "delivery" },
];

/** Every step with its moment and gate, in position order. */
const read = async () => {
  const { database } = platform;
  const steps = await database.selectFrom("payment_schedule_step").selectAll().orderBy("position").execute();
  const marks = async (table: Parameters<typeof database.selectFrom>[0] & `payment_schedule_step_${string}`) =>
    new Set(
      (
        await database
          .selectFrom(table as "payment_schedule_step_gate_start")
          .select("payment_schedule_step_id")
          .execute()
      ).map((row) => row.payment_schedule_step_id),
    );
  const moments = {
    acceptance: await marks("payment_schedule_step_at_acceptance"),
    "before-delivery": await marks("payment_schedule_step_before_delivery"),
    "on-delivery": await marks("payment_schedule_step_on_delivery"),
  };
  const gates = {
    start: await marks("payment_schedule_step_gate_start"),
    delivery: await marks("payment_schedule_step_gate_delivery"),
  };
  return steps.map((step) => ({
    key: step.key,
    basisPoints: step.basis_points,
    position: step.position,
    when: Object.entries(moments).find(([, ids]) => ids.has(step.id))![0],
    gate: Object.entries(gates).find(([, ids]) => ids.has(step.id))?.[0],
    updated: step.last_updated_at !== null,
  }));
};
const retired = () => platform.database.selectFrom("configuration_retired").select(["table_name", "row_id"]).execute();
const stepId = (key: string) =>
  platform.database
    .selectFrom("payment_schedule_step")
    .select("id")
    .where("key", "=", key)
    .executeTakeFirstOrThrow()
    .then((row) => row.id);

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("writes the steps in order, each with its moment and gate; again, it changes nothing", async () => {
  await writePaymentSchedule(platform.database, SCHEDULE);
  await writePaymentSchedule(platform.database, SCHEDULE);
  expect(await read()).toEqual([
    { key: "deposit", basisPoints: 5000, position: 0, when: "acceptance", gate: "start", updated: false },
    { key: "remaining", basisPoints: 5000, position: 1, when: "before-delivery", gate: "delivery", updated: false },
  ]);
});

test("changes a step's share, moment and gate, and deletes a step left out that nothing uses", async () => {
  await writePaymentSchedule(platform.database, [
    { key: "remaining", basisPoints: 7000, when: "on-delivery" },
    { key: "deposit", basisPoints: 3000, when: "acceptance", gate: "delivery" },
  ]);
  expect(await read()).toEqual([
    { key: "remaining", basisPoints: 7000, position: 0, when: "on-delivery", gate: undefined, updated: true },
    { key: "deposit", basisPoints: 3000, position: 1, when: "acceptance", gate: "delivery", updated: true },
  ]);
  await writePaymentSchedule(platform.database, [{ key: "remaining", basisPoints: 10_000, when: "on-delivery" }]);
  expect((await read()).map((step) => step.key)).toEqual(["remaining"]);
});

test("keeps a step left out that a payment request uses, retired until it is declared again", async () => {
  const { database } = platform;
  await writePaymentSchedule(database, SCHEDULE);
  const payer = await createParty(database, { name: "Ana Silva", kind: "person" });
  const deposit = await stepId("deposit");
  await createPaymentRequest(
    database,
    { payerPartyId: payer, dueDate: "2027-01-10", amount: createMoney(100, "EUR"), scheduleStepId: deposit },
    TEST_PAYMENT_OPTIONS,
  );
  await writePaymentSchedule(database, [{ key: "whole", basisPoints: 10_000, when: "acceptance" }]);
  expect((await read()).map((step) => step.key)).toEqual(["whole", "deposit"]);
  expect(await retired()).toEqual([{ table_name: "payment_schedule_step", row_id: deposit }]);
  await writePaymentSchedule(database, [{ key: "whole", basisPoints: 10_000, when: "acceptance" }]);
  expect((await read()).map((step) => [step.key, step.position])).toEqual([
    ["whole", 0],
    ["deposit", 1],
  ]);
  await writePaymentSchedule(database, SCHEDULE);
  expect(await retired()).toEqual([]);
});

test("never overwrites or deletes a step staff edited", async () => {
  const { database } = platform;
  const remaining = await stepId("remaining");
  await database.updateTable("payment_schedule_step").set({ basis_points: 4000 }).where("id", "=", remaining).execute();
  await database
    .insertInto("configuration_edited")
    .values({ table_name: "payment_schedule_step", row_id: remaining })
    .execute();
  await writePaymentSchedule(database, [{ key: "deposit", basisPoints: 10_000, when: "acceptance" }]);
  const steps = await read();
  expect(steps.find((step) => step.key === "remaining")).toMatchObject({ basisPoints: 4000, when: "before-delivery" });
  await writePaymentSchedule(database, SCHEDULE);
  expect((await read()).find((step) => step.key === "remaining")).toMatchObject({ basisPoints: 4000 });
});
