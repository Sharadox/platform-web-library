import { LEAD_AREA_WORDS } from "@sharadox/platform-web-library/lead-words";
import { isRefusal, toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import type { Party } from "@sharadox/party-web-library/party/type";
import type { Lead } from "@sharadox/lead-web-library/lead-query/type";
import type { LeadQuotationMade } from "@sharadox/platform-web-library/lead-quotation-make/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Make a Quotation on a lead, through the site's action: the lead's Party becomes a client (`party-update` with the
 * `client` role, when it isn't one yet), a draft job is made for it (`job-create`, titled "Quotation for <Name>"),
 * and the lead is recorded as quoted with that job (`lead-quote`). It answers the job's number, or the first refusal
 * (`lead-party-missing` for a lead without a Party yet). Each step is its own operation: a refusal after the job is
 * made leaves the draft job.
 *
 * @example
 * const { answer, number } = await makeLeadQuotation(perform, "en", lead.id);
 * if (answer === null) router.push(`/en/job/${number}`);
 */
export async function makeLeadQuotation(
  perform: PlatformPerform,
  locale: PlatformLocale,
  leadId: string,
): Promise<LeadQuotationMade> {
  const refused = async (answer: ReturnType<PlatformPerform>) => ({ answer: await toScreenAnswer(answer) });
  const leadAnswer = await perform("lead-read", { leadId });
  if (isRefusal(leadAnswer)) return refused(Promise.resolve(leadAnswer));
  const { partyId } = leadAnswer.result as Lead;
  if (partyId === null) return { answer: { reason: "lead-party-missing" } };
  const partyAnswer = await perform("party-read", { partyId });
  if (isRefusal(partyAnswer)) return refused(Promise.resolve(partyAnswer));
  const party = partyAnswer.result as Party;
  if (!party.roles.includes("client")) {
    const updated = await perform("party-update", { partyId, roles: [...party.roles, "client"] });
    if (isRefusal(updated)) return refused(Promise.resolve(updated));
  }
  const title = LEAD_AREA_WORDS.quotation.title[locale].replace("{name}", party.name);
  const jobAnswer = await perform("job-create", { clientPartyId: partyId, title });
  if (isRefusal(jobAnswer)) return refused(Promise.resolve(jobAnswer));
  const { jobId, number } = jobAnswer.result as { jobId: string; number: string };
  const quoted = await perform("lead-quote", { leadId, jobId });
  if (isRefusal(quoted)) return refused(Promise.resolve(quoted));
  return { answer: null, number };
}
