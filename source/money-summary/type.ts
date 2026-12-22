import type { Money } from "@sharadox/money-web-library/money/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** One amount with its words: a discount, a tax, a total. Null hides the amount (prices the reader may not see). */
export interface MoneySummaryAmount {
  key: string;
  label: string;
  amount: Money | null;
}

/** One line: its words, a detail under them ("2 pcs × €450.00"), its amount and the discounts taken off it. */
export interface MoneySummaryLine extends MoneySummaryAmount {
  detail?: string;
  /** Each drawn under the line with a minus sign. */
  discounts?: readonly MoneySummaryAmount[];
}

/** One total; `strong` draws it bigger (the amount to pay). */
export interface MoneySummaryTotal extends MoneySummaryAmount {
  strong?: boolean;
}

export interface MoneySummaryProperties {
  locale: PlatformLocale;
  /** What the summary is, read aloud ("Quotation Totals"). */
  caption: string;
  lines?: readonly MoneySummaryLine[];
  /** Discounts on the whole (a job's), after the lines, each with a minus sign. */
  discounts?: readonly MoneySummaryAmount[];
  /** Tax per rate ("VAT 23%"), after the discounts. */
  taxes?: readonly MoneySummaryAmount[];
  totals: readonly MoneySummaryTotal[];
  /** Said when there is no line ("No lines yet."). */
  empty?: string;
}
