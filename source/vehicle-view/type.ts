import type { Vehicle } from "@sharadox/schedule-web-library/schedule/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface VehicleViewProperties {
  locale: PlatformLocale;
  /** The fleet, retired vehicles included (`vehicle-list` with `includeRetired`). */
  vehicles: Promise<readonly Vehicle[]>;
  perform: PlatformPerform;
}
