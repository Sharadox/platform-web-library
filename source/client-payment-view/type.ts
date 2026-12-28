import type { NumberingStyle } from "@sharadox/platform-web-library/document-number-write/type";
import type { Payment, PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ClientPaymentViewProperties {
  locale: PlatformLocale;
  /** The company's currency (`EUR`). */
  currency: string;
  /** Today in the company's time zone (`yyyy-mm-dd`). */
  today: string;
  /**
   * The company's time zone (an IANA name, `Europe/Lisbon`): the payments' days are written on its clock, the same on
   * the server and in the browser (else hydration fails); `UTC` unless told.
   */
  timeZone?: string;
  /** Whether the account may read payment requests and payments, each on its way. */
  requestsAllowed: Promise<boolean>;
  paymentsAllowed: Promise<boolean>;
  /** The party's payment requests (`payment-request-list` of the payer) and payments (`payment-list`), on their way. */
  requests: Promise<readonly PaymentRequest[]>;
  payments: Promise<readonly Payment[]>;
  /** How document numbers are written (`PlatformScreen`'s `numberingStyle`): their full names unless told. */
  numberingStyle?: NumberingStyle;
}
