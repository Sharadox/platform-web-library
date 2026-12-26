"use client";
import { use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { PaymentRequestSection } from "@sharadox/payment-web-library/payment-request-section";
import { PaymentSection } from "@sharadox/payment-web-library/payment-section";
import { PAYMENT_WORDS } from "@sharadox/payment-web-library/payment-words";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { useJobCall } from "@sharadox/platform-web-library/job-action";
import { readOpenMoment } from "@sharadox/platform-web-library/open-moment-read";
import { say } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import { zonedParts } from "@sharadox/time-web-library/zoned-time";
import styles from "./index.module.scss";
import type { PaymentRequestState } from "@sharadox/payment-web-library/payment/type";
import type { PaymentSectionProperties } from "@sharadox/payment-web-library/payment-section/type";
import type { JobPaymentSectionProperties } from "@sharadox/platform-web-library/job-payment-section/type";

/** The requests a payment may be placed on. */
const OPEN: ReadonlySet<PaymentRequestState> = new Set(["sent", "overdue", "partly-paid"]);
const NONE = Promise.resolve(false);
const NO_CLOSURES: readonly never[] = [];
/** The payer a request no longer open is given: none Record Payment offers, so the request is only named. */
const NAMED_ONLY = "";

/**
 * A job's payments, composed from payment-web-library's sections: the job's own payment requests (Send and Cancel
 * for an account that may: `payment-request-send`, `payment-request-cancel`; and its Add Request, a payment requested
 * by hand for the job's client, `job-payment-request-create`, due by default on the company's first open day from
 * today, skipping its `closures`) and the payments made to them (Refund:
 * `payment-refund`), with Record Payment for an account that may (`payment-record`): the payer chosen among `payers`
 * (the job's client first, then the other payers of its requests), on the open request chosen or, Oldest Open First,
 * on that payer's open requests, the one due first first. Every payment names the requests it paid "1001 · Ana
 * Silva" (the number alone without the payer's name), open or not, never by id. A refusal reverts the row and says why.
 *
 * @example
 * <JobPaymentSection locale="en" perform={perform} currency="EUR" requests={requests} payments={payments} … />
 */
export function JobPaymentSection({
  locale,
  perform,
  currency,
  requests,
  payments,
  maySend,
  mayCancel,
  mayRefund,
  mayRecord = NONE,
  mayCreate = NONE,
  jobId,
  timeZone = "UTC",
  closures = NO_CLOSURES,
  payers,
}: JobPaymentSectionProperties) {
  const send = use(maySend);
  const cancel = use(mayCancel);
  const refund = use(mayRefund);
  const record = use(mayRecord);
  const create = use(mayCreate) && jobId !== undefined;
  const call = useJobCall(perform, locale, PAYMENT_WORDS.refusal);
  const router = useRouter();
  const all = use(requests);
  const given = payers ? use(payers) : [];
  const named = new Map(given.map(({ partyId, name }) => [partyId, name]));
  /** "1001 · Ana Silva" (the number alone without the payer's name): never the request's id. */
  const label = (request: (typeof all)[number]) => {
    const name = named.get(request.payerPartyId);
    return name ? `${request.number} · ${name}` : request.number;
  };
  const open = all.filter((request) => OPEN.has(request.state));
  // Every request of the job is named; only the open ones carry their payer, so Record Payment offers only those.
  const namedRequests = [
    ...open.map((request) => ({ id: request.id, label: label(request), payerPartyId: request.payerPartyId })),
    ...all
      .filter((request) => !OPEN.has(request.state))
      .map((request) => ({ id: request.id, label: label(request), payerPartyId: NAMED_ONLY })),
  ];
  // The first day the company is open from today (today itself, unless a closure holds it): a new request's due day.
  const firstOpenDay = useMemo(
    () => zonedParts(readOpenMoment(new Date(), closures, timeZone), timeZone).date,
    [closures, timeZone],
  );
  /** Record Payment's payers and action, on the open requests. */
  const recordProperties = (): Partial<PaymentSectionProperties> => {
    const oldestOf = (payerPartyId: string) =>
      open
        .filter((request) => request.payerPartyId === payerPartyId)
        .toSorted((one, other) => one.dueDate.localeCompare(other.dueDate))
        .map((request) => request.id);
    return {
      payers: given,
      onRecord: async ({ payerPartyId, paymentRequestId, ...money }) => {
        if (payerPartyId === undefined) return { reason: say(FINANCE_WORDS.received.choosePayer, locale) };
        const answer = await explainScreenAnswer(
          perform("payment-record", {
            payerPartyId,
            ...money,
            paymentRequestIds: paymentRequestId === undefined ? oldestOf(payerPartyId) : [paymentRequestId],
          }),
          locale,
          PAYMENT_WORDS.refusal,
        );
        if (answer === null) router.refresh();
        return answer;
      },
    };
  };
  return (
    <div className={styles.section}>
      <PaymentRequestSection
        locale={locale}
        currency={currency}
        today={firstOpenDay}
        requests={requests}
        {...(create
          ? {
              onCreate: ({ amount, dueDate }) => call("job-payment-request-create", { jobId, amount, dueDate }),
            }
          : {})}
        {...(send ? { onSend: (request) => call("payment-request-send", { paymentRequestId: request.id }) } : {})}
        {...(cancel
          ? { onCancel: (request, reason) => call("payment-request-cancel", { paymentRequestId: request.id, reason }) }
          : {})}
      />
      <PaymentSection
        locale={locale}
        currency={currency}
        timeZone={timeZone}
        payments={payments}
        requests={namedRequests}
        {...(record && payers ? recordProperties() : {})}
        {...(refund
          ? { onRefund: (payment, given) => call("payment-refund", { paymentId: payment.id, ...given }) }
          : {})}
      />
    </div>
  );
}
