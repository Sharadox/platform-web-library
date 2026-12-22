import { StockPage } from "@sharadox/platform-web-library/stock-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WAREHOUSE_WORDS } from "../../test-fixture/stock-fixture";
import { STOCK_RESULTS } from "./results";

/** The Stock page as a manager opens it: Arrivals, Items, Supplier Orders and Warehouses, every action allowed. */
export default function StockPageFixture() {
  return (
    <StockPage
      screen={createFixtureScreen({
        results: STOCK_RESULTS,
        words: WAREHOUSE_WORDS,
      })}
    />
  );
}
