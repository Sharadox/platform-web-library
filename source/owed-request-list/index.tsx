"use client";
import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import { Suspense, use } from "react";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { PaymentRequestCard } from "@sharadox/platform-web-library/payment-request-card";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { OwedRequestListProperties } from "@sharadox/platform-web-library/owed-request-list/type";

/** The cards once the requests and the payers' names are there. */
function LoadedList({ locale, perform, requests, names, allowed, numberingStyle }: OwedRequestListProperties) {
  const shown = use(requests);
  const named = use(names);
  if (shown.length === 0)
    return (
      <EmptyState
        icon="euro"
        title={say(FINANCE_WORDS.owed.none, locale)}
        description={say(FINANCE_WORDS.owed.noneText, locale)}
        headingLevel={3}
        compact
      />
    );
  return (
    <div className={styles.list}>
      {shown.map((request) => {
        const name = named[request.payerPartyId];
        const number = writeDocumentNumber("payment-request", request.number, locale, numberingStyle);
        return (
          <PaymentRequestCard
            key={request.id}
            locale={locale}
            mode="staff"
            request={request}
            perform={perform}
            allowed={allowed}
            title={name ? `${number} · ${name}` : number}
          />
        );
      })}
    </div>
  );
}

/**
 * Finance's Owed section: every payment request sent and not fully paid, overdue first, each on its
 * `PaymentRequestCard` (staff: Cancel Request as the account may) named by its number and payer; "Nothing Owed" when
 * there is none. While the requests are on their way, one card with skeletons.
 *
 * @example
 * <OwedRequestList locale="pt" perform={screen.perform} requests={owed} names={names} allowed={allowed} />
 */
export function OwedRequestList(properties: OwedRequestListProperties) {
  return (
    <Suspense fallback={<PaymentRequestCard locale={properties.locale} mode="staff" perform={properties.perform} />}>
      <LoadedList {...properties} />
    </Suspense>
  );
}
