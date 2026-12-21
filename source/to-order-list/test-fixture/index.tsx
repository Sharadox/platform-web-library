import { ToOrderList } from "@sharadox/platform-web-library/to-order-list";
import { toOrderLines } from "@sharadox/platform-web-library/to-order-line";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { ITEMS, SUPPLIER_NAMES } from "../../test-fixture/stock-fixture";

const names = Object.fromEntries(SUPPLIER_NAMES.map(({ id, name }) => [id, name]));
const lines = toOrderLines(ITEMS);

/** Fabric and foam below their minimum, a job's lining not ordered yet, and rail brackets without a supplier. */
export default function ToOrderListFixture() {
  return (
    <ToOrderList
      locale="en"
      lines={[
        ...lines,
        {
          ...lines[0]!,
          stockItemId: "lining",
          name: "Blackout Lining, White",
          sku: "TEC-FOR-BLK",
          quantity: 18,
          reason: { kind: "job", jobNumber: "2027-0012" },
        },
      ]}
      supplierName={(id) => names[id] ?? id}
      perform={createFixtureScreen().perform}
    />
  );
}
