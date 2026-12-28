import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** One image the viewer shows: its key, its name (its alternative text) and its short-lived read address. */
export interface ViewerImage {
  key: string;
  name: string;
  address: string;
  /** Hidden from the client: marked so the staff know. */
  staffOnly?: boolean;
}

export interface ImageViewerProperties {
  locale: PlatformLocale;
  images: readonly ViewerImage[];
  /** The image shown, or null while closed; kept by the parent. */
  index: number | null;
  /** Another image (the buttons, the arrow keys), or null when closed. */
  onIndexChange: (index: number | null) => void;
}
