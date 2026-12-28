import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";

/**
 * An approval's email (`approval-requested`, `approval-reminder`; `subjectId` the approval) to its job's client, in the
 * client's language: the job's number and the approval's title, leading to the approval's page with a `?link=` (it
 * shows the approval; answering needs a sign-in). The reminder can be turned off. Null for an unknown approval.
 *
 * @example
 * const email = await readApprovalEmail(server, transaction, { identifier: "approval-requested", audience: "client", subjectId, jobId });
 */
export const readApprovalEmail: ClientEmailRead = async (server, database, message) => {
  const identifier = message.identifier as PlatformEmailIdentifier;
  const approval = await database
    .selectFrom("approval")
    .innerJoin("job", "job.id", "approval.job_id")
    .select(["approval.id", "approval.title", "job.number", "job.client_party_id"])
    .where("approval.id", "=", message.subjectId)
    .executeTakeFirst();
  if (!approval) return null;
  return {
    identifier,
    partyId: approval.client_party_id,
    locale: await readPartyLanguage(server, approval.client_party_id, database),
    values: { number: approval.number, title: approval.title },
    page: { path: `approval/${approval.id}`, link: { type: "approval", subjectId: approval.id } },
    optional: identifier === "approval-reminder",
  };
};
