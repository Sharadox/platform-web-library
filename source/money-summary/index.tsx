import { writeMoney } from "@sharadox/work-web-library/work-words";
import styles from "./index.module.scss";
import type { Money } from "@sharadox/money-web-library/money/type";
import type { MoneySummaryProperties } from "@sharadox/platform-web-library/money-summary/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** An amount the locale's way, with a minus sign when it is taken off; nothing when hidden. */
const write = (amount: Money | null, locale: PlatformLocale, off = false) =>
  amount === null ? null : `${off ? "−" : ""}${writeMoney(amount, locale)}`;

/**
 * Money as a list of rows, words at the start and amounts at the end: lines (with a detail and the discounts taken off
 * each), the whole's discounts, the taxes per rate and the totals, the last ones stronger when told. An amount the
 * reader may not see (null, as the operations answer without `price:read`) is drawn as nothing, never as zero.
 * Generic: a quotation's, an item's, a change order's or a payment's totals.
 *
 * @example
 * <MoneySummary locale="en" caption="Totals" lines={[{ key: "sofa", label: "Sofa", amount: { amount: 90000, currency: "EUR" } }]}
 *   totals={[{ key: "total", label: "Total", amount: { amount: 90000, currency: "EUR" }, strong: true }]} />
 */
export function MoneySummary({
  locale,
  caption,
  lines = [],
  discounts = [],
  taxes = [],
  totals,
  empty,
}: MoneySummaryProperties) {
  return (
    <div className={styles.summary}>
      {lines.length === 0 && empty && <p className={styles.empty}>{empty}</p>}
      <ul aria-label={caption} className={styles.list}>
        {lines.map((line) => [
          <li key={line.key} className={styles.row}>
            <span className={styles.words}>
              <span>{line.label}</span>
              {line.detail && <span className={styles.detail}>{line.detail}</span>}
            </span>
            <span className={styles.amount}>{write(line.amount, locale)}</span>
          </li>,
          ...(line.discounts ?? []).map((discount) => (
            <li key={`${line.key}-${discount.key}`} className={`${styles.row} ${styles.off}`}>
              <span className={styles.words}>{discount.label}</span>
              <span className={styles.amount}>{write(discount.amount, locale, true)}</span>
            </li>
          )),
        ])}
        {discounts.map((discount) => (
          <li key={`discount-${discount.key}`} className={`${styles.row} ${styles.whole}`}>
            <span className={styles.words}>{discount.label}</span>
            <span className={styles.amount}>{write(discount.amount, locale, true)}</span>
          </li>
        ))}
        {taxes.map((tax) => (
          <li key={`tax-${tax.key}`} className={`${styles.row} ${styles.whole}`}>
            <span className={styles.words}>{tax.label}</span>
            <span className={styles.amount}>{write(tax.amount, locale)}</span>
          </li>
        ))}
        {totals.map((total) => (
          <li
            key={`total-${total.key}`}
            className={`${styles.row} ${styles.total}`}
            {...(total.strong ? { "data-strong": "" } : {})}
          >
            <span className={styles.words}>{total.label}</span>
            <span className={styles.amount}>{write(total.amount, locale)}</span>
          </li>
        ))}
      </ul>
    </div>
  );
}
