"use client";
import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import { Suspense, use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { PaymentRequestCard } from "@sharadox/platform-web-library/payment-request-card";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { WorkPaymentListProperties } from "@sharadox/platform-web-library/work-payment-list/type";

/** The list once the requests are in. */
function LoadedList({ locale, perform, requests, methods, numberingStyle }: WorkPaymentListProperties) {
  const shown = use(requests).filter((request) => request.state !== "draft" && request.state !== "canceled");
  if (shown.length === 0)
    return (
      <Card>
        <EmptyState
          icon="euro"
          title={say(WORK_AREA_WORDS.empty.payment, locale)}
          description={say(WORK_AREA_WORDS.empty.paymentText, locale)}
          headingLevel={3}
          compact
        />
      </Card>
    );
  return (
    <ul className={styles.list} aria-label={say(WORK_AREA_WORDS.section.payment, locale)}>
      {shown.map((request) => (
        <li key={request.id}>
          <PaymentRequestCard
            locale={locale}
            mode="client"
            perform={perform}
            request={request}
            title={writeDocumentNumber("payment-request", request.number, locale, numberingStyle)}
            methods={methods ?? ["card"]}
          />
        </li>
      ))}
    </ul>
  );
}

/**
 * The client's payments, one `PaymentRequestCard` each in client mode: what each asks, what is paid and still to pay,
 * its due day, and Pay (a checkout through `payment-request-checkout-create`, coming back to the page) while something
 * is owed. Drafts and canceled requests aren't shown. While on its way, a card's skeleton.
 *
 * @example
 * <WorkPaymentList locale="pt" perform={screen.perform} requests={requests} methods={["card", "mb-way", "multibanco"]} />
 */
export function WorkPaymentList(properties: WorkPaymentListProperties) {
  return (
    <Suspense
      fallback={
        <Card>
          <Skeleton label={say(PLATFORM_WORDS.common.loading, properties.locale)} shape="card" />
        </Card>
      }
    >
      <LoadedList {...properties} />
    </Suspense>
  );
}
