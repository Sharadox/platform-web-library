"use client";
import { useRouter } from "next/navigation";
import { Suspense, use, useMemo } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { SupplierOrderSection } from "@sharadox/stock-web-library/supplier-order-section";
import { stockHandlers } from "@sharadox/platform-web-library/stock-handler";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import { toOrderLines } from "@sharadox/platform-web-library/to-order-line";
import { ToOrderList } from "@sharadox/platform-web-library/to-order-list";
import type { SupplierOrderViewProperties } from "@sharadox/platform-web-library/supplier-order-view/type";
import styles from "./index.module.scss";

/** A supplier's name from those read, else its id. */
const nameOf = (names: ReadonlyMap<string, string>) => (id: string) => names.get(id) ?? id;

type Handlers = ReturnType<typeof stockHandlers>;

/** To Order and the orders, once the names they show are in. */
function LoadedView({
  locale,
  words,
  orders,
  belowMinimum,
  suppliers,
  stockItems,
  locations,
  currency,
  perform,
  handlers,
}: SupplierOrderViewProperties & { handlers: Handlers }) {
  const supplierList = use(suppliers);
  const supplierName = nameOf(new Map(supplierList.map(({ id, name }) => [id, name])));
  return (
    <>
      <div className={styles.group}>
        <h3 className={styles.title}>{say(STOCK_AREA_WORDS.toOrder.title, locale)}</h3>
        <ToOrderList
          locale={locale}
          lines={toOrderLines(use(belowMinimum))}
          supplierName={supplierName}
          perform={perform}
        />
      </div>
      <SupplierOrderSection
        hideTitle
        locale={locale}
        orders={orders}
        supplierName={supplierName}
        stockItems={use(stockItems)}
        locations={use(locations)}
        warehouseName={configurationWord(words, "warehouse")}
        suppliers={supplierList}
        {...(currency && { currency })}
        onCreate={handlers.createOrder}
        onUpdate={handlers.updateOrder}
        onPlace={handlers.placeOrder}
        onCancel={handlers.cancelOrder}
        onRecordArrival={handlers.recordArrival}
      />
    </>
  );
}

/**
 * The Stock page's Supplier Orders: To Order first (what is below its minimum, by supplier, each with Create Draft
 * Order), then stock-web-library's orders in tabs by state (Drafts, Arriving, Arrived, Canceled) with New Supplier
 * Order (a supplier, lines of stock items with quantities and unit costs, Save as Draft or Place Order:
 * `supplier-order-create`), Edit on drafts (`supplier-order-update`), Place Order, Record Arrival and Cancel Order,
 * each through its operation, the page's data read again once done. For the accounts that order (`supplier-order:create`);
 * while its data is on its way, the cards show empty and accept nothing.
 *
 * @example
 * <SupplierOrderView locale="en" words={screen.words} orders={orders} belowMinimum={low} suppliers={suppliers} stockItems={names} locations={locations} perform={screen.perform} />
 */
export function SupplierOrderView(properties: SupplierOrderViewProperties) {
  const { locale, perform } = properties;
  const router = useRouter();
  const handlers = useMemo(() => stockHandlers(perform, () => router.refresh()), [perform, router]);
  return (
    <Suspense
      fallback={
        <>
          <div className={styles.group}>
            <h3 className={styles.title}>{say(STOCK_AREA_WORDS.toOrder.title, locale)}</h3>
            <Card>
              <Skeleton label={say(PLATFORM_WORDS.common.loading, locale)} shape="card" />
            </Card>
          </div>
          <SupplierOrderSection
            locale={locale}
            orders={properties.orders}
            supplierName={nameOf(new Map())}
            stockItems={[]}
            locations={[]}
            onPlace={handlers.placeOrder}
            onCancel={handlers.cancelOrder}
            onRecordArrival={handlers.recordArrival}
          />
        </>
      }
    >
      <LoadedView {...properties} handlers={handlers} />
    </Suspense>
  );
}
