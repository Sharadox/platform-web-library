import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface HomePageProperties {
  screen: PlatformScreen;
  /** The company's time zone (`Europe/Lisbon`): the greeting, today's date and today's visits follow its clock. */
  timeZone: string;
  /** Now (tests and fixtures fix it); the request's time unless told. */
  now?: Date;
}

/** The part of the day a greeting names. */
export type HomeGreeting = "morning" | "afternoon" | "evening";
