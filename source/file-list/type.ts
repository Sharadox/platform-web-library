import type { ReactNode } from "react";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** One file as a list shows it. */
export interface PlatformFile {
  id: string;
  /** Its name as uploaded. */
  name: string;
  /** Its type from its content (`image/jpeg`, `application/pdf`). */
  contentType: string;
  byteSize?: number;
  /** A short-lived read address (file-web-library's `createReadAddress`). */
  address: string;
  /** A smaller copy for the thumbnail, when there is one; an image's own address otherwise. */
  previewAddress?: string;
  /** Hidden from the client (`file_staff_only`): marked for the staff. */
  staffOnly?: boolean;
}

export interface FileListProperties {
  locale: PlatformLocale;
  /** What the list holds, read aloud ("Files and Photos"). */
  caption: string;
  files: readonly PlatformFile[];
  /** Each file's buttons (Remove, Staff Only), beside Open. */
  actions?: (file: PlatformFile) => ReactNode;
  /** What shows when there is no file; an empty state unless told. */
  empty?: ReactNode;
  /**
   * Reads a file's address again (`file-read`), when Open is pressed or an image viewed: the listed addresses last a
   * minute. Null keeps the listed one. Left out, the listed addresses are used.
   */
  readAddress?: (file: PlatformFile) => Promise<string | null>;
}
