"use client";
import { Suspense, use } from "react";
import { writeReferralAddress } from "@sharadox/referral-web-library/referral-link";
import { ReferralCodeSection } from "@sharadox/referral-web-library/referral-code-section";
import { REFERRAL_WORDS } from "@sharadox/referral-web-library/referral-words";
import { REFERRAL_AREA_WORDS } from "@sharadox/platform-web-library/referral-area-words";
import { usePageRefresh } from "@sharadox/platform-web-library/page-refresh";
import { say } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { ReferralCode } from "@sharadox/referral-web-library/referral/type";
import type { ReferralCodeLedgerProperties } from "@sharadox/platform-web-library/referral-code-ledger/type";

/** The section once the referrers and the ways are there (the codes stream into it). */
function LoadedLedger(properties: ReferralCodeLedgerProperties) {
  const { locale, currency, today, perform, codes, linkHome, defaults } = properties;
  const referrers = use(properties.referrers);
  const may = use(properties.allowed);
  const named = new Map(referrers.map((referrer) => [referrer.value, referrer.label]));
  const refresh = usePageRefresh();
  // Once done, the page is read again, so the list shows the codes as the server keeps them; the answer (so the
  // loader's end and the notification) waits until they are drawn.
  const answer = async (name: string, input: object) => {
    const answered = await explainScreenAnswer(perform(name, input), locale, REFERRAL_WORDS.refusal);
    if (answered === null) await refresh();
    return answered;
  };
  const byId = (code: ReferralCode) => ({ referralCodeId: code.id });
  return (
    <ReferralCodeSection
      locale={locale}
      currency={currency}
      today={today}
      codes={codes}
      referrers={referrers}
      referrerName={(code) => named.get(code.referrerPartyId) ?? ""}
      linkAddress={(code) => writeReferralAddress(linkHome, code.code)}
      {...(defaults ? { defaults } : {})}
      {...(may.create
        ? {
            onCreate: async ({ referrerPartyId, ...value }) =>
              referrerPartyId
                ? answer("referral-code-create", { ...value, referrerPartyId })
                : { reason: say(REFERRAL_AREA_WORDS.refusal.chooseReferrer, locale) },
          }
        : {})}
      {...(may.write
        ? {
            onSave: (code, { code: text, ways, discount, earning, expiryDate, useLimit }) =>
              answer("referral-code-update", {
                ...byId(code),
                ...(text === undefined ? {} : { code: text }),
                ways,
                discount,
                earning,
                expiryDate,
                useLimit,
              }),
            onDisable: (code) => answer("referral-code-disable", byId(code)),
            onEnable: (code) => answer("referral-code-enable", byId(code)),
          }
        : {})}
    />
  );
}

/**
 * The Referrals area's Codes section: referral-web-library's `ReferralCodeSection` (Add Code first, then each code's
 * card with its referrer, ways, what it gives and earns, its link and copy buttons) wired to the registry:
 * `referral-code-create` for the referrer chosen, `-update`, `-disable` and `-enable`, as the account may, the page read
 * again once each is done, and its answer (Add Code's loader, the notification) once that is drawn. While the
 * data is on its way, the section with a skeleton and Add disabled.
 *
 * @example
 * <ReferralCodeLedger locale="pt" currency="EUR" today={today} perform={screen.perform} codes={codes}
 *   referrers={referrers} allowed={allowed} linkHome="https://luispiresdecor.com/pt" />
 */
export function ReferralCodeLedger(properties: ReferralCodeLedgerProperties) {
  return (
    <Suspense
      fallback={
        <ReferralCodeSection
          locale={properties.locale}
          currency={properties.currency}
          today={properties.today}
          codes={properties.codes}
        />
      }
    >
      <LoadedLedger {...properties} />
    </Suspense>
  );
}
