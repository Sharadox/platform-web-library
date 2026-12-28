import { createPartyMigrations, PARTY_MIGRATION_TABLE } from "@sharadox/party-web-library/party-migration";
import { FILE_MIGRATIONS } from "@sharadox/file-web-library/file-migration";
import { createWorkMigrations, WORK_MIGRATION_TABLE } from "@sharadox/work-web-library/work-migration";
import { createStockMigrations, STOCK_MIGRATION_TABLE } from "@sharadox/stock-web-library/stock-migration";
import { createPaymentMigrations, PAYMENT_MIGRATION_TABLE } from "@sharadox/payment-web-library/payment-migration";
import { createInvoiceMigrations, INVOICE_MIGRATION_TABLE } from "@sharadox/invoice-web-library/invoice-migration";
import { createReferralMigrations, REFERRAL_MIGRATION_TABLE } from "@sharadox/referral-web-library/referral-migration";
import { createScheduleMigrations, SCHEDULE_MIGRATION_TABLE } from "@sharadox/schedule-web-library/schedule-migration";
import { createLeadMigrations, LEAD_MIGRATION_TABLE } from "@sharadox/lead-web-library/lead-migration";
import { createReminderMigrations, REMINDER_MIGRATION_TABLE } from "@sharadox/reminder-web-library/reminder-migration";
import { createPlatformMigrations, PLATFORM_MIGRATION_TABLE } from "@sharadox/platform-web-library/platform-migration";
import type { PlatformLibrary } from "@sharadox/platform-web-library/platform-library/type";

/**
 * Every library with tables in the platform's schema, in the order their migrations run: the parties first (their
 * migration makes the schema's audit and type-count functions, which the files' migration needs), then the files
 * (which the invoices' tables reference), the other domain libraries, and last the platform's own link migrations,
 * which reference all of them. Each records its migrations in its own table.
 */
export const PLATFORM_LIBRARIES: readonly PlatformLibrary[] = [
  { name: "party", table: PARTY_MIGRATION_TABLE, migrations: (options) => createPartyMigrations(options) },
  { name: "file", table: "file_migration", migrations: () => FILE_MIGRATIONS },
  { name: "work", table: WORK_MIGRATION_TABLE, migrations: (options) => createWorkMigrations(options) },
  { name: "stock", table: STOCK_MIGRATION_TABLE, migrations: (options) => createStockMigrations(options) },
  { name: "payment", table: PAYMENT_MIGRATION_TABLE, migrations: (options) => createPaymentMigrations(options) },
  { name: "invoice", table: INVOICE_MIGRATION_TABLE, migrations: (options) => createInvoiceMigrations(options) },
  { name: "referral", table: REFERRAL_MIGRATION_TABLE, migrations: (options) => createReferralMigrations(options) },
  { name: "schedule", table: SCHEDULE_MIGRATION_TABLE, migrations: (options) => createScheduleMigrations(options) },
  { name: "lead", table: LEAD_MIGRATION_TABLE, migrations: (options) => createLeadMigrations(options) },
  { name: "reminder", table: REMINDER_MIGRATION_TABLE, migrations: (options) => createReminderMigrations(options) },
  { name: "platform", table: PLATFORM_MIGRATION_TABLE, migrations: (options) => createPlatformMigrations(options) },
];

/** A migration's name as `migratePlatform` reports it: `<library>/<name>` (the files' names carry it already). */
export const libraryMigrationName = (library: PlatformLibrary, name: string): string =>
  name.startsWith(`${library.name}/`) ? name : `${library.name}/${name}`;
