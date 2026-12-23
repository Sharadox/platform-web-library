"use client";
import { Suspense, use } from "react";
import { CommissionPayoutSection } from "@sharadox/referral-web-library/commission-payout-section";
import { REFERRAL_WORDS } from "@sharadox/referral-web-library/referral-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { CommissionPayout } from "@sharadox/referral-web-library/referral/type";
import type { PayoutLedgerProperties } from "@sharadox/platform-web-library/payout-ledger/type";

const NONE = Promise.resolve({ write: false, delete: false });

/** Where a payout's document opens: the application's `/file/<id>.pdf`. */
const documentAddress = (payout: CommissionPayout) =>
  payout.document ? `/file/${payout.document.fileId}.pdf` : undefined;

/** The section once the referrers and the ways are there (the payouts stream into it). */
function LoadedLedger({ locale, payouts, perform, ...properties }: PayoutLedgerProperties) {
  const referrers = properties.referrers ? use(properties.referrers) : undefined;
  const may = use(properties.allowed ?? NONE);
  const named = new Map((referrers ?? []).map((referrer) => [referrer.value, referrer.label]));
  const answer = (name: string, payout: CommissionPayout) =>
    explainScreenAnswer(perform!(name, { commissionPayoutId: payout.id }), locale, REFERRAL_WORDS.refusal);
  return (
    <CommissionPayoutSection
      hideTitle={properties.hideTitle ?? false}
      locale={locale}
      payouts={payouts}
      documentAddress={documentAddress}
      {...(referrers ? { referrerName: (payout) => named.get(payout.referrerPartyId) ?? "" } : {})}
      {...(perform && may.write ? { onPay: (payout) => answer("commission-payout-pay", payout) } : {})}
      {...(perform && may.delete ? { onDelete: (payout) => answer("commission-payout-delete", payout) } : {})}
    />
  );
}

/**
 * Payouts in referral-web-library's `CommissionPayoutSection` (each with its total, cash with what is withheld and
 * paid out, or credit; the referrer's document opening as a PDF): for staff, each with its referrer's name, Mark Paid
 * (`commission-payout-pay`; cash only once its document is set) and Delete Payout (`commission-payout-delete`), as
 * the account may; on a referrer's own page (no `perform`), their payouts without actions. Set Document waits for the
 * platform's file upload (see the README). While the data is on its way, the section's skeleton.
 *
 * @example
 * <PayoutLedger locale="pt" payouts={payouts} referrers={referrers} perform={screen.perform} allowed={allowed} />
 */
export function PayoutLedger(properties: PayoutLedgerProperties) {
  return (
    <Suspense
      fallback={
        <CommissionPayoutSection
          hideTitle={properties.hideTitle ?? false}
          locale={properties.locale}
          payouts={properties.payouts}
        />
      }
    >
      <LoadedLedger {...properties} />
    </Suspense>
  );
}
