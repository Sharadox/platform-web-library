import { afterAll, beforeAll, expect, test } from "vitest";
import { readPaymentScheduleSteps } from "@sharadox/platform-web-library/payment-schedule-step-read";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("writes the configuration's schedule when there is none, then reads the rows, retired ones left out", async () => {
  const configuration = {
    paymentSchedule: [
      { key: "deposit", basisPoints: 3000, when: "acceptance" as const, gate: "start" as const },
      { key: "progress", basisPoints: 3000, when: "before-delivery" as const, gate: "delivery" as const },
      { key: "final", basisPoints: 4000, when: "on-delivery" as const },
    ],
  };
  const steps = await readPaymentScheduleSteps(platform.database, configuration);
  expect(steps.map(({ stepId, ...step }) => (expect(stepId).toBeTruthy(), step))).toEqual(
    configuration.paymentSchedule,
  );
  expect(await readPaymentScheduleSteps(platform.database, EXAMPLE_PLATFORM_CONFIGURATION)).toEqual(steps);
  await platform.database
    .insertInto("configuration_retired")
    .values({ table_name: "payment_schedule_step", row_id: steps[1]!.stepId! })
    .execute();
  expect((await readPaymentScheduleSteps(platform.database, configuration)).map((step) => step.key)).toEqual([
    "deposit",
    "final",
  ]);
});
