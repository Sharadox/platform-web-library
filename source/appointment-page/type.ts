import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface AppointmentPageProperties {
  screen: PlatformScreen;
  /** The appointment's id, from the route (`/<locale>/appointment/<id>`). */
  appointmentId: string;
  /** The company's time zone: times show on its wall clock. */
  timeZone: string;
  /** The configuration's slot length and how many slots are offered at once (`scheduling`). */
  durationMinutes: number;
  slotsOffered: number;
  /** The site's sign-in page, coming back here. */
  signInHref?: string;
}
