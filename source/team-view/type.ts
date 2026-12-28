import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { Team } from "@sharadox/schedule-web-library/schedule/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { ScheduleResources } from "@sharadox/platform-web-library/schedule-resource/type";

export interface TeamViewProperties {
  locale: PlatformLocale;
  /** The configuration's words (`platform.team.<identifier>`). */
  words: IdentifierWords;
  teams: Promise<readonly Team[]>;
  /** The staff who may be members. */
  resources: Promise<ScheduleResources>;
  perform: PlatformPerform;
}
