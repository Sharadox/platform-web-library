import { LEAD_AREA_WORDS } from "@sharadox/platform-web-library/lead-words";
import { isRefusal, toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { readLeadContact } from "@sharadox/platform-web-library/lead-contact-read";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { Party, PartySummary } from "@sharadox/party-web-library/party/type";
import type { LeadContact } from "@sharadox/platform-web-library/lead-contact-read/type";
import type { Lead } from "@sharadox/lead-web-library/lead-query/type";
import type { LeadQuotationMade } from "@sharadox/platform-web-library/lead-quotation-make/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Make a Quotation on a lead, through the site's action: the lead's Party becomes a client (`party-update` with the
 * `client` role, when it isn't one yet), a draft job is made for it (`job-create`, titled "Quotation for <Name>"),
 * and the lead is recorded as quoted with that job (`lead-quote`). It answers the job's id, or the first refusal
 * (`lead-party-missing` for a lead left without a Party). A lead without a Party (a booking's) gets one first, linked
 * with `lead-update`: the client whose Email is the one in the lead's text (`readLeadContact`, found by `party-list`),
 * else the one `choose` answers (the person picks a client or makes one from the lead's name and Email; null: none).
 * Each step is its own operation: a refusal after the job is made leaves the draft job.
 *
 * @example
 * const { answer, jobId } = await makeLeadQuotation(perform, "en", lead.id, (contact) => askForClient(contact));
 * if (answer === null) router.push(`/en/job/${jobId}`);
 */
export async function makeLeadQuotation(
  perform: PlatformPerform,
  locale: PlatformLocale,
  leadId: string,
  choose?: (contact: LeadContact) => Promise<string | null>,
): Promise<LeadQuotationMade> {
  const refused = async (answer: ReturnType<PlatformPerform>) => ({ answer: await toScreenAnswer(answer) });
  const leadAnswer = await perform("lead-read", { leadId });
  if (isRefusal(leadAnswer)) return refused(Promise.resolve(leadAnswer));
  const lead = leadAnswer.result as Lead;
  let { partyId } = lead;
  if (partyId === null) {
    const contact = readLeadContact(lead.messageText);
    if (contact.email !== null) {
      const found = await perform("party-list", { search: contact.email });
      if (isRefusal(found)) return refused(Promise.resolve(found));
      const email = contact.email.toLowerCase();
      const items = (found.result as Page<PartySummary>).items;
      partyId = items.find((party) => party.email?.toLowerCase() === email)?.id ?? null;
    }
    partyId ??= choose ? await choose(contact) : null;
    if (partyId === null) return { answer: { reason: "lead-party-missing" } };
    const linked = await perform("lead-update", { leadId, partyId });
    if (isRefusal(linked)) return refused(Promise.resolve(linked));
  }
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
  const { jobId } = jobAnswer.result as { jobId: string };
  const quoted = await perform("lead-quote", { leadId, jobId });
  if (isRefusal(quoted)) return refused(Promise.resolve(quoted));
  return { answer: null, jobId };
}
