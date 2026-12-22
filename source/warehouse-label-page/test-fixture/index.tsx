import { WarehouseLabelPage } from "@sharadox/platform-web-library/warehouse-label-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WAREHOUSE_WORDS } from "../../test-fixture/stock-fixture";
import { LABEL_RESULTS } from "./results";

/** The workshop's label sheet. */
export default function WarehouseLabelPageFixture() {
  return (
    <WarehouseLabelPage
      screen={createFixtureScreen({ results: LABEL_RESULTS, words: WAREHOUSE_WORDS })}
      warehouseId="0193b6f2-0000-7000-8000-000000000001"
    />
  );
}
