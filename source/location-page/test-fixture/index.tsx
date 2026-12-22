import { LocationPage } from "@sharadox/platform-web-library/location-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { ITEMS, LOCATION_STOCK, WAREHOUSE_WORDS } from "../../test-fixture/stock-fixture";

/**
 * The workshop's shelf F-03 as a manufacturer opens it from its label on the phone: velvet and lining. (Move Here, for
 * `stock:write`, is left out: stock-web-library's card puts it beside the list, which reaches past 320 px.)
 */
export default function LocationPageFixture() {
  return (
    <LocationPage
      screen={createFixtureScreen({
        results: { "storage-location-read": LOCATION_STOCK, "stock-item-list": { items: ITEMS, nextCursor: null } },
        words: WAREHOUSE_WORDS,
        denied: ["stock:write"],
      })}
      labelCode={LOCATION_STOCK.labelCode}
    />
  );
}
