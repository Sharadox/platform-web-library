import { sql } from "kysely";
import { createMoney } from "@sharadox/money-web-library/money";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";

/**
 * A commission's email to its referrer, in the referrer's language, leading to their referrals' page:
 * `commission-earned` (`subjectId` the commission) with the amount earned, `commission-paid` (`subjectId` the payout)
 * with the amount paid (a cash payout's net of the tax withheld; a credit's whole amount). Null for an unknown one.
 *
 * @example
 * const email = await readCommissionEmail(server, transaction, { identifier: "commission-earned", audience: "referrer", subjectId, jobId });
 */
export const readCommissionEmail: ClientEmailRead = async (server, database, message) => {
  const paid = message.identifier === "commission-paid";
  const row = await (paid
    ? database
        .selectFrom("commission_payout")
        .leftJoin("commission_payout_cash", "commission_payout_cash.commission_payout_id", "commission_payout.id")
        .select([
          "commission_payout.amount",
          sql<string>`coalesce(commission_payout_cash.withholding_amount, 0)`.as("withheld"),
          "commission_payout.referrer_party_id",
        ])
        .where("commission_payout.id", "=", message.subjectId)
        .executeTakeFirst()
    : database
        .selectFrom("commission")
        .innerJoin("referral_code", "referral_code.id", "commission.referral_code_id")
        .select(["commission.amount", "referral_code.referrer_party_id", sql<string>`0`.as("withheld")])
        .where("commission.id", "=", message.subjectId)
        .executeTakeFirst());
  if (row) {
    const partyId = row.referrer_party_id;
    const locale = await readPartyLanguage(server, partyId, database);
    const { currency, timeZone } = server.configuration.company;
    return {
      identifier: paid ? "commission-paid" : "commission-earned",
      partyId,
      locale,
      values: {
        amount: createEmailFormat(locale, timeZone).money(
          createMoney(Number(row.amount) - Number(row.withheld), currency),
        ),
      },
      page: { path: "your-referral" },
    };
  }
  return null;
};
