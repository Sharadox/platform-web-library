import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface ClientPageProperties {
  screen: PlatformScreen;
  /** The party's id, from the route (`/<locale>/client/<id>`). */
  partyId: string;
  /** The company's time zone (`Europe/Lisbon`), for times and today's day. */
  timeZone: string;
  /** The company's currency (`EUR`). */
  currency: string;
  /** The page's time (the injected clock); now unless given. */
  now?: Date;
}
