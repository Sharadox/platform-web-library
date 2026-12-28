import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import type {
  PaymentRequestCardAllowed,
  ShownPaymentRequest,
} from "@sharadox/platform-web-library/payment-request-card/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface OwedRequestListProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  /** The requests owed (sent, overdue, partly paid), overdue first, on their way. */
  requests: Promise<readonly ShownPaymentRequest[]>;
  /** The payers' names by Party id (`readPartyNames`). */
  names: Promise<Readonly<Record<string, string>>>;
  /** What the account may do on each card. */
  allowed: Promise<PaymentRequestCardAllowed>;
  /** How document numbers are written (`PlatformScreen`'s `numberingStyle`): their full names unless told. */
  numberingStyle?: NumberingStyle;
}
