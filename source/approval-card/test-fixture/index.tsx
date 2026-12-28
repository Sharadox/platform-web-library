import { Button } from "@sharadox/interface-web-library/button";
import { ApprovalCard } from "@sharadox/platform-web-library/approval-card";

const euro = (amount: number) => ({ amount, currency: "EUR" });
const BASE = { jobId: "j1", changeOrderId: null, createdAt: new Date("2027-01-04T10:00:00Z") };

/** A sent material approval with its buttons, a rejected change order with its totals and comment, and a draft. */
export default function ApprovalCardFixture() {
  return (
    <>
      <ApprovalCard
        locale="en"
        approval={{
          ...BASE,
          id: "a1",
          title: "Emerald green velvet for the seat, the back and the arms of the Chesterfield sofa",
          kind: "material",
          state: "sent",
          description: "Sample 14 from the Lisbon supplier, the same as the armchairs we made for the living room.",
        }}
        href="/en/approval/a1"
        actions={
          <Button look="secondary" icon="close">
            Withdraw
          </Button>
        }
      />
      <ApprovalCard
        locale="en"
        approval={{
          ...BASE,
          id: "a2",
          title: "Change Order 2: two more dining chairs",
          kind: "change-order",
          state: "rejected",
          changeOrderId: "c2",
          rejected: { comment: "We'd rather keep six chairs and use the money for the curtains instead." },
        }}
        changeOrder={{ totalBefore: euro(248_000), totalAfter: euro(296_000), difference: euro(48_000) }}
      />
      <ApprovalCard
        locale="en"
        approval={{ ...BASE, id: "a3", title: "Headboard design", kind: "design", state: "draft" }}
        actions={
          <Button look="primary" icon="email">
            Send to Client
          </Button>
        }
      />
    </>
  );
}
