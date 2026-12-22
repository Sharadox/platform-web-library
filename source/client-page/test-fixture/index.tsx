import { ClientPage } from "@sharadox/platform-web-library/client-page";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import { testClientJobs } from "@sharadox/platform-web-library/test-fixture/client-job-fixture";
import { testParty } from "@sharadox/platform-web-library/test-fixture/party-fixture";
import { testPayment, testPaymentRequest } from "@sharadox/platform-web-library/test-fixture/payment-fixture";

/** One client's page for a manager: details, no Account yet, two jobs, a paid deposit and the rest owed, a note. */
export default function ClientPageFixture() {
  const screen = createFixtureScreen({
    results: {
      "party-read": testParty({ name: "Maria Fernandes Albuquerque de Sousa Coutinho" }),
      "job-list": { items: testClientJobs(), nextCursor: null },
      "payment-request-list": {
        items: [
          testPaymentRequest({
            state: "paid",
            paid: { amount: 84_500, currency: "EUR" },
            owed: { amount: 0, currency: "EUR" },
          }),
          testPaymentRequest({
            id: "0193f0a0-0000-7000-8000-0000000000e2",
            number: "2027-0002",
            dueDate: "2027-02-10",
          }),
        ],
        nextCursor: null,
      },
      "payment-list": { items: [testPayment()], nextCursor: null },
    },
  });
  return (
    <ClientPage
      screen={screen}
      partyId={testParty().id}
      timeZone="Europe/Lisbon"
      currency="EUR"
      now={new Date("2027-01-05T10:00:00Z")}
    />
  );
}
