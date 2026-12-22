import type { Money } from "@sharadox/money-web-library/money/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * One job's Profit as `report-profit-read` answers it, its amounts null for an account without `price:read` (the
 * registry hides them).
 */
export interface ReportProfit {
  jobId: string;
  number: string;
  title: string;
  /** Its price without VAT. */
  net: Money | null;
  labor: { minutes: number; cost: Money | null; uncostedMinutes: number };
  materials: { cost: Money | null; uncostedLines: number };
  cost: Money | null;
  profit: Money | null;
  /** The profit in basis points of the net; null without a net. */
  marginBasisPoints: number | null;
}

export interface ReportProfitTableProperties {
  locale: PlatformLocale;
  /** The company's currency (`EUR`), for the total of no job. */
  currency: string;
  /** The jobs' profits, the latest jobs first; undefined while on their way (skeleton rows). */
  profits?: Promise<readonly ReportProfit[]>;
}
