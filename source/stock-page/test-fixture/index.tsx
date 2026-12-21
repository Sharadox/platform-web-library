import { StockPage } from "@sharadox/platform-web-library/stock-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WAREHOUSE_WORDS } from "../../test-fixture/stock-fixture";
import { STOCK_RESULTS } from "./results";

export { STOCK_RESULTS };

/** A manager's Stock page: both warehouses, items below their minimum, orders on their way. */
export default function StockPageFixture() {
  return <StockPage screen={createFixtureScreen({ results: STOCK_RESULTS, words: WAREHOUSE_WORDS })} />;
}
