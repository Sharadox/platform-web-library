"use client";
import { Suspense, use } from "react";
import { PaymentSection } from "@sharadox/payment-web-library/payment-section";
import { PAYMENT_WORDS } from "@sharadox/payment-web-library/payment-words";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { PaymentLedgerProperties } from "@sharadox/platform-web-library/payment-ledger/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";

const NEVER = new Promise<never>(() => {});

/** The ledger once the open requests, the names and the ways are there (the payments stream into it). */
function LoadedLedger({ locale, currency, perform, payments, requests, names, allowed }: PaymentLedgerProperties) {
  const open = use(requests);
  const named = use(names);
  const may = use(allowed);
  const label = (request: ShownPaymentRequest) => {
    const name = named[request.payerPartyId];
    return name ? `${request.number} · ${name}` : request.number;
  };
  // Every payer of an open request, once, in the requests' order: one without a name goes by its request's number.
  const payers = [...new Map(open.map((request) => [request.payerPartyId, request])).values()].map((request) => ({
    partyId: request.payerPartyId,
    name: named[request.payerPartyId] || request.number,
  }));
  /** The chosen payer's open requests, the one due first first: where Oldest Open First places the money. */
  const oldestOf = (payerPartyId: string) =>
    open
      .filter((request) => request.payerPartyId === payerPartyId)
      .toSorted((one, other) => one.dueDate.localeCompare(other.dueDate))
      .map((request) => request.id);
  return (
    <PaymentSection
      locale={locale}
      currency={currency}
      payments={payments}
      requests={open.map((request) => ({ id: request.id, label: label(request), payerPartyId: request.payerPartyId }))}
      payers={payers}
      {...(may.record
        ? {
            onRecord: async ({ payerPartyId, paymentRequestId, ...record }) => {
              if (payerPartyId === undefined) return { reason: say(FINANCE_WORDS.received.choosePayer, locale) };
              return explainScreenAnswer(
                perform("payment-record", {
                  payerPartyId,
                  ...record,
                  paymentRequestIds: paymentRequestId === undefined ? oldestOf(payerPartyId) : [paymentRequestId],
                }),
                locale,
                PAYMENT_WORDS.refusal,
              );
            },
          }
        : {})}
      {...(may.refund
        ? {
            onRefund: (payment, refund) =>
              explainScreenAnswer(
                perform("payment-refund", { paymentId: payment.id, ...refund }),
                locale,
                PAYMENT_WORDS.refusal,
              ),
          }
        : {})}
    />
  );
}

/**
 * Finance's Received section: payment-web-library's `PaymentSection` (each payment with its method, day, reference,
 * where it is placed, its refunds and disputes) wired to the registry: Record Payment (`payment-record`, for the
 * payer chosen among the open requests' payers, on the request chosen or, Oldest Open First, on that payer's open
 * requests, the one due first first; a refusal reverts the row and says why) and Refund (`payment-refund`, which asks for a fresh Authentication: its
 * refusal shows the platform's words), each as the account may. While the data is on its way, the section with a
 * skeleton and no actions.
 *
 * @example
 * <PaymentLedger locale="pt" currency="EUR" perform={screen.perform} payments={payments} requests={owed} names={names} allowed={allowed} />
 */
export function PaymentLedger(properties: PaymentLedgerProperties) {
  return (
    <Suspense fallback={<PaymentSection locale={properties.locale} currency={properties.currency} payments={NEVER} />}>
      <LoadedLedger {...properties} />
    </Suspense>
  );
}
