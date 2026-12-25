import type { ReactNode } from "react";

export interface PlatformSectionProperties {
  /** The element id its area's side menu glides to (`now`). */
  id: string;
  title: string;
  /**
   * What the section is and what it is for, under its title, in plain words for someone who has never used an
   * application (the owner's rule): required; `null` only when the title is hidden or the content titles itself.
   */
  description: ReactNode;
  /** The section's Add or primary action, in the heading's row at its end (full width under the line on a phone). */
  action?: ReactNode;
  /** The title only for screen readers (a section whose content names itself). */
  hideTitle?: boolean;
  /**
   * The content is its own titled section (lead-web-library's `LeadSection`): no heading and no region around it,
   * only the element its id names, so its title is said once.
   */
  untitled?: boolean;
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
