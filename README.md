# @sharadox/platform-web-library

A generic work-management platform for web applications: quotations, jobs, tasks, stock, payments, invoices and
teams, composed from the Sharadox domain libraries and configured per company.

- **Composed, never copied:** the parties, work, stock, payments, invoices, referrals, scheduling, leads, reminders and
  files are their own libraries (`@sharadox/<domain>-web-library`), each usable alone and depending on no other domain
  library. This library puts them in one schema, adds the foreign keys and the tables joining their things, and wires
  their events into one flow.
- **Configured per company:** a company declares a `PlatformConfiguration` (its Roles, task types, item types and
  their task templates, warehouses, payment schedule, reminders, referral terms, words…) in its own client library;
  nothing here names a company.
- **On the account system:** the platform is a sub-Application of the company's account site's Application, so one
  sign-in works on both; its Actions and Roles are the account system's (`PLATFORM_ACTIONS`).
- **The Database rules:** every table in the schema `platform`, with UUIDv7 ids, the audit columns, one table per type
  and presence tables, as each library keeps them; the platform's own tables follow the same rules.

## Install

```sh
pnpm add @sharadox/platform-web-library
pnpm add -D @electric-sql/pglite # for createTestPlatform in tests
```

## Configuration

A company's whole setup is one `PlatformConfiguration` (`platform-configuration/type`), checked by
`checkPlatformConfiguration`. `EXAMPLE_PLATFORM_CONFIGURATION` is a small one for tests.

| Field                                                                   | What it declares                                                                                                                                     |
| ----------------------------------------------------------------------- | ---------------------------------------------------------------------------------------------------------------------------------------------------- |
| `application`                                                           | The platform's Application identifier and its parent's (the account site's)                                                                          |
| `company`                                                               | Name, tax number, address, time zone, currency, locales, whether prices include tax, the default tax rate                                            |
| `taxRates`, `taskTypes`, `itemTypes`, `jobTasks`                        | What the work keeps (work-web-library's `WorkConfiguration`); item types may list usual `materials`                                                  |
| `roles`, `ownerRoles`                                                   | The platform's Roles and the ways of `PLATFORM_ACTIONS` each permits; the Roles the owner gets                                                       |
| `warehouses`                                                            | Each warehouse's identifier, address and storage location codes                                                                                      |
| `paymentSchedule`, `paymentMethods`                                     | The shares asked and when (adding up to 10,000 basis points), and the online methods offered                                                         |
| `quotation`, `feed`, `reminders`, `referral`, `invoicing`, `scheduling` | Validity, numbering, follow-ups; the feed's windows; reminder days and quiet time; referral terms; when invoices are issued; working hours and slots |
| `previewAccounts`                                                       | Test accounts and their Roles, made off production only                                                                                              |
| `words`                                                                 | Every identifier's words in each locale                                                                                                              |

## Database

Every library's tables go in one schema (`platform`), in the domain's one database, next to the account system's
`account`. `migratePlatform` applies, in this order, each library's migrations, each recorded in its own table
(`<library>_migration`): party (its migration makes the schema's audit and type-count functions), file, work, stock,
payment, invoice, referral, schedule, lead, reminder, then the platform's own (`platform_migration`):

1. `0001-configuration`: `role_link` (the configuration's Roles to `account.role`), `payment_schedule_step` (a moment
   each: `_at_acceptance`, `_before_delivery`, `_on_delivery`; a gate at most: `_gate_start`, `_gate_delivery`),
   `configuration_retired` and `configuration_edited`, `document_link` (a token's SHA-256 and its expiry, opening one
   quotation, payment request, approval or appointment), and `party_choice` with `party_choice_party` (an account whose
   verified emails match several clients, until staff choose).
2. `0002-link`: `job_payment_request`, `job_invoice` (a job with either can't be deleted), `payment_invoice`,
   `job_referral` (arrived by one of `_link`, `_coupon`, `_manual`), `job_commission`, `discount_referral`,
   `item_supplier_order_line`, `item_stock_reservation`, `task_material` (a stock item, **RESTRICT**, and a quantity)
   with `task_material_line` (bought for it), `task_stock_movement`, `item_location`, `task_appointment`, and what a
   file belongs to (at most one of `file_job`, `file_item`, `file_task`, `file_approval`, `file_supplier_order`,
   `file_party`) with `file_staff_only`.
3. `0003-outside-key`: the foreign keys of every column the domain libraries name by id only (their
   `*_OUTSIDE_REFERENCES`), listed in `PLATFORM_OUTSIDE_KEYS` with their delete rule: a job's client, payers,
   suppliers, referrers, documents' files, addresses and the job a lead became are **RESTRICT**.
4. `0004-backup-grant`: the backups' Role (`backup_reader`, when the database has it) reads every table of the
   schema, now and later.

A lead's `lead_quoted.job_id` is the job–lead link (there is no `job_lead`).

**Search paths.** The platform's connections look in `platform, account, public` (`PLATFORM_SEARCH_PATH`). The
account system's functions name their tables without a schema, and both schemas have tables of the same names
(file-web-library's `file`, `file_png`…; account-web-library's own `file` tables), so account functions run through
`onAccountPath(database, work)`, which puts `account, public` first for the work, in the platform's transaction when
there is one, and back afterwards.

## API

Each export has its own entry point (`@sharadox/platform-web-library/<name>`), its types at `<name>/type`.

### Configuration

- **`platform-configuration`** (types) `PlatformConfiguration`, `PlatformRole`, `PlatformItemType`,
  `PlatformWarehouse`, `PlatformAddress`.
- **`platform-configuration-check`** `readPlatformConfigurationProblems(configuration)` → every problem in a
  sentence (`[]` when sound); `checkPlatformConfiguration(configuration)` throws them all at once.
- **`platform-configuration-example`** `EXAMPLE_PLATFORM_CONFIGURATION`.
- **`platform-action`** `PLATFORM_ACTIONS` (the 24 Actions and their ways, `AccountAction[]`; a fresh Authentication
  for `payment:delete`, `invoice:delete`, `referral:write`, `staff:write`, `configuration:write`) and
  `PLATFORM_INDEX_ROLE` (`own-work` read and write, `own-referral` create and read).

### Database

- **`platform-migration`** `createPlatformMigrations(options?)` → the platform's own `Migration[]`;
  `PLATFORM_MIGRATION_TABLE` (`platform_migration`), `PLATFORM_TABLES`, `PLATFORM_OUTSIDE_KEYS`. Types
  `PlatformMigrationOptions` (`schema`, `accountTable`, `roleTable`, `actorTable`; the account system's by default),
  `PlatformOutsideKey`.
- **`platform-library`** `PLATFORM_LIBRARIES` (each `{ name, table, migrations(options) }`, in order),
  `libraryMigrationName(library, name)`.
- **`platform-migrate`** `migratePlatform(database, options?)` → the names applied (`<library>/<name>`): a deploy step,
  after `migrateAccountSystem`, with the unpooled address; it puts the connection's search path back.
- **`platform-migration-check`** `checkPlatformMigrations(database, options?)` → `{ pending, unknown }`, reading only:
  for feature previews, which refuse to start while anything is pending.
- **`platform-database`** (types) `PlatformDatabase` (every library's tables and the platform's own),
  `PlatformOwnDatabase` and each table's row type.
- **`platform-server`** (type) `PlatformServer`: `database` (the platform's search path), `account` (the account
  system's server on the same database, used through `onAccountPath`), `configuration`, `files` (`fileStorage`,
  `branch`), `paymentProvider?`, `invoicingProvider`, `deliverInvoice?`, `siteAddress` (the platform's address on the
  branch), `now?`.
- **`platform-options`** `createPlatformOptions(server, { hooks?, roleIds? })` → `PlatformOptions`: every library's
  options from the server (`work`, `workOperations`, `stock`, `payment`, `invoice`, `referral`, `schedule`,
  `quietTime`, `file`), with the flow's `PlatformHooks` (`onAccepted`, `onApplied`, `readOutsideBlockers`,
  `readOutsideDates`, `readWorkers`, `onStockEvent`, `onPaymentEvent`, `onInvoiceEvent`, `onReferralEvent`,
  `onScheduleEvent`, and the platform's own `onWorkChanged` and `onJobCanceled`) plugged into their events;
  `PLATFORM_FILE_AREA` (`platform`).
- **`payer-read`** `readPayer(transaction, partyId)` (payment-web-library's `readPayer`: a party with a tax number pays
  as a business), **`customer-read`** `readCustomer(database, partyId)` (invoice-web-library's customer: name, tax
  number, main email, billing address), **`referral-use-count`** `countReferralUses(transaction, referralCodeId)`
  (the jobs a code referred, for its use limit).
- **`account-path`** `onAccountPath(database, work)`, `PLATFORM_SEARCH_PATH`, `ACCOUNT_SEARCH_PATH`.
- **`test-platform`** `createTestPlatform()` → account-web-library's test server (`server`, `codes`,
  `communications`, `close`) with the platform migrated beside it and `database` on the platform's search path.

```ts
import { migrateAccountSystem } from "@sharadox/account-web-library/account-system-migrate";
import { migratePlatform } from "@sharadox/platform-web-library/platform-migrate";

await migrateAccountSystem(database); // the account site's deploy does this first
await migratePlatform(database); // ["party/0001-party", …, "platform/0004-backup-grant"], or [] when up to date
```

### Flow

The platform's state machine across the libraries (the plan's States, Feed and Money). Every hook runs in the
change's own transaction (the libraries pass it), so a throw undoes the change.

- **`platform-hooks`** `createPlatformHooks(server, { send?, readOptionalTaskKeys?, roleIds? })` → `PlatformHooks`, for
  `createPlatformOptions(server, { hooks })`.
- **`platform-flow`** `createPlatformFlow(server, input?)` → `PlatformFlow` (`server`, `options` with the hooks plugged
  in, `hooks`, `send`, `readOptionalTaskKeys`); type `PlatformFlowInput`. **`flow-hooks`** `createFlowHooks(flow)` and
  `PLATFORM_REMINDERS` (`payment-reminder`, `appointment-reminder`, the quotation's `quotation-follow-up` and
  `quotation-expiring`). What each hook does:
  - `onAccepted`: the optional job tasks `readOptionalTaskKeys` chooses, the quotation's reminders canceled, the
    payment schedule (`createJobPaymentSchedule`: the deposit sent), the commission (`createJobCommission`),
    `quotation-accepted` to the client and `job-accepted` to staff;
  - `onApplied` (a change order): `adjustJobPayments` with the change order's difference, `updateJobCommission`,
    `advanceJob`;
  - `onPaymentEvent`: `payment-request-sent` says `payment-requested`, plans the reminders (`reminders.paymentDays`
    after the due day, at the working day's start, moved out of the quiet time) and, with `invoicing.issueOn`
    `request`, plans the invoice (`planRequestInvoice`); `payment-request-paid` cancels the reminders, plans the
    invoice-receipts with `issueOn` `payment` (`planPaymentInvoices`) and advances the job (gates open by themselves:
    `readOutsideBlockers` reads the requests); `payment-request-canceled` cancels the reminders;
    `payment-recorded` says `payment-received`, `refund-succeeded` `refund-sent`;
  - `onScheduleEvent`: `appointment-offered` (slots offered), `slot-chosen` to staff, `appointment-confirmed` with the
    reminder `reminders.appointmentHoursBefore` before (planned again when a confirmed visit changes; canceled when it
    moves, is canceled or done);
  - `onReferralEvent`: `commission-earned` to the referrer; `onInvoiceEvent`: `invoice-failed` to staff;
    `onStockEvent`: `material-arrived` to staff on an arrival;
  - `readOutsideBlockers`, `readOutsideDates`, `readWorkers` (below);
  - `onWorkChanged(transaction, { jobId, before? })`: the platform's operations call it after a task or job change
    (the work library has no events of its own), with `readJobProgress` read before: `advanceJob`;
  - `onJobCanceled(transaction, { jobId, reason })`: after work's `cancelJob`, `cancelJobFlow`.
- **`platform-message`** (types) `PlatformMessage` (`identifier`, `audience` `client` | `referrer` | `staff`,
  `subjectId`, `jobId`), `PlatformMessageIdentifier`, `PlatformMessageSend`: the seam the emails and Communications
  plug into; the flow only names what happened.
- **`job-payment-schedule-create`** `createJobPaymentSchedule(transaction, jobId, flow)` → request ids: each step's
  share of the job's total (`calculateJobTotals`), due today, linked by `job_payment_request`, those at acceptance
  sent; nothing for a job with requests, a zero total or no schedule.
- **`payment-schedule-step-read`** `readPaymentScheduleSteps(transaction, configuration)`: the `payment_schedule_step`
  rows (moment, gate, retired left out), written from `paymentSchedule` first when there are none.
- **`job-payment-request-list`** `listJobPaymentRequests(transaction, jobId, paymentOptions)` → `JobPaymentRequest[]`
  (`request`, `moment`); **`job-payment-request-send`** `sendJobPaymentRequests(transaction, { jobId, moment }, flow)`:
  a moment's drafts sent, due today at the earliest; **`payment-request-job-read`** `readPaymentRequestJob`.
- **`job-payment-adjust`** `adjustJobPayments(transaction, { jobId, difference }, flow)` → `JobPaymentAdjustment`
  (`none`, `updated`, `canceled`, `created`): the last request still owing takes the difference (never below what it
  holds; canceled when left with nothing), else a rise becomes a new request sent at once and a fall is Finance's.
- **`job-commission-create`** `createJobCommission`, **`job-commission-update`** `updateJobCommission` (a pending one
  on the new total; waits while an item has no price), **`job-commission-earn`** `earnJobCommission`: the referral's
  commission on the job's total after discounts, without tax, linked by `job_commission`.
- **`job-progress-read`** `readJobProgress(transaction, jobId, flow)` → `JobProgress` (`accepted`, `canceled`, `ready`
  (every active item done), `delivered`, `closed`, `paid`).
- **`job-advance`** `advanceJob(transaction, { jobId, before? }, flow)`: delivers a complete job, sends the requests
  due before delivery (every item done) and on delivery, says `job-ready` and `job-delivered` when `before` shows the
  change, earns the commission at `referral.earnedWhen` and closes a job delivered with nothing owed.
- **`job-flow-cancel`** `cancelJobFlow(transaction, { jobId, reason }, flow)` → `JobFlowCanceled`: requests holding no
  money canceled, the commission canceled (unless in a payout or paid), the items' stock reservations released, the
  job's, quotations', requests' and appointments' reminders canceled.
- **`payment-invoice-plan`** `planPaymentInvoices(transaction, { paymentRequestId }, flow)` and
  **`request-invoice-plan`** `planRequestInvoice`: invoice-receipts per payment (or the request's invoice), the job's
  lines in proportion (**`invoice-line-share`** `shareInvoiceLines(totals, amount)`), linked by `payment_invoice` and
  `job_invoice`. Planned in the transaction only: providers are never called inside one, so the drafts are issued
  after the commit by invoice-web-library's `retryDraftInvoices` (the hourly job) or by the application right after.
- **`outside-blocker-read`** `readOutsideBlockers(database, taskIds, flow)`: materials (a bought line not fully
  arrived, with its expected day; stock short of the quantity after other items' reservations), payment gates (an
  unpaid start request blocks every item task; a delivery one the task types with `gate: "delivery"`), visits without
  a confirmed appointment. **`outside-date-read`** `readOutsideDates(database, taskIds, server)`: each task's
  appointment day. **`worker-read`** `readPlatformWorkers(database)`: the accounts with platform Roles, those Roles
  and their absences. **`task-job-read`** `readTaskPlaces(database, taskIds)` (`jobId`, `itemId`, `taskTypeId`).
- **`platform-feed-read`** `readPlatformFeed(server, context, { filter?, locale? })` → `{ feed, names }`: work's
  `readFeed` with the platform's blockers and dates, and `FeedView`'s names (task types from `words`
  (`platform.task_type.<identifier>`), items' descriptions); `caller-missing` without an Account in the context.
- **`platform-today-read`** `readPlatformToday(server)`: today in the company's time zone.
- **`test-platform-flow`** `createTestPlatformFlow({ configuration?, now?, flow? })` (the Roles and the work
  configuration written, memory providers, every message kept in `messages`), `createTestAcceptedJob`,
  `acceptTestJob` (with `onAccepted`), `createTestReferral`, `createTestAddress`.

```ts
const flow = createPlatformFlow(server, { send: sendPlatformMessage, readOptionalTaskKeys, roleIds });
await acceptQuotation(server.database, input, flow.options.workOperations); // requests, commission, messages
// a task operation of the platform:
await inTransaction(server.database, async (transaction) => {
  const before = await readJobProgress(transaction, jobId, flow);
  await finishTask(transaction, { taskId }, flow.options.workOperations);
  await flow.hooks.onWorkChanged!(transaction, { jobId, before });
});
// or only the hooks, for options made elsewhere:
const options = createPlatformOptions(server, { hooks: createPlatformHooks(server, { send }), roleIds });
```

## License

Licença de Código Aberto Sharadox (Sharadox Open Source License), versão 0.3.0. See [LICENSE.md](LICENSE.md): the
[Portuguese text](source/license/portuguese.md) is the binding one, the [English translation](source/license/english.md)
is for convenience.
