import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { PaymentScheduleMoment } from "@sharadox/payment-web-library/payment-schedule-plan/type";

/** A job's payment request, with the moment of the schedule step that made it (null for one Finance added). */
export interface JobPaymentRequest {
  request: PaymentRequest;
  moment: PaymentScheduleMoment | null;
}
