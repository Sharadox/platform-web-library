import type { Party } from "@sharadox/party-web-library/party/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientNoteViewProperties {
  locale: PlatformLocale;
  /** The party (`party-read`, its notes newest first), on its way. */
  party: Promise<Party>;
  /** The party's id, for the changes. */
  partyId: string;
  /** The company's time zone (`Europe/Lisbon`), for the notes' times. */
  timeZone: string;
  /** The site's server action (`party-note-add`, `party-note-delete`). */
  perform: PlatformPerform;
}
