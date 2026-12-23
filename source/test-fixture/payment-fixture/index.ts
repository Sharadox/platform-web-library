import type { Payment, PaymentRequest } from "@sharadox/payment-web-library/payment/type";

const euros = (amount: number) => ({ amount, currency: "EUR" });

/**
 * For tests and fixtures: a payment request as `payment-request-list` answers it (a 50% deposit, sent), changed by
 * `changes`.
 *
 * @example
 * const request = testPaymentRequest({ state: "paid" });
 */
export function testPaymentRequest(changes: Partial<PaymentRequest> = {}): PaymentRequest {
  return {
    id: "0193f0a0-0000-7000-8000-0000000000e1",
    payerPartyId: "0193f0a0-0000-7000-8000-0000000000a1",
    number: "2027-0001",
    amount: euros(84_500),
    dueDate: "2027-01-12",
    kind: { type: "percentage", basisPoints: 5000, baseAmount: euros(169_000) },
    scheduleStepId: null,
    gates: [],
    state: "sent",
    paid: euros(0),
    refunded: euros(0),
    owed: euros(84_500),
    inProgress: false,
    fileId: null,
    createdAt: new Date("2027-01-05T10:00:00Z"),
    sentAt: new Date("2027-01-05T10:05:00Z"),
    canceledAt: null,
    canceledReason: null,
    ...changes,
  };
}

/**
 * For tests and fixtures: a payment as `payment-list` answers it (a bank transfer placed on the deposit), changed
 * by `changes`.
 *
 * @example
 * const payment = testPayment({ method: "cash" });
 */
export function testPayment(changes: Partial<Payment> = {}): Payment {
  return {
    id: "0193f0a0-0000-7000-8000-0000000000f1",
    payerPartyId: "0193f0a0-0000-7000-8000-0000000000a1",
    amount: euros(84_500),
    receivedAt: new Date("2027-01-06T11:30:00Z"),
    method: "bank-transfer",
    source: { type: "manual", reference: "TRF 2027/0106 Maria Fernandes" },
    allocations: [
      {
        id: "0193f0a0-0000-7000-8000-0000000000f2",
        paymentRequestId: "0193f0a0-0000-7000-8000-0000000000e1",
        amount: euros(84_500),
        refunded: euros(0),
      },
    ],
    refunded: euros(0),
    unallocated: euros(0),
    refunds: [],
    disputes: [],
    ...changes,
  };
}
