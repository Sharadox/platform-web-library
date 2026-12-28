import { RefundList } from "@sharadox/platform-web-library/refund-list";
import { PARTY_NAMES, PAYMENTS } from "@sharadox/platform-web-library/test-fixture/finance-data";

const payment = PAYMENTS[1]!;
const failed = {
  ...payment.refunds[0]!,
  id: "failed",
  state: "failed" as const,
  reason: "Asked twice by mistake.",
  createdAt: new Date("2026-12-13T10:00:00Z"),
};

/** Refunds (succeeded, failed) and disputes (open, won) of a hotel's payment, the latest first. */
export default function RefundListFixture() {
  return (
    <RefundList
      locale="en"
      payments={Promise.resolve([
        {
          ...payment,
          refunds: [...payment.refunds, failed],
          disputes: [...payment.disputes, { ...payment.disputes[0]!, id: "won", state: "won" as const }],
        },
      ])}
      names={Promise.resolve(PARTY_NAMES)}
    />
  );
}
