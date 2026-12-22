import type { FileUploadOptions } from "@sharadox/file-web-library/file-upload/type";
import type { PlatformFile } from "@sharadox/platform-web-library/file-list/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What a client may add files to on their job's page. */
export type WorkFileThing = "job" | "item" | "approval";

/** One thing's files: the job's own, a piece's or an approval's. */
export interface WorkFileGroup {
  thing: WorkFileThing;
  thingId: string;
  /** Its name as the client knows it ("This Job", the piece's description, the approval's title). */
  title: string;
  files: readonly PlatformFile[];
}

export interface WorkFileSectionProperties {
  locale: PlatformLocale;
  /** The site's action: `file-upload-create`, `file-upload-complete` and `file-read` with the session's Access. */
  perform: PlatformPerform;
  /** The groups, the job's first (`readWorkFiles`). */
  groups: Promise<readonly WorkFileGroup[]>;
  /** How the bytes travel (file-web-library's `sendFile` by default; tests give their own). */
  send?: FileUploadOptions["send"];
}
