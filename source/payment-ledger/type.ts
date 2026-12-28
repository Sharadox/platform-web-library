import type { Payment } from "@sharadox/payment-web-library/payment/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** What the account may do in the ledger (`payment:create` Record Payment, `payment:delete` Refund). */
export interface PaymentLedgerAllowed {
  record: boolean;
  refund: boolean;
}

export interface PaymentLedgerProperties {
  locale: PlatformLocale;
  /** The company's currency. */
  currency: string;
  /**
   * The company's time zone (an IANA name, `Europe/Lisbon`): the payments' days are written on its clock, the same on
   * the server and in the browser (else hydration fails); `UTC` unless told.
   */
  timeZone?: string;
  perform: PlatformPerform;
  /** The payments received, the latest first, on their way. */
  payments: Promise<readonly Payment[]>;
  /** The open requests a payment may be recorded on (its payer is theirs). */
  requests: Promise<readonly ShownPaymentRequest[]>;
  /**
   * The requests the payments are placed on (`payment-request-read` of their allocations), so a payment placed on one
   * no longer open still says "number · payer"; never offered to Record Payment.
   */
  placed?: Promise<readonly ShownPaymentRequest[]>;
  /** The payers' names by Party id. */
  names: Promise<Readonly<Record<string, string>>>;
  allowed: Promise<PaymentLedgerAllowed>;
}
