import { Card } from "@sharadox/interface-web-library/card";
import { MoneySummary } from "@sharadox/platform-web-library/money-summary";

const euro = (amount: number) => ({ amount, currency: "EUR" });

/** A quotation's totals with long words that wrap, and the same summary as a manufacturer sees it (no prices). */
export default function MoneySummaryFixture() {
  return (
    <>
      <Card title="Quotation Totals">
        <MoneySummary
          locale="en"
          caption="Quotation Totals"
          lines={[
            {
              key: "sofa",
              label: "Three-seat Chesterfield sofa, reupholstered in emerald green velvet with new springs and foam",
              detail: "1 pcs × €1,450.00",
              amount: euro(145_000),
              discounts: [{ key: "loyal", label: "Loyal client discount", amount: euro(7_250) }],
            },
            {
              key: "cushion",
              label: "Scatter cushions in matching velvet",
              detail: "4 pcs × €45.00",
              amount: euro(18_000),
            },
          ]}
          discounts={[{ key: "referral", label: "Referral ANA2027 (5%)", amount: euro(7_788) }]}
          taxes={[{ key: "23", label: "VAT 23% on €1,198.06", amount: euro(27_556) }]}
          totals={[
            { key: "net", label: "Net", amount: euro(120_406) },
            { key: "total", label: "Total", amount: euro(147_962), strong: true },
          ]}
        />
      </Card>
      <Card title="As a Manufacturer Sees It">
        <MoneySummary
          locale="en"
          caption="Hidden Totals"
          lines={[{ key: "sofa", label: "Three-seat Chesterfield sofa", amount: null }]}
          totals={[{ key: "total", label: "Total", amount: null, strong: true }]}
        />
      </Card>
      <Card title="Empty">
        <MoneySummary locale="en" caption="No Lines" totals={[]} empty="No lines yet." />
      </Card>
    </>
  );
}
