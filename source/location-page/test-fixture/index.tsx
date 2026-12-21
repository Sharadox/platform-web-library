import { LocationPage } from "@sharadox/platform-web-library/location-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { ITEMS, LOCATION_STOCK, WAREHOUSE_WORDS } from "../../test-fixture/stock-fixture";

/** The workshop's shelf F-03 as a manager opens it from its label: velvet and lining, and Move Here. */
export default function LocationPageFixture() {
  return (
    <LocationPage
      screen={createFixtureScreen({
        results: { "storage-location-read": LOCATION_STOCK, "stock-item-list": { items: ITEMS, nextCursor: null } },
        words: WAREHOUSE_WORDS,
      })}
      labelCode={LOCATION_STOCK.labelCode}
    />
  );
}
