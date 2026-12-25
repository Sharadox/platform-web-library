import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type {
  PlatformArea,
  PlatformAreaDefinition,
  PlatformAreaKey,
  PlatformAreaOptions,
} from "@sharadox/platform-web-library/platform-area/type";

/**
 * The platform's areas in the order of its menu (the plan's Pages): staff's, then a linked client's. Each is shown
 * only to an account that may read it, so the menu follows whatever the Roles allow; the server still refuses every
 * operation itself.
 */
export const PLATFORM_AREAS: readonly PlatformAreaDefinition[] = [
  { key: "feed", segment: "feed", read: [{ action: "assigned-task", way: "read" }] },
  {
    key: "scan",
    segment: "scan",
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
    read: [
      { action: "job", way: "read" },
      { action: "open-job", way: "read" },
    ],
  },
  {
    key: "client",
    segment: "client",
    read: [
      { action: "client", way: "read" },
      { action: "supplier", way: "read" },
      { action: "referral", way: "read" },
    ],
  },
  { key: "lead", segment: "lead", read: [{ action: "lead", way: "read" }] },
  { key: "schedule", segment: "schedule", read: [{ action: "appointment", way: "read" }] },
  {
    key: "stock",
    segment: "stock",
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
    read: [
      { action: "payment-request", way: "read" },
      { action: "payment", way: "read" },
      { action: "invoice", way: "read" },
    ],
  },
  { key: "report", segment: "report", read: [{ action: "report", way: "read" }] },
  { key: "referral", segment: "referral", read: [{ action: "referral", way: "read" }] },
  { key: "configuration", segment: "configuration", read: [{ action: "configuration", way: "read" }] },
  { key: "work", segment: "work", read: [{ action: "own-work", way: "read" }], linkedParty: true },
  {
    key: "yourReferral",
    segment: "your-referral",
    read: [{ action: "own-referral", way: "read" }],
    linkedParty: true,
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
  }));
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
