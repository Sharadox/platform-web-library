import { createMoney } from "@sharadox/money-web-library/money";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";

/**
 * `commission-earned` (`subjectId` the commission) to the referrer of its code, in the referrer's language: the amount
 * earned, leading to their referrals' page. Null for an unknown commission.
 *
 * @example
 * const email = await readCommissionEmail(server, transaction, { identifier: "commission-earned", audience: "referrer", subjectId, jobId });
 */
export const readCommissionEmail: ClientEmailRead = async (server, database, message) => {
  const commission = await database
    .selectFrom("commission")
    .innerJoin("referral_code", "referral_code.id", "commission.referral_code_id")
    .select(["commission.amount", "referral_code.referrer_party_id"])
    .where("commission.id", "=", message.subjectId)
    .executeTakeFirst();
  if (!commission) return null;
  const partyId = commission.referrer_party_id;
  const locale = await readPartyLanguage(server, partyId, database);
  const { currency, timeZone } = server.configuration.company;
  return {
    identifier: "commission-earned",
    partyId,
    locale,
    values: { amount: createEmailFormat(locale, timeZone).money(createMoney(Number(commission.amount), currency)) },
    page: { path: "your-referral" },
  };
};
