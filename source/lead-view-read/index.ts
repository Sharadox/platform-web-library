import { translateLeadText } from "@sharadox/platform-web-library/lead-text-translate";
import type { LeadRequestNames } from "@sharadox/platform-web-library/lead-request-name-read/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { LeadView } from "@sharadox/lead-web-library/lead-card/type";
import type { LeadSummary } from "@sharadox/lead-web-library/lead-query/type";

/**
 * A page of leads as the lead screens show them: each with its Party's name (`readName`, once per Party; null for a
 * lead without one, or one the account may not read). Item types' names stay out: no operation gives the item types'
 * ids yet. With a `locale`, each text's booking form labels in that language, and its requests named in it from
 * `requests` (`translateLeadText`).
 *
 * @example
 * const views = await nameLeads(page, (partyId) => screen.read<Party>("party-read", { partyId }).then(({ name }) => name));
 */
export async function nameLeads(
  page: Page<LeadSummary>,
  readName: (partyId: string) => Promise<string | null>,
  locale?: PlatformLocale,
  requests: LeadRequestNames = {},
): Promise<Page<LeadView>> {
  const ids = [...new Set(page.items.flatMap(({ partyId }) => (partyId ? [partyId] : [])))];
  const names = new Map(await Promise.all(ids.map(async (id) => [id, await readName(id)] as const)));
  return {
    items: page.items.map((lead) => ({
      ...lead,
      ...(locale ? { messageText: translateLeadText(lead.messageText, locale, requests) } : {}),
      partyName: lead.partyId ? names.get(lead.partyId)! : null,
    })),
    nextCursor: page.nextCursor,
  };
}
