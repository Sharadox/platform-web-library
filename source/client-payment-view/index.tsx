"use client";
import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import { Suspense, use } from "react";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { PaymentRequestSection } from "@sharadox/payment-web-library/payment-request-section";
import { PaymentSection } from "@sharadox/payment-web-library/payment-section";
import { AllowedContent } from "@sharadox/platform-web-library/allowed-content";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ClientPaymentViewProperties } from "@sharadox/platform-web-library/client-payment-view/type";

/**
 * A party's Payments on its page, read-only (asking, recording and refunding are the job's and Finance's): its
 * payment requests (payment-web-library's `PaymentRequestSection`) and the payments received from it
 * (`PaymentSection`), each a note in its place when the account may not read it.
 *
 * @example
 * <ClientPaymentView locale="en" currency="EUR" today="2027-01-05" timeZone="Europe/Lisbon" requests={requests} payments={payments} … />
 */
/** The payments, each allocation named after its request ("Payment Request 2027/1", or "PP 2027/1" in the code style) once the requests are in. */
function PaymentList({
  locale,
  currency,
  timeZone,
  payments,
  requests,
  numberingStyle,
}: Pick<ClientPaymentViewProperties, "locale" | "currency" | "timeZone" | "payments" | "requests" | "numberingStyle">) {
  const labels = use(requests).map((request) => ({
    id: request.id,
    label: writeDocumentNumber("payment-request", request.number, locale, numberingStyle),
  }));
  return (
    <PaymentSection locale={locale} currency={currency} timeZone={timeZone} payments={payments} requests={labels} />
  );
}

export function ClientPaymentView({
  locale,
  currency,
  today,
  timeZone = "UTC",
  requestsAllowed,
  paymentsAllowed,
  requests,
  payments,
  numberingStyle,
}: ClientPaymentViewProperties) {
  const notice = say(PLATFORM_WORDS.common.unreadable, locale);
  const loading = <Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, locale)} />;
  return (
    <div className={styles.payments}>
      <Suspense fallback={loading}>
        <AllowedContent allowed={requestsAllowed} notice={notice}>
          <PaymentRequestSection locale={locale} currency={currency} today={today} requests={requests} />
        </AllowedContent>
      </Suspense>
      <Suspense fallback={loading}>
        <AllowedContent allowed={paymentsAllowed} notice={notice}>
          <PaymentList
            locale={locale}
            currency={currency}
            timeZone={timeZone}
            payments={payments}
            requests={requests}
            numberingStyle={numberingStyle}
          />
        </AllowedContent>
      </Suspense>
    </div>
  );
}
