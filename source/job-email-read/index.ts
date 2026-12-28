import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";

/**
 * A job's email (`job-ready`, `job-delivered`, `review-request`; `subjectId` the job) to its client, in the client's
 * language: the job's number and title, leading to the client's page of that job; the review request leads to the
 * configuration's `reminders.reviewAddress` and can be turned off. Null for an unknown job, and for a review request
 * without a review address.
 *
 * @example
 * const email = await readJobEmail(server, transaction, { identifier: "job-ready", audience: "client", subjectId: jobId, jobId });
 */
export const readJobEmail: ClientEmailRead = async (server, database, message) => {
  const identifier = message.identifier as PlatformEmailIdentifier;
  const review = identifier === "review-request";
  const { reviewAddress } = server.configuration.reminders;
  if (review && !reviewAddress) return null;
  const job = await database
    .selectFrom("job")
    .select(["number", "title", "client_party_id"])
    .where("id", "=", message.subjectId)
    .executeTakeFirst();
  if (!job) return null;
  return {
    identifier,
    partyId: job.client_party_id,
    locale: await readPartyLanguage(server, job.client_party_id, database),
    values: { number: job.number, title: job.title },
    page: review ? { address: reviewAddress! } : { path: `work/${job.number}` },
    optional: review,
  };
};
