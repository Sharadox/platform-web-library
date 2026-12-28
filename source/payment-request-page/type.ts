import type { OnlinePaymentMethod } from "@sharadox/payment-web-library/payment/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";

export interface PaymentRequestPageProperties {
  screen: PlatformScreen;
  /** The request's id, from the route (`/<locale>/payment-request/<id>`). */
  paymentRequestId: string;
  /** The site's sign-in page, coming back here. */
  signInHref?: string;
  /** The methods Pay offers, the first the main one; card unless told. */
  methods?: readonly OnlinePaymentMethod[];
}
