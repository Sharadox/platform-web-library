import { afterAll, beforeAll, expect, test } from "vitest";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
});
afterAll(() => test_.close());

test("plugs its hooks into every library's options, sending nowhere and making no optional task unless told", async () => {
  const flow = createPlatformFlow(test_.server);
  expect(flow.options.payment.onEvent).toBe(flow.hooks.onPaymentEvent);
  expect(flow.options.workOperations.onAccepted).toBe(flow.hooks.onAccepted);
  expect(flow.options.workOperations.readWorkers).toBe(flow.hooks.readWorkers);
  expect(flow.options.schedule.onEvent).toBe(flow.hooks.onScheduleEvent);
  expect(flow.options.workOperations).not.toHaveProperty("roleIds");
  await expect(
    flow.send({ identifier: "job-ready", audience: "client", subjectId: "job", jobId: "job" }, test_.server.database),
  ).resolves.toBeUndefined();
  expect(await flow.readOptionalTaskKeys(test_.server.database, "job")).toEqual([]);
  expect(createPlatformFlow(test_.server, { roleIds: test_.roleIds }).options.workOperations.roleIds).toBe(
    test_.roleIds,
  );
});
