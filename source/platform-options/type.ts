import type { Kysely } from "kysely";
import type { WorkOperationsOptions } from "@sharadox/work-web-library/work-operation-create/type";
import type { WorkOptions } from "@sharadox/work-web-library/work/type";
import type { StockOperationOptions } from "@sharadox/stock-web-library/stock-operation/type";
import type { StockOptions } from "@sharadox/stock-web-library/stock/type";
import type { PaymentOptions } from "@sharadox/payment-web-library/payment/type";
import type { InvoiceOptions } from "@sharadox/invoice-web-library/invoice-options/type";
import type { ReferralOptions } from "@sharadox/referral-web-library/referral/type";
import type { ScheduleOptions } from "@sharadox/schedule-web-library/schedule/type";
import type { QuietTime } from "@sharadox/reminder-web-library/quiet-time/type";
import type { FileServer } from "@sharadox/file-web-library/file-server/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { JobProgress } from "@sharadox/platform-web-library/job-progress-read/type";

/**
 * Where the platform's flow plugs into the libraries: what accepting a quotation and applying a change order also do,
 * what each library's changes cause, and what the work reads from the others (materials, payments and appointments
 * blocking tasks, appointments' days, who works). Each is left out until the flow gives it.
 */
export interface PlatformHooks {
  onAccepted?: WorkOperationsOptions["onAccepted"];
  onApplied?: WorkOperationsOptions["onApplied"];
  readOutsideBlockers?: WorkOperationsOptions["readOutsideBlockers"];
  readOutsideDates?: WorkOperationsOptions["readOutsideDates"];
  readWorkers?: WorkOperationsOptions["readWorkers"];
  onStockEvent?: StockOptions["onEvent"];
  onPaymentEvent?: PaymentOptions["onEvent"];
  onInvoiceEvent?: InvoiceOptions["onEvent"];
  onReferralEvent?: ReferralOptions["onEvent"];
  onScheduleEvent?: ScheduleOptions["onEvent"];
  /**
   * The platform's own operations call it after a work change the work library tells nobody of (a task started,
   * finished, canceled or reopened; a job delivered by hand), in the change's transaction, with the job's progress read
   * before the change: the flow sends the requests now due, says the job is ready or delivered, earns the commission
   * and closes a job delivered and paid.
   */
  onWorkChanged?: (
    transaction: Kysely<PlatformDatabase>,
    change: { jobId: string; before?: JobProgress },
  ) => Promise<void>;
  /**
   * The platform's own operations call it after work-web-library's `cancelJob`, in its transaction: the flow cancels
   * the job's open payment requests, commission and reminders and releases its stock.
   */
  onJobCanceled?: (transaction: Kysely<PlatformDatabase>, canceled: { jobId: string; reason: string }) => Promise<void>;
}

/** Every library's options, made from one `PlatformServer`: what each library's functions and operations take. */
export interface PlatformOptions {
  /** The company's work options (money, clock, numbering). */
  work: WorkOptions;
  /** Every work operation's options: the feed, the estimate, acceptance and change orders. */
  workOperations: WorkOperationsOptions;
  stock: StockOperationOptions;
  payment: PaymentOptions;
  invoice: InvoiceOptions;
  referral: ReferralOptions;
  schedule: ScheduleOptions;
  /** When reminders wait (reminder-web-library). */
  quietTime: QuietTime;
  /** Where the platform's files go (`<branch>/platform/…`). */
  file: FileServer<PlatformDatabase>;
}

/** What `createPlatformOptions` is given besides the server. */
export interface PlatformOptionsInput {
  hooks?: PlatformHooks;
  /** Each platform Role identifier's id in the account system, for the work's configuration operations. */
  roleIds?: Readonly<Record<string, string>>;
}
