"use client";
import { use, useMemo } from "react";
import { PaymentRequestSection } from "@sharadox/payment-web-library/payment-request-section";
import { PaymentSection } from "@sharadox/payment-web-library/payment-section";
import { useJobCall } from "@sharadox/platform-web-library/job-action";
import styles from "./index.module.scss";
import type { JobPaymentSectionProperties } from "@sharadox/platform-web-library/job-payment-section/type";

/**
 * A job's payments, composed from payment-web-library's sections: the job's own payment requests (Send and Cancel
 * for an account that may: `payment-request-send`, `payment-request-cancel`) and the payments made to them (Refund:
 * `payment-refund`).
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
