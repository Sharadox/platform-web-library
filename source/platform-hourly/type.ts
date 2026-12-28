import type { ReminderSendSummary } from "@sharadox/reminder-web-library/reminder-send/type";
import type { PlatformMessageDelivered } from "@sharadox/platform-web-library/platform-message-deliver/type";

/** What one hourly run did. */
export interface PlatformHourly {
  /** The quotations that passed their last day, now expired (work-web-library's `expireQuotations`). */
  expiredQuotations: string[];
  /** The draft invoices issued again, and those that failed again (`retryDraftInvoices`). */
  invoices: { issued: number; failed: number };
  /** The reminders sent, canceled, failed and unknown, or that the run fell in the quiet time (`sendDueReminders`). */
  reminders: ReminderSendSummary;
  /** The tasks staff were told became ready (none without `message`). */
  readyTasks: string[];
  /** The outbox's messages sent, and those that failed again (`deliverPlatformMessages`). */
  messages: PlatformMessageDelivered;
}
