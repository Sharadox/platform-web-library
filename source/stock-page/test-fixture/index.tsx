import { StockPage } from "@sharadox/platform-web-library/stock-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import { WAREHOUSE_WORDS } from "../../test-fixture/stock-fixture";
import { STOCK_RESULTS } from "./results";

/**
 * The Stock page as a manufacturer opens it on the phone when goods come in (`stock-arrival` alone): Arrivals only. (A manager's page adds
 * Items, Supplier Orders and Warehouses, whose stock-web-library cards put their actions beside their content through
 * interface's `Card` and reach past 320 px: back here once the card wraps its action.)
 */
export default function StockPageFixture() {
  return (
    <StockPage
      screen={createFixtureScreen({
        results: STOCK_RESULTS,
        words: WAREHOUSE_WORDS,
        denied: [
          "stock:read",
          "stock:write",
          "stock:delete",
          "supplier-order:create",
          "supplier-order:read",
          "supplier-order:write",
        ],
      })}
    />
  );
}
