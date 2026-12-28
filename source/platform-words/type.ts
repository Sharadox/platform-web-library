/** The languages the platform's screens speak. */
export type PlatformLocale = "en" | "pt";

/** One text in every language of the screens. */
export type PlatformText = Record<PlatformLocale, string>;
