"use client";
import { use, useMemo } from "react";
import { PaymentRequestSection } from "@sharadox/payment-web-library/payment-request-section";
import { PaymentSection } from "@sharadox/payment-web-library/payment-section";
import { useJobCall } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobPaymentSectionProperties } from "@sharadox/platform-web-library/job-payment-section/type";

/**
 * A job's payments, composed from payment-web-library's sections: the client's payment requests (Send and Cancel
 * for an account that may: `payment-request-send`, `payment-request-cancel`) and their payments (Refund:
 * `payment-refund`), with a line saying they are the client's, of every job: no operation lists one job's requests
 * yet (`job_payment_request` is the platform's link).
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
}: JobPaymentSectionProperties) {
  const send = use(maySend);
  const cancel = use(mayCancel);
  const refund = use(mayRefund);
  const call = useJobCall(perform);
  const today = useMemo(() => new Date().toISOString().slice(0, 10), []);
  return (
    <div className={styles.section}>
      <p className={styles.note}>{say(JOB_WORDS.payment.scope, locale)}</p>
      <PaymentRequestSection
        locale={locale}
        currency={currency}
        today={today}
        requests={requests}
        {...(send ? { onSend: (request) => call("payment-request-send", { paymentRequestId: request.id }) } : {})}
        {...(cancel
          ? { onCancel: (request, reason) => call("payment-request-cancel", { paymentRequestId: request.id, reason }) }
          : {})}
      />
      <PaymentSection
        locale={locale}
        currency={currency}
        payments={payments}
        {...(refund
          ? { onRefund: (payment, given) => call("payment-refund", { paymentId: payment.id, ...given }) }
          : {})}
      />
    </div>
  );
}
