import type { Party } from "@sharadox/party-web-library/party/type";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PaymentScheduleMoment } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

/** What a payment request's PDF is written from. */
export interface PaymentRequestDocumentInput {
  request: PaymentRequest;
  payer: Party;
  /** The job it is for, when it is a job's. */
  job: { number: string; title: string } | null;
  /** When its schedule step asks it, when a schedule made it. */
  moment: PaymentScheduleMoment | null;
  configuration: PlatformConfiguration;
  /** One of the company's locales: the payer's. */
  locale: string;
  /** The platform's address on the branch: the request's page is `<siteAddress>/<locale>/payment-request/<id>`. */
  siteAddress: string;
}
