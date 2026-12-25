import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type {
  PlatformArea,
  PlatformAreaDefinition,
  PlatformAreaGroup,
  PlatformAreaGroupDefinition,
  PlatformAreaKey,
  PlatformAreaOptions,
} from "@sharadox/platform-web-library/platform-area/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * The side menu's groups, in order: Work (the day's work: Home, the tasks, the schedule, the jobs, the scanner),
 * Clients (the people the company works for: leads, clients and suppliers, referrals), Company (what runs the
 * business: stock, money, reports, configuration) and Your Space (a client's or referrer's own).
 */
export const PLATFORM_AREA_GROUPS: readonly PlatformAreaGroupDefinition[] = [
  { key: "work", label: PLATFORM_WORDS.areaGroup.work },
  { key: "client", label: PLATFORM_WORDS.areaGroup.client },
  { key: "company", label: PLATFORM_WORDS.areaGroup.company },
  { key: "own", label: PLATFORM_WORDS.areaGroup.own },
];

/**
 * The platform's areas in the order of its menu (the plan's Pages): Home first (each Role's own start: whoever may
 * read another area), staff's, then a linked client's, each with its group and icon in the side menu. Each is shown
 * only to an account that may read it, so the menu follows whatever the Roles allow; the server still refuses every
 * operation itself.
 */
export const PLATFORM_AREAS: readonly PlatformAreaDefinition[] = [
  { key: "home", segment: "home", read: [], group: "work", icon: "home" },
  { key: "feed", segment: "feed", read: [{ action: "assigned-task", way: "read" }], group: "work", icon: "bolt" },
  {
    key: "scan",
    segment: "scan",
    group: "work",
    icon: "qr-code",
    read: [
      { action: "assigned-task", way: "read" },
      { action: "stock", way: "read" },
      { action: "supplier-order", way: "write" },
      { action: "stock-arrival", way: "create" },
    ],
  },
  {
    key: "job",
    segment: "job",
    group: "work",
    icon: "wrench",
    read: [
      { action: "job", way: "read" },
      { action: "open-job", way: "read" },
    ],
  },
  {
    key: "client",
    segment: "client",
    group: "client",
    icon: "users",
    read: [
      { action: "client", way: "read" },
      { action: "supplier", way: "read" },
      { action: "referral", way: "read" },
    ],
  },
  { key: "lead", segment: "lead", read: [{ action: "lead", way: "read" }], group: "client", icon: "email" },
  {
    key: "schedule",
    segment: "schedule",
    read: [{ action: "appointment", way: "read" }],
    group: "work",
    icon: "calendar",
  },
  {
    key: "stock",
    segment: "stock",
    group: "company",
    icon: "package",
    read: [
      { action: "stock", way: "read" },
      { action: "supplier-order", way: "read" },
      { action: "stock-arrival", way: "read" },
      { action: "stock-arrival", way: "create" },
    ],
  },
  {
    key: "finance",
    segment: "finance",
    group: "company",
    icon: "euro",
    read: [
      { action: "payment-request", way: "read" },
      { action: "payment", way: "read" },
      { action: "invoice", way: "read" },
    ],
  },
  { key: "report", segment: "report", read: [{ action: "report", way: "read" }], group: "company", icon: "chart-bar" },
  { key: "referral", segment: "referral", read: [{ action: "referral", way: "read" }], group: "client", icon: "gift" },
  {
    key: "configuration",
    segment: "configuration",
    read: [{ action: "configuration", way: "read" }],
    group: "company",
    icon: "settings",
  },
  {
    key: "work",
    segment: "work",
    read: [{ action: "own-work", way: "read" }],
    linkedParty: true,
    group: "own",
    icon: "document-check",
  },
  {
    key: "yourReferral",
    segment: "your-referral",
    read: [{ action: "own-referral", way: "read" }],
    linkedParty: true,
    group: "own",
    icon: "gift",
  },
];

/** Areas whose pages answer more than their own segment (`/job/12` is Jobs'; `/quotation/…` is the client's work). */
const OWNED_SEGMENTS: Readonly<Record<string, PlatformAreaKey>> = {
  item: "job",
  quotation: "work",
  "payment-request": "work",
  approval: "work",
  appointment: "work",
  s: "scan",
};

/**
 * The areas an account may read, in the menu's order, as links in the reader's language with their pages' sections.
 *
 * @example
 * platformAreas({ locale: "en", allowed: ["job", "feed"] }); // [{ key: "feed", href: "/en/feed", … }, { key: "job", … }]
 */
export function platformAreas({ locale, allowed, sections = {} }: PlatformAreaOptions): PlatformArea[] {
  const shown = new Set(allowed);
  return PLATFORM_AREAS.filter((area) => shown.has(area.key)).map((area) => ({
    key: area.key,
    label: say(PLATFORM_WORDS.area[area.key], locale),
    description: say(PLATFORM_WORDS.areaText[area.key], locale),
    href: `/${locale}/${area.segment}`,
    sections: (sections[area.key] ?? []).map((section) => ({ ...section, href: `#${section.key}` })),
    icon: area.icon,
    group: area.group,
  }));
}

/** The side menu's order inside a group: Work's as the day goes (Home, the tasks, the schedule…), Leads before Clients. */
const GROUP_ORDER: readonly PlatformAreaKey[] = ["home", "feed", "schedule", "job", "scan", "lead", "client"];

/**
 * The areas an account may read in the side menu's groups (`PLATFORM_AREA_GROUPS`), in the reader's language: a
 * group without areas is left out, and Home joins the first group with another area (a client's Your Space).
 *
 * @example
 * platformAreaGroups(platformAreas({ locale, allowed }), locale); // [{ key: "work", label: "Work", areas: [...] }, …]
 */
export function platformAreaGroups(areas: readonly PlatformArea[], locale: PlatformLocale): PlatformAreaGroup[] {
  const others = areas.filter((area) => area.key !== "home");
  const home = areas.find((area) => area.key === "home");
  const homeGroup = others[0]?.group;
  const rank = (area: PlatformArea) => {
    const place = GROUP_ORDER.indexOf(area.key);
    return place === -1 ? GROUP_ORDER.length + others.indexOf(area) : place;
  };
  return PLATFORM_AREA_GROUPS.map((group) => ({
    key: group.key,
    label: say(group.label, locale),
    areas: [...(home && homeGroup === group.key ? [home] : []), ...others.filter((area) => area.group === group.key)]
      .map((area) => ({ area, rank: area === home ? -1 : rank(area) }))
      .toSorted((first, second) => first.rank - second.rank)
      .map(({ area }) => area),
  })).filter((group) => group.areas.length > 0);
}

/**
 * The area a path is in (`/pt/job/12` → `job`, `/en/quotation/…` → `work`), or undefined outside every area.
 *
 * @example
 * platformAreaOfPath("/en/your-referral"); // "yourReferral"
 */
export function platformAreaOfPath(path: string): PlatformAreaKey | undefined {
  const segment = path.split("/")[2] ?? "";
  return PLATFORM_AREAS.find((area) => area.segment === segment)?.key ?? OWNED_SEGMENTS[segment];
}

/**
 * Where `/<locale>` leads: the first area the account may read (the feed for staff, Your Work for a client), or
 * undefined when it may read none (the signed-out page's explanation).
 *
 * @example
 * firstPlatformArea({ locale: "en", allowed: ["work"] }); // "/en/work"
 */
export function firstPlatformArea(options: Omit<PlatformAreaOptions, "sections">): string | undefined {
  return platformAreas(options).filter((area) => area.key !== "scan")[0]?.href;
}
