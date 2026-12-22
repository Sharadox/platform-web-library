import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import { writeWebsiteAddress } from "@sharadox/platform-web-library/website-address-write";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";

/**
 * A Party's own email, in its language: `your-work-is-here` (`subjectId` the Party), when signing in linked its account
 * to it, leading to its work; `lead-follow-up` (`subjectId` the follow-up), when staff's follow-up of a lead with a
 * Party comes due, leading to the company's site (`documents.website`), an email the Party may turn off. Null for a
 * lead of no Party.
 *
 * @example
 * const email = await readPartyEmail(server, transaction, { identifier: "your-work-is-here", audience: "client", subjectId: partyId, jobId: null });
 */
export const readPartyEmail: ClientEmailRead = async (server, database, message) => {
  if (message.identifier === "your-work-is-here") {
    const partyId = message.subjectId;
    return {
      identifier: "your-work-is-here",
      partyId,
      locale: await readPartyLanguage(server, partyId, database),
      values: {},
      page: { path: "work" },
    };
  }
  const lead = await database
    .selectFrom("lead_follow_up")
    .innerJoin("lead_party", "lead_party.lead_id", "lead_follow_up.lead_id")
    .select("lead_party.party_id")
    .where("lead_follow_up.id", "=", message.subjectId)
    .executeTakeFirst();
  if (!lead) return null;
  const { website } = server.configuration.documents;
  return {
    identifier: "lead-follow-up",
    partyId: lead.party_id,
    locale: await readPartyLanguage(server, lead.party_id, database),
    values: {},
    page: { address: writeWebsiteAddress(website) },
    optional: true,
  };
};
