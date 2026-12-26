"use client";
import { Suspense, use } from "react";
import { useRouter } from "next/navigation";
import { PaymentSection } from "@sharadox/payment-web-library/payment-section";
import { PAYMENT_WORDS } from "@sharadox/payment-web-library/payment-words";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { useIdentityConfirm } from "@sharadox/platform-web-library/identity-confirm";
import { say } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { PaymentLedgerProperties } from "@sharadox/platform-web-library/payment-ledger/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";

/** No placed requests: one promise, so reading it never suspends again. */
const NONE: Promise<readonly ShownPaymentRequest[]> = Promise.resolve([]);

/**
 * The payer a request no longer open is given in the section's list: no payer Record Payment offers is it, so the
 * request is only named (the section offers the chosen payer's requests, and those without a payer).
 */
const NAMED_ONLY = "";

/** The ledger once the open requests, the names and the ways are there (the payments stream into it). */
function LoadedLedger({
  locale,
  currency,
  timeZone = "UTC",
  perform,
  payments,
  requests,
  placed = NONE,
  names,
  allowed,
}: PaymentLedgerProperties) {
  const router = useRouter();
  const { dialog, confirming } = useIdentityConfirm(locale);
  const open = use(requests);
  const closed = use(placed).filter((request) => !open.some(({ id }) => id === request.id));
  const named = use(names);
  const may = use(allowed);
  /** Once done, the page is read again: the payments, their requests and what is owed as the server keeps them. */
  const refreshed = async (answer: ReturnType<typeof explainScreenAnswer>) => {
    const answered = await answer;
    if (answered === null) router.refresh();
    return answered;
  };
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
    <>
      {dialog}
      <PaymentSection
        locale={locale}
        currency={currency}
        timeZone={timeZone}
        payments={payments}
        requests={[
          ...open.map((request) => ({ id: request.id, label: label(request), payerPartyId: request.payerPartyId })),
          ...closed.map((request) => ({ id: request.id, label: label(request), payerPartyId: NAMED_ONLY })),
        ]}
        payers={payers}
        {...(may.record
          ? {
              onRecord: async ({ payerPartyId, paymentRequestId, ...record }) => {
                if (payerPartyId === undefined) return { reason: say(FINANCE_WORDS.received.choosePayer, locale) };
                return refreshed(
                  explainScreenAnswer(
                    perform("payment-record", {
                      payerPartyId,
                      ...record,
                      paymentRequestIds: paymentRequestId === undefined ? oldestOf(payerPartyId) : [paymentRequestId],
                    }),
                    locale,
                    PAYMENT_WORDS.refusal,
                  ),
                );
              },
            }
          : {})}
        {...(may.refund
          ? {
              onRefund: (payment, refund) =>
                refreshed(
                  explainScreenAnswer(
                    confirming(() => perform("payment-refund", { paymentId: payment.id, ...refund })),
                    locale,
                    PAYMENT_WORDS.refusal,
                  ),
                ),
            }
          : {})}
      />
    </>
  );
}

/**
 * Finance's Received section: payment-web-library's `PaymentSection` (each payment with its method, day, reference,
 * where it is placed, "number · payer", also on a request no longer open: `placed`), its refunds and disputes) wired to
 * the registry, the page read again once each change is done: Record Payment (`payment-record`, for the
 * payer chosen among the open requests' payers, on the request chosen or, Oldest Open First, on that payer's open
 * requests, the one due first first; a refusal reverts the row and says why) and Refund (`payment-refund`, which asks
 * for a fresh Authentication: Confirm It's You, `useIdentityConfirm`, then Try Again; canceled, the platform's words), each as the account may. While the data is on its way, the section with a
 * skeleton and no actions.
 *
 * @example
 * <PaymentLedger locale="pt" currency="EUR" timeZone="Europe/Lisbon" perform={screen.perform} payments={payments} requests={owed} names={names} allowed={allowed} />
 */
export function PaymentLedger(properties: PaymentLedgerProperties) {
  return (
    <Suspense
      fallback={
        <PaymentSection
          locale={properties.locale}
          currency={properties.currency}
          timeZone={properties.timeZone ?? "UTC"}
          payments={properties.payments}
        />
      }
    >
      <LoadedLedger {...properties} />
    </Suspense>
  );
}
