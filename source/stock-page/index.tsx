import type { StockItemName } from "@sharadox/stock-web-library/arrival-form/type";
import type { StockItem, StorageLocation, SupplierOrder, Warehouse } from "@sharadox/stock-web-library/stock/type";
import { ArrivalView } from "@sharadox/platform-web-library/arrival-view";
import { handled } from "@sharadox/platform-web-library/handled-promise";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { readScreenWays } from "@sharadox/platform-web-library/screen-way-read";
import { STOCK_ACCESS } from "@sharadox/platform-web-library/stock-access";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import { StockItemView } from "@sharadox/platform-web-library/stock-item-view";
import { SupplierOrderView } from "@sharadox/platform-web-library/supplier-order-view";
import type { SupplierName } from "@sharadox/platform-web-library/supplier-order-view/type";
import { WarehouseView } from "@sharadox/platform-web-library/warehouse-view";
import type { StockPageProperties } from "@sharadox/platform-web-library/stock-page/type";
import { readReached } from "@sharadox/platform-web-library/reached-read";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** A page of a list, as every list operation answers. */
interface Page<Item> {
  items: Item[];
}

/** The most a list operation gives at once. */
const LIMIT = 100;

/**
 * The Stock area's page (`/<locale>/stock`), its sections in `STOCK_SECTIONS`' order, each shown to the accounts its
 * ways allow (`STOCK_ACCESS`) and reading only then, each in its own `Suspense`:
 *
 * - **Items** (`stock-item-list`, `storage-location-list`): stock on hand at each location, reserved and free; Add,
 *   Edit (with the item's supplier, reference and unit cost, the suppliers from `party-list`), and Delete for
 *   `stock:delete`.
 * - **Supplier Orders**, for those who order: To Order (`stock-item-list` below their minimum, grouped by supplier
 *   from `party-list`, Create Draft Order through `supplier-order-create`), then the orders (`supplier-order-list`)
 *   with New Supplier Order (`supplier-order-create`, a draft or placed), Edit on drafts (`supplier-order-update`),
 *   Place Order, Record Arrival and Cancel Order. Every change reads the page again, so To Order and the orders follow.
 * - **Arrivals**, for those who receive goods (the manufacturer too): the orders on their way, and the arrival form
 *   with the shelf scanned or chosen (`supplier-order-arrival-record`). The names it shows are read when the account
 *   may, else left out.
 * - **Warehouses and Locations** (`warehouse-list`): each warehouse's shelves, Add, Print Labels, and Delete for
 *   `stock:delete`.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/stock/page.tsx
 * export default async function Page({ params }) {
 *   return <StockPage screen={await readPlatformScreen((await params).locale)} />;
 * }
 */
export function StockPage({ screen, currency }: StockPageProperties) {
  const { locale, words, perform } = screen;
  const ways = readScreenWays(screen, STOCK_ACCESS);
  /** A list read only when the account may see what it is for, else nothing. */
  const list = <Item,>(allowed: keyof typeof STOCK_ACCESS, name: string, input: object = {}) =>
    handled(
      ways.then((way) =>
        way[allowed] ? screen.read<Page<Item>>(name, { ...input, limit: LIMIT }).then((page) => page.items) : [],
      ),
    );
  /** A list some section shows names from: what the account may read of it (never asked otherwise), else nothing. */
  const names = <Item,>(name: string, input: object = {}) =>
    readReached<Page<Item>>(screen, name, input, { items: [] })
      .then((page) => page.items)
      .catch((): Item[] => []);
  const items = list<StockItem>("item", "stock-item-list");
  const locations = names<StorageLocation>("storage-location-list");
  const catalogue = names<StockItemName>("stock-item-list", { limit: LIMIT });
  const suppliers = names<SupplierName>("party-list", { role: "supplier", limit: LIMIT });
  const section = (key: keyof typeof STOCK_AREA_WORDS.description) => ({
    id: key,
    title: say(STOCK_AREA_WORDS.section[key], locale),
    description: say(STOCK_AREA_WORDS.description[key], locale),
    loading: say(PLATFORM_WORDS.common.loading, locale),
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  });
  const loading = say(PLATFORM_WORDS.common.loading, locale);
  return (
    <>
      <PageFollower />
      <MayShow allowed={ways.then((way) => way.item)} loading={loading}>
        <PlatformSection {...section("item")}>
          <StockItemView
            locale={locale}
            words={words}
            items={items}
            locations={locations}
            mayDelete={ways.then((way) => way.delete)}
            suppliers={suppliers}
            {...(currency && { currency })}
            perform={perform}
          />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={ways.then((way) => way.order)} loading={loading}>
        <PlatformSection {...section("supplier-order")}>
          <SupplierOrderView
            locale={locale}
            words={words}
            orders={list<SupplierOrder>("order", "supplier-order-list")}
            belowMinimum={list<StockItem>("order", "stock-item-list", { belowMinimum: true })}
            suppliers={suppliers}
            stockItems={catalogue}
            locations={locations}
            {...(currency && { currency })}
            perform={perform}
          />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={ways.then((way) => way.arrival)} loading={loading}>
        <PlatformSection {...section("arrival")}>
          <ArrivalView
            locale={locale}
            words={words}
            orders={list<SupplierOrder>("arrival", "supplier-order-list", { states: ["placed", "partly-arrived"] })}
            suppliers={suppliers}
            stockItems={catalogue}
            locations={locations}
            perform={perform}
          />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={ways.then((way) => way.item)} loading={loading}>
        <PlatformSection {...section("warehouse")}>
          <WarehouseView
            locale={locale}
            words={words}
            warehouses={list<Warehouse>("item", "warehouse-list")}
            mayDelete={ways.then((way) => way.delete)}
            perform={perform}
          />
        </PlatformSection>
      </MayShow>
    </>
  );
}
