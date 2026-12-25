"use client";
import { Suspense, use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { SkeletonValue } from "@sharadox/interface-web-library/skeleton-value";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { formatMoney } from "@sharadox/money-web-library/money-format";
import { REFUND_TONE } from "@sharadox/payment-web-library/payment-tone";
import {
  formatDay,
  methodWords,
  PAYMENT_LOCALE_TAGS,
  refundStateWords,
} from "@sharadox/payment-web-library/payment-words";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { StatusTone } from "@sharadox/interface-web-library/status-badge/type";
import type { DisputeState, Money, Payment } from "@sharadox/payment-web-library/payment/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { RefundListProperties } from "@sharadox/platform-web-library/refund-list/type";

const DISPUTE_TONE: Record<DisputeState, StatusTone> = { open: "warning", won: "success", lost: "danger" };

/** One refund or dispute as its card shows it. */
interface Entry {
  id: string;
  kind: "refund" | "dispute";
  state: string;
  tone: StatusTone;
  amount: Money;
  reason?: string;
  payment: Payment;
  createdAt: Date;
}

const dayOf = (date: Date) => date.toISOString().slice(0, 10);

/** Every refund and dispute of the payments, the latest first. */
function entriesOf(payments: readonly Payment[], locale: PlatformLocale): Entry[] {
  return payments
    .flatMap((payment) => [
      ...payment.refunds.map((refund): Entry => ({
        id: refund.id,
        kind: "refund",
        state: refundStateWords(refund.state, locale),
        tone: REFUND_TONE[refund.state],
        amount: refund.amount,
        reason: refund.reason,
        payment,
        createdAt: refund.createdAt,
      })),
      ...payment.disputes.map((dispute): Entry => ({
        id: dispute.id,
        kind: "dispute",
        state: say(FINANCE_WORDS.refund[dispute.state], locale),
        tone: DISPUTE_TONE[dispute.state],
        amount: dispute.amount,
        payment,
        createdAt: dispute.createdAt,
      })),
    ])
    .sort((first, second) => second.createdAt.getTime() - first.createdAt.getTime());
}

/** The cards once the payments and names are there. */
function LoadedList({ locale, payments, names }: RefundListProperties) {
  const entries = entriesOf(use(payments), locale);
  const named = use(names);
  const tag = PAYMENT_LOCALE_TAGS[locale];
  if (entries.length === 0)
    return (
      <EmptyState
        icon="refresh"
        title={say(FINANCE_WORDS.refund.none, locale)}
        description={say(FINANCE_WORDS.refund.noneText, locale)}
        headingLevel={3}
        compact
      />
    );
  return (
    <div className={styles.list}>
      {entries.map((entry) => {
        const name = named[entry.payment.payerPartyId];
        const kind = say(FINANCE_WORDS.refund[entry.kind], locale);
        const { payment } = entry;
        return (
          <Card key={entry.id} title={name ? `${kind} · ${name}` : kind} description={null}>
            <div className={styles.entry}>
              <StatusBadge tone={entry.tone}>{entry.state}</StatusBadge>
              <dl className={styles.details}>
                <div>
                  <dt>{say(FINANCE_WORDS.refund.amount, locale)}</dt>
                  <dd>{formatMoney(entry.amount, tag)}</dd>
                </div>
                <div>
                  <dt>{say(FINANCE_WORDS.refund.payment, locale)}</dt>
                  <dd>
                    {`${formatMoney(payment.amount, tag)} · ${methodWords(payment.method, locale)} · ${formatDay(dayOf(payment.receivedAt), locale)}`}
                  </dd>
                </div>
                <div>
                  <dt>{say(FINANCE_WORDS.refund.day, locale)}</dt>
                  <dd>{formatDay(dayOf(entry.createdAt), locale)}</dd>
                </div>
                {entry.reason && (
                  <div>
                    <dt>{say(FINANCE_WORDS.refund.reason, locale)}</dt>
                    <dd>{entry.reason}</dd>
                  </div>
                )}
              </dl>
            </div>
          </Card>
        );
      })}
    </div>
  );
}

/**
 * Finance's Refunds and Disputes section: every refund (pending, refunded or failed, with its reason) and every dispute
 * a payer's bank opened (open, won or lost) of the payments given, the latest first, each on its own card with its
 * payer, amount, the payment it is of and its day; "No Refunds or Disputes" when there is none. A refund is made from
 * the Received section. While the payments are on their way, a card with skeletons.
 *
 * @example
 * <RefundList locale="pt" payments={payments} names={names} />
 */
export function RefundList(properties: RefundListProperties) {
  const { locale } = properties;
  return (
    <Suspense
      fallback={
        <Card title={say(FINANCE_WORDS.refund.refund, locale)} description={null}>
          <div className={styles.entry} aria-busy="true">
            <SkeletonValue width="10ch" label={say(PLATFORM_WORDS.common.loading, locale)} />
            <SkeletonValue width="20ch" />
          </div>
        </Card>
      }
    >
      <LoadedList {...properties} />
    </Suspense>
  );
}
