import type { Kysely } from "kysely";
import { WorkRefusal } from "@sharadox/work-web-library/work-refusal";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The terms a job's next quotation is offered under: the `terms_version` of the company's current terms
 * (`documents.terms.version`, recorded by `prepareTermsVersions`) in the language the job's client is written to
 * (`readPartyLanguage`). Undefined when the job doesn't exist (freezing then refuses `job-missing` itself); refuses
 * `terms-version-missing` when that version isn't recorded in that language (a quotation without terms can't be
 * accepted, so it is never sent without them).
 *
 * @example
 * const termsVersionId = await readQuotationTerms(server, jobId); // the client's language's current terms
 */
export async function readQuotationTerms(
  server: PlatformServer,
  jobId: string,
  database: Kysely<PlatformDatabase> = server.database,
): Promise<string | undefined> {
  const job = await database.selectFrom("job").select("client_party_id").where("id", "=", jobId).executeTakeFirst();
  if (!job) return undefined;
  const locale = await readPartyLanguage(server, job.client_party_id, database);
  const terms = await database
    .selectFrom("terms_version")
    .select("id")
    .where("identifier", "=", server.configuration.documents.terms.version)
    .where("locale_identifier", "=", locale)
    .executeTakeFirst();
  if (!terms) throw new WorkRefusal("terms-version-missing", { jobId, locale });
  return terms.id;
}
