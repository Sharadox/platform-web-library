// @vitest-environment happy-dom
import { cleanup, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { JobPaymentSection } from "@sharadox/platform-web-library/job-payment-section";
import { renderJob } from "../test-fixture/job-render";
import { ANA, PAYMENT_REQUESTS, PAYMENTS } from "../test-fixture/job-fixture";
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
  expect(screen.queryByText(/of this client, from all their jobs/)).toBeNull();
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

test('a payment\'s requests are named "number · payer" even without Record Payment, never by their id', async () => {
  await renderJob(
    <JobPaymentSection
      locale="en"
      perform={vi.fn()}
      currency="EUR"
      requests={Promise.resolve(PAYMENT_REQUESTS as never)}
      payments={Promise.resolve(PAYMENTS as never)}
      payers={Promise.resolve([{ partyId: ANA, name: "Ana Reis" }])}
      maySend={Promise.resolve(false)}
      mayCancel={Promise.resolve(false)}
      mayRefund={Promise.resolve(true)}
    />,
  );
  expect(paymentSection!.onRecord).toBeUndefined();
  expect(paymentSection!.requests).toEqual([
    { id: PAYMENT_REQUESTS[0]!.id, label: "2027/1 · Ana Reis", payerPartyId: "" },
    { id: PAYMENT_REQUESTS[1]!.id, label: "2027/2 · Ana Reis", payerPartyId: "" },
  ]);
  cleanup();
  // Without the payers' names, the number alone.
  await open(false);
  expect(paymentSection!.requests).toEqual([
    { id: PAYMENT_REQUESTS[0]!.id, label: "2027/1", payerPartyId: "" },
    { id: PAYMENT_REQUESTS[1]!.id, label: "2027/2", payerPartyId: "" },
  ]);
});

test("without the ways, no buttons", async () => {
  await open(false);
  expect(requestSection!.onSend).toBeUndefined();
  expect(requestSection!.onCancel).toBeUndefined();
  expect(paymentSection!.onRefund).toBeUndefined();
});

test("Record Payment for the job's client or another payer, on a request or the payer's open ones, due first first", async () => {
  const perform = vi.fn<(name: string, input?: unknown) => Promise<{ result: unknown } | { reason: string }>>(
    async () => ({ result: null }),
  );
  const OTHER = "01940000-0000-7000-8000-00000000b009";
  const [paid, draft] = PAYMENT_REQUESTS as unknown as { id: string; dueDate: string }[];
  const later = { ...paid!, id: "01940000-0000-7000-8000-0000000ee003", number: "2027/3", state: "sent" };
  const sooner = {
    ...paid!,
    id: "01940000-0000-7000-8000-0000000ee004",
    number: "2027/4",
    state: "overdue",
    dueDate: "2027-01-02",
  };
  const theirs = {
    ...paid!,
    id: "01940000-0000-7000-8000-0000000ee005",
    number: "2027/5",
    state: "partly-paid",
    payerPartyId: OTHER,
  };
  await renderJob(
    <JobPaymentSection
      locale="en"
      perform={perform}
      currency="EUR"
      requests={Promise.resolve([paid, draft, later, sooner, theirs] as never)}
      payments={Promise.resolve(PAYMENTS as never)}
      payers={Promise.resolve([
        { partyId: ANA, name: "Ana Reis" },
        { partyId: OTHER, name: "Hotel Mar" },
      ])}
      maySend={Promise.resolve(false)}
      mayCancel={Promise.resolve(false)}
      mayRecord={Promise.resolve(true)}
      mayRefund={Promise.resolve(false)}
    />,
  );
  expect(paymentSection!.payers).toEqual([
    { partyId: ANA, name: "Ana Reis" },
    { partyId: OTHER, name: "Hotel Mar" },
  ]);
  // The open ones with their payer (Record Payment offers them), then the others, only named: "number · payer".
  expect(paymentSection!.requests).toEqual([
    { id: later.id, label: "2027/3 · Ana Reis", payerPartyId: ANA },
    { id: sooner.id, label: "2027/4 · Ana Reis", payerPartyId: ANA },
    { id: theirs.id, label: "2027/5 · Hotel Mar", payerPartyId: OTHER },
    { id: paid!.id, label: "2027/1 · Ana Reis", payerPartyId: "" },
    { id: draft!.id, label: "2027/2 · Ana Reis", payerPartyId: "" },
  ]);
  const money = { amount: { amount: 5000, currency: "EUR" }, method: "cash" as const, reference: "Shop" };
  expect(await paymentSection!.onRecord!({ ...money, payerPartyId: ANA })).toBeNull();
  expect(await paymentSection!.onRecord!({ ...money, payerPartyId: OTHER, paymentRequestId: theirs.id })).toBeNull();
  expect(perform.mock.calls).toEqual([
    ["payment-record", { payerPartyId: ANA, ...money, paymentRequestIds: [sooner.id, later.id] }],
    ["payment-record", { payerPartyId: OTHER, ...money, paymentRequestIds: [theirs.id] }],
  ]);
  expect(refresh).toHaveBeenCalledTimes(2);
  // A refusal goes back to the section, which reverts the row and says why.
  perform.mockResolvedValueOnce({ reason: "amount-invalid" });
  expect(await paymentSection!.onRecord!({ ...money, payerPartyId: ANA })).toEqual({ reason: "amount-invalid" });
  expect(await paymentSection!.onRecord!(money)).toEqual({ reason: "Choose who paid." });
});

test("Request Payment, for an account that may: a draft for the job's client, due by default on the first open day", async () => {
  const day = (offset: number) => new Date(Date.now() + offset * 86_400_000).toISOString().slice(0, 10);
  const perform = vi.fn<(name: string, input?: unknown) => Promise<{ result: unknown }>>(async () => ({
    result: null,
  }));
  await renderJob(
    <JobPaymentSection
      locale="en"
      perform={perform}
      currency="EUR"
      jobId="job-1"
      timeZone="UTC"
      closures={[{ from: day(-1), to: day(2) }]}
      requests={Promise.resolve(PAYMENT_REQUESTS as never)}
      payments={Promise.resolve(PAYMENTS as never)}
      maySend={Promise.resolve(false)}
      mayCancel={Promise.resolve(false)}
      mayRefund={Promise.resolve(false)}
      mayCreate={Promise.resolve(true)}
    />,
  );
  // Today falls in a closure: the form's due date starts on the first day after it.
  expect(requestSection!.today).toBe(day(3));
  expect(await requestSection!.onCreate!({ amount: { amount: 2_500, currency: "EUR" }, dueDate: day(10) })).toBeNull();
  expect(perform.mock.calls).toEqual([
    ["job-payment-request-create", { jobId: "job-1", amount: { amount: 2_500, currency: "EUR" }, dueDate: day(10) }],
  ]);
  expect(refresh).toHaveBeenCalledTimes(1);
  cleanup();
  // Without the way (or without the job), no Request Payment, and today is the first day.
  await open(true);
  expect(requestSection!.onCreate).toBeUndefined();
});

// The payments' days are on the company's clock, the same on the server and in the browser (else hydration fails).
test("the payments section writes days on the company's clock", async () => {
  await renderJob(
    <JobPaymentSection
      locale="en"
      perform={vi.fn()}
      currency="EUR"
      timeZone="Europe/Lisbon"
      requests={Promise.resolve(PAYMENT_REQUESTS as never)}
      payments={Promise.resolve(PAYMENTS as never)}
      maySend={Promise.resolve(false)}
      mayCancel={Promise.resolve(false)}
      mayRefund={Promise.resolve(false)}
    />,
  );
  expect(paymentSection?.timeZone).toBe("Europe/Lisbon");
});
