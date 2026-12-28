import { ArrivalView } from "@sharadox/platform-web-library/arrival-view";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { ITEMS, LOCATIONS, ORDERS, SUPPLIER_NAMES, WAREHOUSE_WORDS } from "../../test-fixture/stock-fixture";

/** What a manufacturer opens on the phone when goods come in: the orders on their way. */
export default function ArrivalViewFixture() {
  return (
    <ArrivalView
      locale="en"
      words={WAREHOUSE_WORDS}
      orders={Promise.resolve(ORDERS)}
      suppliers={Promise.resolve(SUPPLIER_NAMES)}
      stockItems={Promise.resolve(ITEMS)}
      locations={Promise.resolve(LOCATIONS)}
      perform={createFixtureScreen().perform}
    />
  );
}
