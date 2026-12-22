import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";

/**
 * `referral-code-created` (`subjectId` the code) to its referrer, in the referrer's language: the code to give to
 * whoever they recommend, leading to their referrals' page. Null for an unknown code.
 *
 * @example
 * const email = await readReferralCodeEmail(server, transaction, { identifier: "referral-code-created", audience: "referrer", subjectId: referralCodeId, jobId: null });
 */
export const readReferralCodeEmail: ClientEmailRead = async (server, database, message) => {
  const code = await database
    .selectFrom("referral_code")
    .select(["code", "referrer_party_id"])
    .where("id", "=", message.subjectId)
    .executeTakeFirst();
  if (!code) return null;
  const partyId = code.referrer_party_id;
  return {
    identifier: "referral-code-created",
    partyId,
    locale: await readPartyLanguage(server, partyId, database),
    values: { code: code.code },
    page: { path: "your-referral" },
  };
};
