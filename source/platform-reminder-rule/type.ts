import type { Transaction } from "kysely";
import type { Reminder } from "@sharadox/reminder-web-library/reminder-query/type";
import type { ReminderDatabase } from "@sharadox/reminder-web-library/reminder-database/type";

/**
 * Sends one due reminder (the email or Communication its identifier names, in the client's language), inside the
 * transaction that records it sent; the reminder's id is its idempotency key. The platform's documents and emails
 * (P3) give it.
 */
export type PlatformReminderSend = (reminder: Reminder, transaction: Transaction<ReminderDatabase>) => Promise<void>;
