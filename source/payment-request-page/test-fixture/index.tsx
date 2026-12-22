import { PaymentRequestPage } from "@sharadox/platform-web-library/payment-request-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WORK_REQUESTS } from "../../test-fixture/work-fixture";

/** The remaining half of the living room job, to pay before delivery. */
export default function PaymentRequestPageFixture() {
  return (
    <PaymentRequestPage
      screen={createFixtureScreen({ results: { "payment-request-read": WORK_REQUESTS[1] } })}
      paymentRequestId={WORK_REQUESTS[1]!.id}
      methods={["card", "mb-way", "multibanco"]}
    />
  );
}
