import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface LeadPageProperties {
  screen: PlatformScreen;
  /** The company's time zone (`Europe/Lisbon`): follow-ups are typed and shown in it. */
  timeZone: string;
  /** The page's time (the injected clock); now unless given. */
  now?: Date;
}
