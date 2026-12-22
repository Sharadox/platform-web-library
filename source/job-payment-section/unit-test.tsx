// @vitest-environment happy-dom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobPaymentSection } from "@sharadox/platform-web-library/job-payment-section";
import { renderJob } from "../test-fixture/job-render";
import { PAYMENT_REQUESTS, PAYMENTS } from "../test-fixture/job-fixture";
import type { PaymentRequestSectionProperties } from "@sharadox/payment-web-library/payment-request-section/type";
import type { PaymentSectionProperties } from "@sharadox/payment-web-library/payment-section/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
let requestSection: PaymentRequestSectionProperties | undefined;
let paymentSection: PaymentSectionProperties | undefined;
vi.mock("@sharadox/payment-web-library/payment-request-section", () => ({
  PaymentRequestSection: (properties: PaymentRequestSectionProperties) => {
    requestSection = properties;
    return <p>Requests</p>;
  },
}));
vi.mock("@sharadox/payment-web-library/payment-section", () => ({
  PaymentSection: (properties: PaymentSectionProperties) => {
    paymentSection = properties;
    return <p>Payments</p>;
  },
}));
afterEach(() => {
  cleanup();
  refresh.mockClear();
});

const open = async (may: boolean) => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<{ result: unknown }>>(async () => ({
    result: null,
  }));
  await renderJob(
    <JobPaymentSection
      locale="en"
      perform={perform}
      currency="EUR"
      requests={Promise.resolve(PAYMENT_REQUESTS as never)}
      payments={Promise.resolve(PAYMENTS as never)}
      maySend={Promise.resolve(may)}
      mayCancel={Promise.resolve(may)}
      mayRefund={Promise.resolve(may)}
    />,
  );
  return perform;
};

test("composes the client's requests and payments, saying whose they are, with Send, Cancel and Refund", async () => {
  const perform = await open(true);
  expect(screen.getByText(/Every payment request and payment of this client/)).toBeTruthy();
  expect(requestSection!.currency).toBe("EUR");
  expect(requestSection!.today).toMatch(/^\d{4}-\d{2}-\d{2}$/);
  const [request] = PAYMENT_REQUESTS as never[];
  await requestSection!.onSend!(request!);
  await requestSection!.onCancel!(request!, "Paid in cash");
  await paymentSection!.onRefund!(PAYMENTS[0] as never, {
    amount: { amount: 1000, currency: "EUR" },
    reason: "Fabric left over",
  });
  expect(perform.mock.calls).toEqual([
    ["payment-request-send", { paymentRequestId: PAYMENT_REQUESTS[0]!.id }],
    ["payment-request-cancel", { paymentRequestId: PAYMENT_REQUESTS[0]!.id, reason: "Paid in cash" }],
    [
      "payment-refund",
      { paymentId: PAYMENTS[0]!.id, amount: { amount: 1000, currency: "EUR" }, reason: "Fabric left over" },
    ],
  ]);
  expect(refresh).toHaveBeenCalledTimes(3);
});

test("without the ways, no buttons", async () => {
  await open(false);
  expect(requestSection!.onSend).toBeUndefined();
  expect(requestSection!.onCancel).toBeUndefined();
  expect(paymentSection!.onRefund).toBeUndefined();
});
