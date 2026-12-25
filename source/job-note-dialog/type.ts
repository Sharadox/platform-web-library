import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobNoteDialogProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The job the note is on. */
  jobId: string;
  open: boolean;
  /** Cancel, Escape, the close button, or the note saved. */
  onClose: () => void;
}
