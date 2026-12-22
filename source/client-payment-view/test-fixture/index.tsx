import { ClientPaymentView } from "@sharadox/platform-web-library/client-payment-view";
import { testPayment, testPaymentRequest } from "@sharadox/platform-web-library/test-fixture/payment-fixture";

/** The requests, and payments the account may not read. */
export default function ClientPaymentViewFixture() {
  return (
    <ClientPaymentView
      locale="en"
      currency="EUR"
      today="2027-01-05"
      requestsAllowed={Promise.resolve(true)}
      requests={Promise.resolve([testPaymentRequest({ state: "overdue", dueDate: "2027-01-02" })])}
      paymentsAllowed={Promise.resolve(false)}
      payments={Promise.resolve([testPayment()])}
    />
  );
}
