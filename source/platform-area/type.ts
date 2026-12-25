import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The platform's areas, in the order of its menu. */
export type PlatformAreaKey =
  | "feed"
  | "scan"
  | "job"
  | "client"
  | "lead"
  | "schedule"
  | "stock"
  | "finance"
  | "report"
  | "referral"
  | "configuration"
  | "work"
  | "yourReferral";

/** One way of a platform Action that lets an account read an area. */
export interface PlatformAreaRead {
  action: string;
  way: Way;
}

/** An area as the platform declares it: its path segment, who may read it, and whether it is a client's own. */
export interface PlatformAreaDefinition {
  key: PlatformAreaKey;
  /** Its path after the locale (`job` → `/<locale>/job`). */
  segment: string;
  /** Any one of these lets an account read it. */
  read: readonly PlatformAreaRead[];
  /** Only for an account linked to a Party (a client's or referrer's own). */
  linkedParty?: true;
}

/** One section of an area's page, the place its side menu glides to. */
export interface PlatformAreaSection {
  /** The section's element id. */
  key: string;
  label: string;
  /** `#<key>`, or a page of its own's address. */
  href: string;
}

/** An area in the reader's language, as a link, with the sections of its page. */
export interface PlatformArea {
  key: PlatformAreaKey;
  label: string;
  /** What the area is, under its title, in plain words. */
  description: string;
  href: string;
  sections: PlatformAreaSection[];
}

export interface PlatformAreaOptions {
  locale: PlatformLocale;
  /** The areas the account may read (`readPlatformAreaKeys`), in any order. */
  allowed: readonly PlatformAreaKey[];
  /**
   * Each area's sections, as its page lists them (`{ feed: [{ key: "now", label: "Now" }] }`); an area's page
   * declares them with its words.
   */
  sections?: Partial<Record<PlatformAreaKey, readonly { key: string; label: string }[]>>;
}
