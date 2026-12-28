import { readPartyNames } from "@sharadox/platform-web-library/party-name-read";
import { writeDocumentNumber } from "@sharadox/platform-web-library/document-number-write";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { CommandSearchGroup, CommandSearchResult } from "@sharadox/interface-web-library/command-search/type";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { LeadSummary } from "@sharadox/lead-web-library/lead-query/type";
import type { PartySummary } from "@sharadox/party-web-library/party/type";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { StockItem } from "@sharadox/stock-web-library/stock/type";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { PlatformSearchAction, PlatformSearchGroupKey } from "@sharadox/platform-web-library/platform-search/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

/** How many of each kind the search shows. */
const SHOWN = 5;
/** How many leads and documents the search looks through (they have no search of their own yet). */
const LOOKED = 100;

/** The actions the search offers, in order, each for an account that may do its way. */
export const PLATFORM_SEARCH_ACTIONS: readonly PlatformSearchAction[] = [
  {
    key: "job-add",
    label: PLATFORM_WORDS.searchAction.jobAdd,
    action: "job",
    way: "create",
    segment: "job",
    icon: "plus",
  },
  {
    key: "lead-add",
    label: PLATFORM_WORDS.searchAction.leadAdd,
    action: "lead",
    way: "create",
    segment: "lead",
    icon: "plus",
  },
  {
    key: "client-add",
    label: PLATFORM_WORDS.searchAction.clientAdd,
    action: "client",
    way: "create",
    segment: "client",
    icon: "plus",
  },
  {
    key: "visit-book",
    label: PLATFORM_WORDS.searchAction.visitBook,
    action: "appointment",
    way: "create",
    segment: "schedule",
    icon: "calendar",
  },
  {
    key: "material-order",
    label: PLATFORM_WORDS.searchAction.materialOrder,
    action: "supplier-order",
    way: "create",
    segment: "stock",
    icon: "truck",
  },
  {
    key: "arrival-record",
    label: PLATFORM_WORDS.searchAction.arrivalRecord,
    action: "stock-arrival",
    way: "create",
    segment: "scan",
    icon: "qr-code",
  },
  {
    key: "task-today",
    label: PLATFORM_WORDS.searchAction.taskToday,
    action: "assigned-task",
    way: "read",
    segment: "feed",
    icon: "check",
  },
];

/** Whether every word of the query is in the text (case aside). */
const holds = (text: string, words: readonly string[]) => {
  const lower = text.toLowerCase();
  return words.every((word) => lower.includes(word));
};
/** A read the account may not do (or that fails) finds nothing. */
const orNothing = <Item>(read: Promise<Page<Item>>): Promise<Item[]> => read.then((page) => page.items).catch(() => []);
/** A group with its words and its first five (or `shown`), left out when it found nothing. */
const group = (
  screen: PlatformScreen,
  key: PlatformSearchGroupKey,
  results: readonly CommandSearchResult[],
  shown = SHOWN,
): CommandSearchGroup[] =>
  results.length > 0
    ? [{ key, label: say(PLATFORM_WORDS.searchGroup[key], screen.locale), results: results.slice(0, shown) }]
    : [];

/** The actions this account may do whose words hold the query's (every action without one). */
async function actions(screen: PlatformScreen, words: readonly string[]): Promise<CommandSearchResult[]> {
  const allowed = await Promise.all(PLATFORM_SEARCH_ACTIONS.map((action) => screen.may(action.action, action.way)));
  return PLATFORM_SEARCH_ACTIONS.filter(
    (action, index) => allowed[index] && holds(say(action.label, screen.locale), words),
  ).map((action) => ({
    key: `action-${action.key}`,
    label: say(action.label, screen.locale),
    href: `/${screen.locale}/${action.segment}`,
    icon: action.icon,
  }));
}

/**
 * What the platform's search (Ctrl+K) offers before anything is typed: the actions this account may do (Add Job, Add
 * Lead, Book a Visit, Today's Tasks…), or nothing.
 *
 * @example
 * <PlatformShell … suggestions={await platformSearchSuggestions(screen)} />
 */
export async function platformSearchSuggestions(screen: PlatformScreen): Promise<CommandSearchGroup[]> {
  return group(screen, "action", await actions(screen, []), PLATFORM_SEARCH_ACTIONS.length);
}

/**
 * The platform's search (Ctrl+K): the actions this account may do whose words match, then jobs by number or title
 * (`job-list`, with their client's name), clients and suppliers by name, email or tax number (`party-list`), leads by
 * their words or their person's name (`lead-list`), materials by name or SKU (`stock-item-list`) and documents by
 * number (payment requests, `payment-request-list`, each to its page; quotations, `quotation-list`, the newest version
 * to its job's Money tab), each a link, up to 5 of each. Every read goes through the screen
 * with the session's Access: what the account may not read finds nothing, so the results follow its Roles. Nothing
 * typed finds nothing.
 *
 * @example
 * // A site's "use server" action:
 * export async function search(locale: PlatformLocale, query: string) {
 *   return searchPlatform(await readSignedInScreen(locale, `/${locale}`), query);
 * }
 */
export async function searchPlatform(screen: PlatformScreen, query: string): Promise<CommandSearchGroup[]> {
  const typed = query.trim();
  if (!typed) return [];
  const words = typed.toLowerCase().split(/\s+/);
  const { locale } = screen;
  const [found, jobs, parties, leads, materials, requests, quotations] = await Promise.all([
    actions(screen, words),
    orNothing(screen.read<Page<JobSummary>>("job-list", { search: typed, limit: SHOWN })),
    orNothing(screen.read<Page<PartySummary>>("party-list", { search: typed, limit: SHOWN })),
    orNothing(screen.read<Page<LeadSummary>>("lead-list", { limit: LOOKED })),
    orNothing(screen.read<Page<StockItem>>("stock-item-list", { search: typed, limit: SHOWN })),
    orNothing(screen.read<Page<PaymentRequest>>("payment-request-list", { limit: LOOKED })),
    orNothing(screen.read<Page<QuotationSummary>>("quotation-list", { limit: LOOKED })),
  ]);
  const names = await readPartyNames(screen, [
    ...jobs.map((job) => job.clientPartyId),
    ...leads.flatMap((lead) => (lead.partyId ? [lead.partyId] : [])),
  ]);
  const jobWord = say(PLATFORM_WORDS.search.job, locale);
  const leadName = (lead: LeadSummary) => (lead.partyId ? names[lead.partyId] : undefined);
  return [
    ...group(screen, "action", found),
    ...group(
      screen,
      "job",
      jobs.map((job) => ({
        key: `job-${job.id}`,
        label: `${jobWord} ${job.number}`,
        description: [job.title, names[job.clientPartyId]].filter(Boolean).join(" · "),
        href: `/${locale}/job/${job.id}`,
        icon: "wrench",
      })),
    ),
    ...group(
      screen,
      "party",
      parties.map((party) => ({
        key: `party-${party.id}`,
        label: party.name,
        ...(party.email ? { description: party.email } : {}),
        href: `/${locale}/client/${party.id}`,
        icon: "users",
      })),
    ),
    ...group(
      screen,
      "lead",
      leads
        .filter((lead) => holds(`${leadName(lead) ?? ""} ${lead.messageText}`, words))
        .slice(0, SHOWN)
        .map((lead) => ({
          key: `lead-${lead.id}`,
          label: leadName(lead) ?? say(PLATFORM_WORDS.search.lead, locale),
          description: lead.messageText,
          href: `/${locale}/lead#lead-${lead.id}`,
          icon: "email",
        })),
    ),
    ...group(
      screen,
      "material",
      materials.map((item) => ({
        key: `material-${item.id}`,
        label: item.name,
        description: item.sku,
        href: `/${locale}/stock`,
        icon: "package",
      })),
    ),
    ...group(screen, "document", [
      ...requests
        .filter((request) => holds(request.number, words))
        .slice(0, SHOWN)
        .map((request) => ({
          key: `payment-request-${request.id}`,
          label: writeDocumentNumber("payment-request", request.number, locale, screen.numberingStyle),
          href: `/${locale}/payment-request/${request.id}`,
          icon: "euro" as const,
        })),
      // A quotation's newest version only (the list is newest first), to its job's Money tab.
      ...quotations
        .filter((quotation, index) => quotations.findIndex((one) => one.number === quotation.number) === index)
        .filter((quotation) => holds(quotation.number, words))
        .slice(0, SHOWN)
        .map((quotation) => ({
          key: `quotation-${quotation.id}`,
          label: writeDocumentNumber("quotation", quotation.number, locale, screen.numberingStyle),
          description: `${say(PLATFORM_WORDS.search.version, locale)} ${quotation.version}`,
          href: `/${locale}/job/${quotation.jobId}#money`,
          icon: "document-check" as const,
        })),
    ]),
  ];
}
