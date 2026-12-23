import type { LeadContact } from "@sharadox/platform-web-library/lead-contact-read/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface LeadClientDialogProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** Who the lead is from (`readLeadContact`): the dialog is open while given, null when closed. */
  contact: LeadContact | null;
  /** The client chosen or made (its Party's id), or null when canceled. */
  onDone: (partyId: string | null) => void;
}
