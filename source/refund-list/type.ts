import type { Payment } from "@sharadox/payment-web-library/payment/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface RefundListProperties {
  locale: PlatformLocale;
  /** The payments whose refunds and disputes are listed, on their way. */
  payments: Promise<readonly Payment[]>;
  /** The payers' names by Party id. */
  names: Promise<Readonly<Record<string, string>>>;
}
