import type { Kysely } from "kysely";
import type { AccountServer } from "@sharadox/account-web-library/account-server/type";
import type { EmailSender } from "@sharadox/email-web-library/email-sender/type";
import type { FileStorage } from "@sharadox/file-web-library/file-storage/type";
import type { PaymentProvider } from "@sharadox/payment-web-library/payment-provider/type";
import type { InvoicingProvider } from "@sharadox/invoice-web-library/invoicing-provider/type";
import type { InvoiceOptions } from "@sharadox/invoice-web-library/invoice-options/type";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";

/** Everything the platform's server code needs: the database, the account system, the company and its providers. */
export interface PlatformServer {
  /** The domain's database on the platform's search path (`PLATFORM_SEARCH_PATH`). */
  database: Kysely<PlatformDatabase>;
  /**
   * The account system's server; its `database` is the same database, used through `onAccountPath` (the platform's
   * own Application is `configuration.application.identifier`, its parent this server's Application).
   */
  account: AccountServer;
  configuration: PlatformConfiguration;
  /** Where files go: `<branch>/platform/<thing>/<UUIDv7>.<extension>` (file-web-library). */
  files: { fileStorage: FileStorage; branch: string };
  /** The payment provider (Stripe, or the memory one in tests and previews without keys). */
  paymentProvider?: PaymentProvider;
  /** The invoicing provider (InvoiceXpress, Moloni, `recorded`, or memory). */
  invoicingProvider: InvoicingProvider;
  /** Emails a document the invoicing provider can't (the application's own email with the PDF). */
  deliverInvoice?: InvoiceOptions["deliver"];
  /** The platform's own address on this branch (`https://platform.example.com`): labels and links point there. */
  siteAddress: string;
  /**
   * Sends the platform's emails (email-web-library's sender: Amazon SES with the site's role in production) from
   * `from`, the site's `EMAIL_SENDER_ADDRESS` (`communications@web.<domain>`), under the company's name; replies go to
   * `documents.email`. Without it nothing is emailed (bell Communications still are).
   */
  email?: { sender: EmailSender; from: string };
  /** The clock (the real one unless told). */
  now?: () => Date;
}
