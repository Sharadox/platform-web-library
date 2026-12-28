import type { Payment, PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PaymentSectionPayer } from "@sharadox/payment-web-library/payment-section/type";
import type { PlatformClosure } from "@sharadox/platform-web-library/platform-configuration/type";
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
  /** Whether it may record payments by hand (`payment:create`); no by default. */
  mayRecord?: Promise<boolean>;
  /** Whether it may request a payment for the job by hand (`payment-request:create`, with `jobId`); no by default. */
  mayCreate?: Promise<boolean>;
  /** The job's id: Request Payment's (`job-payment-request-create`). */
  jobId?: string;
  /** The company's time zone (`configuration.company.timeZone`): which day today is; UTC unless told. */
  timeZone?: string;
  /** The company's closures (`configuration.scheduling.closures`): a new request is due on the first open day. */
  closures?: readonly PlatformClosure[];
  /** Who may pay the job, for Record Payment (the client first, then its requests' other payers), named. */
  payers?: Promise<readonly PaymentSectionPayer[]>;
}
