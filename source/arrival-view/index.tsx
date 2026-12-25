"use client";
import { useRouter } from "next/navigation";
import { Suspense, use, useMemo, useState } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Select } from "@sharadox/interface-web-library/select";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { ArrivalForm } from "@sharadox/stock-web-library/arrival-form";
import type { ArrivalValues } from "@sharadox/stock-web-library/arrival-form/type";
import { explainStockRefusal, STOCK_WORDS } from "@sharadox/stock-web-library/stock-words";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { SupplierOrder } from "@sharadox/stock-web-library/stock/type";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { platformActionWords } from "@sharadox/platform-web-library/platform-action-words";
import { stockHandlers } from "@sharadox/platform-web-library/stock-handler";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import type { ArrivalViewProperties } from "@sharadox/platform-web-library/arrival-view/type";
import styles from "./index.module.scss";

const WORDS = STOCK_AREA_WORDS.arrival;

/** An order with an arrival counted on one of its lines. */
const withArrival = (order: SupplierOrder, { supplierOrderLineId, quantity }: ArrivalValues): SupplierOrder => ({
  ...order,
  lines: order.lines.map((line) =>
    line.id === supplierOrderLineId ? { ...line, arrivedQuantity: line.arrivedQuantity + quantity } : line,
  ),
});

/** The refusals of an arrival that are about its quantity. */
const QUANTITY_REFUSALS = ["arrival-too-much", "quantity-invalid"];

/** Whether an order still waits for something. */
const waits = (order: SupplierOrder) => order.lines.some((line) => line.arrivedQuantity < line.quantity);

/** The card: the order chosen, then its arrival form. */
function View({
  locale,
  words,
  orders: given,
  suppliers,
  stockItems,
  locations,
  perform,
}: Omit<ArrivalViewProperties, "orders" | "suppliers" | "stockItems" | "locations"> & {
  orders?: readonly SupplierOrder[];
  suppliers: readonly { id: string; name: string }[];
  stockItems: Parameters<typeof ArrivalForm>[0]["stockItems"];
  locations: Parameters<typeof ArrivalForm>[0]["locations"];
}) {
  const run = useScreenAction(useMemo(() => platformActionWords(locale), [locale]));
  const router = useRouter();
  const handlers = useMemo(() => stockHandlers(perform), [perform]);
  // Arrivals recorded here, counted at once and taken back if refused.
  const [recorded, setRecorded] = useState<readonly ArrivalValues[]>([]);
  const [chosen, setChosen] = useState("");
  // The arrival the server is answering, and its order: the order stays, its form open as it was, until the answer.
  const [saving, setSaving] = useState<{ orderId: string; arrival: ArrivalValues } | null>(null);
  // The refusal of the last arrival, on the quantity when it's about it.
  const [error, setError] = useState<string | null>(null);
  const orders = (given ?? [])
    .map((order) => recorded.reduce(withArrival, order))
    .filter((order) => waits(order) || order.id === saving?.orderId);
  const found = (given ?? []).find(({ id }) => id === chosen);
  // The form's order, without the arrival on its way (counted in the list, not yet in the form's lines).
  const order =
    found && orders.some(({ id }) => id === chosen)
      ? recorded.filter((value) => value !== saving?.arrival).reduce(withArrival, found)
      : undefined;
  const names = new Map(suppliers.map(({ id, name }) => [id, name]));
  if (given && orders.length === 0)
    return (
      <Card>
        <EmptyState
          icon="truck"
          title={say(WORDS.nothing, locale)}
          description={say(WORDS.nothingText, locale)}
          compact
        />
      </Card>
    );
  /** Counts the arrival at once, the form open and waiting: done, it closes; refused, it stays as chosen. */
  const record = async (arrival: ArrivalValues) => {
    let answer = null as ScreenAnswer;
    setRecorded((before) => [...before, arrival]);
    setSaving({ orderId: chosen, arrival });
    setError(null);
    const done = await run(
      async () => (answer = await handlers.recordArrival(arrival)),
      say(STOCK_WORDS.order.arrivalRecorded, locale),
    );
    setSaving(null);
    if (done) {
      setChosen("");
      // The stock items' quantities and the orders, as the server now keeps them.
      router.refresh();
      return;
    }
    setRecorded((before) => before.filter((value) => value !== arrival));
    setError(answer && QUANTITY_REFUSALS.includes(answer.reason) ? explainStockRefusal(answer, locale) : null);
  };
  return (
    <Card title={say(STOCK_WORDS.arrival.title, locale)} description={say(STOCK_AREA_WORDS.arrival.recordText, locale)}>
      <div className={styles.arrival}>
        {!given && <span role="status" aria-label={say(PLATFORM_WORDS.common.loading, locale)} />}
        <Select
          label={say(WORDS.order, locale)}
          placeholder={say(WORDS.choose, locale)}
          value={chosen}
          onChange={(value) => {
            setError(null);
            setChosen(value);
          }}
          disabled={!given || saving !== null}
          options={orders.map(({ id, number, supplierPartyId }) => ({
            value: id,
            label: names.has(supplierPartyId) ? `${number} · ${names.get(supplierPartyId)}` : number,
          }))}
        />
        {order && (
          <ArrivalForm
            key={order.id}
            locale={locale}
            lines={order.lines}
            stockItems={stockItems}
            locations={locations}
            warehouseName={configurationWord(words, "warehouse")}
            pending={saving?.orderId === order.id}
            error={error}
            onSubmit={record}
            onCancel={() => {
              setError(null);
              setChosen("");
            }}
          />
        )}
      </div>
    </Card>
  );
}

/** The card once the orders and the names are in. */
function LoadedView({ orders, suppliers, stockItems, locations, ...properties }: ArrivalViewProperties) {
  return (
    <View
      {...properties}
      orders={use(orders)}
      suppliers={use(suppliers)}
      stockItems={use(stockItems)}
      locations={use(locations)}
    />
  );
}

/**
 * The Stock page's Arrivals, made for the phone first and for anyone who receives goods (the manufacturer too, with no
 * other stock rights): the order that arrived, chosen from those on their way (by number and supplier), then
 * stock-web-library's `ArrivalForm` (which line, how much, and the shelf, chosen or scanned from its QR label), recorded
 * through `supplier-order-arrival-record`. The arrival counts at once (a fully arrived order leaves the list) and
 * comes back if refused, with a notification either way. While the orders are on their way, the card shows with its
 * select disabled.
 *
 * @example
 * <ArrivalView locale="en" words={screen.words} orders={arriving} suppliers={suppliers} stockItems={names} locations={locations} perform={screen.perform} />
 */
export function ArrivalView(properties: ArrivalViewProperties) {
  return (
    <Suspense fallback={<View {...properties} orders={undefined} suppliers={[]} stockItems={[]} locations={[]} />}>
      <LoadedView {...properties} />
    </Suspense>
  );
}
