"use client";
import { useRouter } from "next/navigation";
import { useMemo, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { formatMoney } from "@sharadox/money-web-library/money-format";
import { formatQuantity, numberLocale } from "@sharadox/stock-web-library/stock-words";
import { platformActionWords } from "@sharadox/platform-web-library/platform-action-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { say } from "@sharadox/platform-web-library/platform-words";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import type { ToOrderLine } from "@sharadox/platform-web-library/to-order-line/type";
import type { ToOrderListProperties } from "@sharadox/platform-web-library/to-order-list/type";
import styles from "./index.module.scss";

const WORDS = STOCK_AREA_WORDS.toOrder;

/** The lines of one supplier, or of none. */
interface SupplierGroup {
  supplierPartyId: string | null;
  lines: ToOrderLine[];
}

/** The lines grouped by supplier, in the order they first come, those without a supplier last. */
const groupOf = (lines: readonly ToOrderLine[]): SupplierGroup[] => {
  const groups = new Map<string | null, ToOrderLine[]>();
  for (const line of lines) groups.set(line.supplierPartyId, [...(groups.get(line.supplierPartyId) ?? []), line]);
  return [...groups]
    .map(([supplierPartyId, grouped]) => ({ supplierPartyId, lines: grouped }))
    .sort((first, second) => Number(first.supplierPartyId === null) - Number(second.supplierPartyId === null));
};

/**
 * The "To Order" group of Supplier Orders: what is below its minimum or needed by an accepted job and not ordered yet,
 * one card per supplier with its lines (why, how much, the price) and total, and Create Draft Order, which orders
 * them all from that supplier as a draft to check and place (`supplier-order-create`); the group goes at once, with a
 * loader on the button until the server answers, and comes back if refused. Lines without a supplier's price wait in
 * their own card.
 *
 * @example
 * <ToOrderList locale="en" lines={toOrderLines(items)} supplierName={(id) => names[id]} perform={perform} />
 */
export function ToOrderList({ locale, lines, supplierName, perform }: ToOrderListProperties) {
  const run = useScreenAction(useMemo(() => platformActionWords(locale), [locale]));
  const router = useRouter();
  const [ordered, setOrdered] = useState<ReadonlySet<string>>(new Set());
  const [pending, setPending] = useState<string | null>(null);
  const groups = groupOf(lines).filter((group) => !group.supplierPartyId || !ordered.has(group.supplierPartyId));
  const number = numberLocale(locale);
  const create = async (supplierPartyId: string, grouped: readonly ToOrderLine[]) => {
    setPending(supplierPartyId);
    const done = await run(
      () =>
        toScreenAnswer(
          perform("supplier-order-create", {
            supplierPartyId,
            lines: grouped.map((line) => ({
              stockItemId: line.stockItemId,
              quantity: line.quantity,
              unitCostAmount: line.unitCost!.amount,
            })),
          }),
        ),
      say(WORDS.created, locale),
    );
    setPending(null);
    if (done) {
      setOrdered((before) => new Set([...before, supplierPartyId]));
      // The new draft in Supplier Orders, as the server now keeps it.
      router.refresh();
    }
  };
  if (groups.length === 0)
    return (
      <Card>
        <EmptyState
          icon="package"
          title={say(WORDS.nothing, locale)}
          description={say(WORDS.nothingText, locale)}
          compact
        />
      </Card>
    );
  return (
    <div className={styles.groups}>
      {groups.map(({ supplierPartyId, lines: grouped }) => {
        const title = supplierPartyId ? supplierName(supplierPartyId) : say(WORDS.noSupplier, locale);
        const costs = grouped.flatMap((line) =>
          line.unitCost ? [Math.round(line.quantity * line.unitCost.amount)] : [],
        );
        const currency = grouped.find((line) => line.unitCost)?.unitCost?.currency;
        return (
          <section key={supplierPartyId ?? "none"} aria-label={title} className={styles.group}>
            <Card title={title} {...(supplierPartyId ? {} : { description: say(WORDS.noSupplierText, locale) })}>
              <ul className={styles.lines}>
                {grouped.map((line) => (
                  <li key={line.stockItemId} className={styles.line}>
                    <span className={styles.name}>
                      <strong>{line.name}</strong>
                      <span className={styles.sku}>{line.sku}</span>
                    </span>
                    <StatusBadge tone="warning">
                      {line.reason.kind === "minimum"
                        ? say(WORDS.belowMinimum, locale)
                        : `${say(WORDS.job, locale)} ${line.reason.jobNumber}`}
                    </StatusBadge>
                    <span className={styles.quantity}>{formatQuantity(line.quantity, line.unit, locale)}</span>
                  </li>
                ))}
              </ul>
              {supplierPartyId && (
                <div className={styles.footer}>
                  {currency && (
                    <span className={styles.total}>
                      {say(WORDS.total, locale)}{" "}
                      <strong>
                        {formatMoney({ amount: costs.reduce((sum, cost) => sum + cost, 0), currency }, number)}
                      </strong>
                    </span>
                  )}
                  <Button
                    look="primary"
                    icon="package"
                    pending={pending === supplierPartyId}
                    disabled={pending !== null}
                    onClick={() => create(supplierPartyId, grouped)}
                  >
                    {say(WORDS.create, locale)}
                  </Button>
                </div>
              )}
            </Card>
          </section>
        );
      })}
    </div>
  );
}
