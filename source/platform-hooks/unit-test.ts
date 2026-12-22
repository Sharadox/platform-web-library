import { afterAll, beforeAll, expect, test } from "vitest";
import { createPlatformHooks } from "@sharadox/platform-web-library/platform-hooks";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow();
});
afterAll(() => test_.close());

test("gives the flow's hooks for createPlatformOptions", async () => {
  const sent: string[] = [];
  const hooks = createPlatformHooks(test_.server, {
    send: async (message) => {
      sent.push(message.identifier);
    },
  });
  expect(Object.keys(hooks).sort()).toEqual(
    [
      "onAccepted",
      "onApplied",
      "onInvoiceEvent",
      "onJobCanceled",
      "onPaymentEvent",
      "onReferralEvent",
      "onScheduleEvent",
      "onStockEvent",
      "onWorkChanged",
      "readOutsideBlockers",
      "readOutsideDates",
      "readWorkers",
    ].sort(),
  );
  const options = createPlatformOptions(test_.server, { hooks });
  expect(options.workOperations.readOutsideBlockers).toBe(hooks.readOutsideBlockers);
  await hooks.onInvoiceEvent!({
    type: "invoice-failed",
    invoice: { id: test_.ownerAccountId, failures: [{}] } as never,
    messageIdentifier: "x",
  });
  expect(sent).toEqual(["invoice-failed"]);
});
