"use client";
import { Suspense, use } from "react";
import { PaymentSection } from "@sharadox/payment-web-library/payment-section";
import { PAYMENT_WORDS } from "@sharadox/payment-web-library/payment-words";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { PaymentLedgerProperties } from "@sharadox/platform-web-library/payment-ledger/type";

const NEVER = new Promise<never>(() => {});

/** The ledger once the open requests, the names and the ways are there (the payments stream into it). */
function LoadedLedger({ locale, currency, perform, payments, requests, names, allowed }: PaymentLedgerProperties) {
  const open = use(requests);
  const named = use(names);
  const may = use(allowed);
  const payerOf = new Map(open.map((request) => [request.id, request.payerPartyId]));
  return (
    <PaymentSection
      locale={locale}
      currency={currency}
      payments={payments}
      requests={open.map((request) => {
        const name = named[request.payerPartyId];
        return { id: request.id, label: name ? `${request.number} · ${name}` : request.number };
      })}
      {...(may.record
        ? {
            onRecord: async ({ paymentRequestId, ...record }) => {
              const payerPartyId = paymentRequestId === undefined ? undefined : payerOf.get(paymentRequestId);
              if (payerPartyId === undefined) return { reason: say(FINANCE_WORDS.received.chooseRequest, locale) };
              return explainScreenAnswer(
                perform("payment-record", { payerPartyId, ...record, paymentRequestIds: [paymentRequestId] }),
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
 * where it is placed, its refunds and disputes) wired to the registry: Record Payment (`payment-record`, on the open
 * request chosen, for that request's payer) and Refund (`payment-refund`, which asks for a fresh Authentication: its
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
