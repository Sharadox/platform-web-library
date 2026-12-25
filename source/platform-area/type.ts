import type { Way } from "@sharadox/account-web-library/way/type";
import type { SideMenuItem } from "@sharadox/interface-web-library/side-menu/type";
import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** The platform's areas, in the order of its menu. */
export type PlatformAreaKey =
  | "home"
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

/** The side menu's groups of areas: the day's work, the people the company works for, the company, a client's own. */
export type PlatformAreaGroupKey = "work" | "client" | "company" | "own";

/** An icon of the interface's set (icon-web-library's names). */
export type PlatformAreaIcon = SideMenuItem["icon"];

/** One group of the side menu, as declared: its key and its heading in both languages. */
export interface PlatformAreaGroupDefinition {
  key: PlatformAreaGroupKey;
  label: PlatformText;
}

/** A group of the side menu in the reader's language, with its areas in the menu's order. */
export interface PlatformAreaGroup {
  key: PlatformAreaGroupKey;
  label: string;
  areas: PlatformArea[];
}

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
  /** Any one of these lets an account read it (none for Home: whoever may read another area). */
  read: readonly PlatformAreaRead[];
  /** Its group in the side menu (Home joins the first group with another area). */
  group: PlatformAreaGroupKey;
  /** Its icon, alone while the side menu is folded. */
  icon: PlatformAreaIcon;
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
  icon: PlatformAreaIcon;
  group: PlatformAreaGroupKey;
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
