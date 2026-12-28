"use client";
import { Suspense, use } from "react";
import { CommissionSection } from "@sharadox/referral-web-library/commission-section";
import { REFERRAL_WORDS } from "@sharadox/referral-web-library/referral-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { CommissionLedgerProperties } from "@sharadox/platform-web-library/commission-ledger/type";

const NONE = Promise.resolve({ payout: false, cancel: false });

/** The section once the commissions, the referrers and the ways are there. */
function LoadedLedger({ locale, commissions, perform, payoutKinds, ...properties }: CommissionLedgerProperties) {
  const listed = use(commissions);
  const referrers = properties.referrers ? use(properties.referrers) : undefined;
  const may = use(properties.allowed ?? NONE);
  const named = new Map((referrers ?? []).map((referrer) => [referrer.value, referrer.label]));
  const referrerOf = new Map(listed.map((commission) => [commission.id, commission.referrerPartyId]));
  const answer = (name: string, input: object) =>
    explainScreenAnswer(perform!(name, input), locale, REFERRAL_WORDS.refusal);
  return (
    <CommissionSection
      hideTitle={properties.hideTitle ?? false}
      locale={locale}
      commissions={listed}
      {...(payoutKinds ? { payoutKinds } : {})}
      {...(referrers ? { referrerName: (commission) => named.get(commission.referrerPartyId) ?? "" } : {})}
      {...(perform && may.payout
        ? {
            onPayoutCreate: async (commissionIds, kind) => {
              const referrerPartyId = referrerOf.get(commissionIds[0]!);
              if (referrerPartyId === undefined) return { reason: "commission-missing" };
              return answer("commission-payout-create", { referrerPartyId, commissionIds, kind });
            },
          }
        : {})}
      {...(perform && may.cancel
        ? { onCancel: (commission, reason) => answer("commission-cancel", { commissionId: commission.id, reason }) }
        : {})}
    />
  );
}

/**
 * Commissions in referral-web-library's `CommissionSection`: for staff (the Referrals area), each with its referrer's
 * name, earned ones selected one referrer at a time and paid together (`commission-payout-create`, in cash or as
 * credit as the company allows) and Cancel Commission (`commission-cancel`), as the account may; on a referrer's own
 * page (no `perform`), their commissions without actions. While the data is on its way, the section's skeleton.
 *
 * @example
 * <CommissionLedger locale="pt" commissions={commissions} referrers={referrers} perform={screen.perform} allowed={allowed} />
 */
export function CommissionLedger(properties: CommissionLedgerProperties) {
  return (
    <Suspense
      fallback={
        <CommissionSection
          hideTitle={properties.hideTitle ?? false}
          locale={properties.locale}
          commissions={properties.commissions}
        />
      }
    >
      <LoadedLedger {...properties} />
    </Suspense>
  );
}
