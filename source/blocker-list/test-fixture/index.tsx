import { Card } from "@sharadox/interface-web-library/card";
import { BlockerList } from "@sharadox/platform-web-library/blocker-list";
import type { BlockerLine } from "@sharadox/platform-web-library/blocker-list/type";

const BLOCKERS: BlockerLine[] = [
  { kind: "material", subject: "Natural Belgian Linen, Heavyweight Upholstery Grade", expectedOn: "2027-01-12" },
  { kind: "dependency", subject: "Sewing the Cushion Covers" },
  { kind: "approval" },
  { kind: "payment" },
  { kind: "appointment" },
  { kind: "material", subject: "High-Resilience Foam", source: "stock" },
];

/** Every kind of blocker, as staff read it and as the client does. */
export default function BlockerListFixture() {
  return (
    <>
      <Card title="For Staff">
        <BlockerList locale="en" audience="staff" blockers={BLOCKERS} />
      </Card>
      <Card title="For the Client">
        <BlockerList locale="en" audience="client" blockers={BLOCKERS} />
      </Card>
    </>
  );
}
