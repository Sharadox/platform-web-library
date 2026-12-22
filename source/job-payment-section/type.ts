import type { Payment, PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface JobPaymentSectionProperties {
  locale: PlatformLocale;
  perform: PlatformPerform;
  currency: string;
  /** The client's payment requests (`payment-request-list` by payer). */
  requests: Promise<PaymentRequest[]>;
  /** The client's payments (`payment-list` by payer). */
  payments: Promise<Payment[]>;
  /** Whether the account may send requests (`payment-request:write`). */
  maySend: Promise<boolean>;
  /** Whether it may cancel them (`payment-request:delete`). */
  mayCancel: Promise<boolean>;
  /** Whether it may refund payments (`payment:delete`). */
  mayRefund: Promise<boolean>;
}
