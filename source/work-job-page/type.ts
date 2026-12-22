import type { OnlinePaymentMethod } from "@sharadox/payment-web-library/payment/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface WorkJobPageProperties {
  screen: PlatformScreen;
  /** The job's id, from the route (`/<locale>/work/<job id>`). */
  jobId: string;
  /** The site's sign-in page, coming back here; no Sign In button without it. */
  signInHref?: string;
  /** The methods Pay offers; card unless told. */
  methods?: readonly OnlinePaymentMethod[];
  /** The company's time zone (`configuration.company.timeZone`), for the visits' times; UTC unless told. */
  timeZone?: string;
}
