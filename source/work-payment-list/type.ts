import type { OnlinePaymentMethod } from "@sharadox/payment-web-library/payment/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface WorkPaymentListProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The client's payment requests (`payment-request-list`), on their way; drafts and canceled ones are left out. */
  requests: Promise<readonly ShownPaymentRequest[]>;
  /** The methods Pay offers, the first the main one; card unless told. */
  methods?: readonly OnlinePaymentMethod[] | undefined;
}
