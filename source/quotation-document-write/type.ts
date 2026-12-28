import type { Party } from "@sharadox/party-web-library/party/type";
import type { PaymentScheduleStep } from "@sharadox/payment-web-library/payment-schedule-plan/type";
import type { Quotation } from "@sharadox/work-web-library/quotation-read/type";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

/** What a quotation's PDF is written from. */
export interface QuotationDocumentInput {
  quotation: Quotation;
  client: Party;
  configuration: PlatformConfiguration;
  /** One of the company's locales (`pt`): the client's. */
  locale: string;
  /** The platform's address on the branch: the quotation's page is `<siteAddress>/<locale>/quotation/<id>`. */
  siteAddress: string;
  /** The payment schedule asked of it. */
  steps: readonly PaymentScheduleStep[];
  /** Each line's item's type identifier, by item id: its words (`platform.item_type.<identifier>`) name it. */
  itemTypes: ReadonlyMap<string, string>;
  /** Each item's materials (stock items' names), by item id. */
  materials: ReadonlyMap<string, readonly string[]>;
  /** The terms it carries: their sentences in its language, their version and their PDF's SHA-256 (when recorded). */
  terms: { sentences: readonly string[]; version: string; sha256?: string };
}
