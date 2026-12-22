import { expect, test } from "vitest";
import { paymentReference } from "@sharadox/platform-web-library/payment-reference";

test("answers a manual payment's reference, or the provider's payment's id", () => {
  expect(paymentReference({ type: "manual", reference: "Cash at the shop" })).toBe("Cash at the shop");
  expect(paymentReference({ type: "stripe", paymentIntentId: "pi_1", checkoutSessionId: "cs_1" })).toBe("pi_1");
});
