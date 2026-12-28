import type { ReactNode } from "react";
import type { WorkAccess } from "@sharadox/platform-web-library/work-access-read/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WorkSignInGateProperties {
  locale: PlatformLocale;
  /** Whether the page's thing may show (`readWorkAccess` of its read), on its way. */
  access: Promise<WorkAccess>;
  /** The site's sign-in page, coming back here (`?return=`); no Sign In button without it. */
  signInHref?: string | undefined;
  /** Shows nothing at all when the thing can't show (another section of the page says why). */
  quiet?: boolean;
  /** What shows once the thing is the caller's. */
  children: ReactNode;
}
