import { PaymentRequestCard } from "@sharadox/platform-web-library/payment-request-card";
import { createFixtureScreen } from "@sharadox/platform-web-library/test-fixture/screen-fixture";
import {
  OVERDUE_REQUEST,
  PARTLY_PAID_REQUEST,
  PARTY_NAMES,
  SENT_REQUEST,
} from "@sharadox/platform-web-library/test-fixture/finance-data";

const { perform } = createFixtureScreen();

/** The card in each mode: staff with its actions, the client's with Pay, and one without prices (never €0.00). */
export default function PaymentRequestCardFixture() {
  return (
    <div style={{ display: "grid", gap: 16, gridTemplateColumns: "repeat(auto-fill, minmax(min(100%, 320px), 1fr))" }}>
      <PaymentRequestCard
        locale="en"
        mode="staff"
        request={{ ...OVERDUE_REQUEST, state: "draft" }}
        perform={perform}
        allowed={{ send: true, cancel: true }}
        title={`${OVERDUE_REQUEST.number} · ${PARTY_NAMES[OVERDUE_REQUEST.payerPartyId]}`}
      />
      <PaymentRequestCard
        locale="en"
        mode="client"
        request={PARTLY_PAID_REQUEST}
        perform={perform}
        methods={["mb-way", "card", "multibanco"]}
        title="Remaining 50% · Job 1024 · Sofa Reupholstered in Velvet"
      />
      <PaymentRequestCard
        locale="en"
        mode="staff"
        request={{ ...SENT_REQUEST, amount: null, paid: null, owed: null, kind: { type: "fixed" } }}
        perform={perform}
        allowed={{ send: true, cancel: true }}
      />
    </div>
  );
}
