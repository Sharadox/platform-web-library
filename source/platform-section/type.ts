import type { ReactNode } from "react";

export interface PlatformSectionProperties {
  /** The element id its area's side menu glides to (`now`). */
  id: string;
  title: string;
  /** A line under the title. */
  description?: ReactNode;
  /** The title only for screen readers (a section whose content names itself). */
  hideTitle?: boolean;
  /**
   * What shows while the content's data is on its way: the real card without the data, accepting nothing (the
   * Applications rules); a skeleton by default.
   */
  fallback?: ReactNode;
  /** Said in place of the content when its data couldn't be read. */
  unavailable: string;
  /** Said while the default skeleton shows. */
  loading: string;
  children: ReactNode;
}
