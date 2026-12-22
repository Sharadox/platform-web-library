import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface ConfigurationPageProperties {
  screen: PlatformScreen;
  /** The company's currency (`EUR`). */
  currency: string;
  /** The company's time zone (`Europe/Lisbon`): a new hourly cost counts from today there. */
  timeZone: string;
  /** The page's time (the injected clock); now unless given. */
  now?: Date;
}
