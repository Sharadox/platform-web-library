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

| Field                                                                   | What it declares                                                                                                                                                                                                                                                                                                                                                      |
| ----------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `application`                                                           | The platform's Application identifier, its parent's (the account site's) and `rolePrefix`, the start of its Index and Ban Roles (`platform-index`); `closed: true` when it isn't open to everyone yet (account-web-library's Closed Applications: the owner, off `index` the preview accounts, and those given `<rolePrefix>-entry`), kept on every `preparePlatform` |
| `workTypes`                                                             | What staff make (`upholstery`, `sewing`), each grouping task types; staff members have work types and the feed is filtered by them                                                                                                                                                                                                                                    |
| `company`                                                               | Name, tax number, address, time zone, currency, locales, whether prices include tax, the default tax rate                                                                                                                                                                                                                                                             |
| `taxRates`, `taskTypes`, `itemTypes`, `jobTasks`                        | What the work keeps (work-web-library's `WorkConfiguration`); item types may list usual `materials`                                                                                                                                                                                                                                                                   |
| `roles`, `ownerRoles`                                                   | The platform's Roles and the ways of `PLATFORM_ACTIONS` each permits; the Roles the owner gets                                                                                                                                                                                                                                                                        |
| `warehouses`                                                            | Each warehouse's identifier, address and storage location codes                                                                                                                                                                                                                                                                                                       |
| `vehicles`                                                              | The fleet (schedule-web-library's vehicles), each by its plate with its name; left out, the fleet is staff's alone                                                                                                                                                                                                                                                    |
| `paymentSchedule`, `paymentMethods`                                     | The shares asked and when (adding up to 10,000 basis points), and the online methods offered                                                                                                                                                                                                                                                                          |
| `quotation`, `feed`, `reminders`, `referral`, `invoicing`, `scheduling` | Validity, numbering, follow-ups; the feed's windows; reminder days and quiet time; referral terms; when invoices are issued; working hours and slots, and `scheduling.closures` (`{ from, to }` days the company is closed: offered slots start on the first day after)                                                                                               |
| `documents`                                                             | The legal details, look (logo, fonts, colors) and terms on its documents and emails (see Documents)                                                                                                                                                                                                                                                                   |
| `previewAccounts`                                                       | Test accounts and their Roles, made off production only                                                                                                                                                                                                                                                                                                               |
| `previewStaff`                                                          | Those test accounts (or the owner's) as staff members: work types and hourly cost, made off production only                                                                                                                                                                                                                                                           |
| `words`                                                                 | Every identifier's words in each locale                                                                                                                                                                                                                                                                                                                               |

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
5. `0005-work-type`: `work_type`, `work_type_task_type` (from the configuration) and `work_type_staff_member` (set in
   the Staff area): what staff make, apart from their Roles.
6. `0006-task-blocked`: `task_blocked_seen` (the open tasks seen blocked, so staff hear once each becomes ready).
7. `0007-message`: the outbox of what the flow tells people (`message`, for a client, referrer or staff member, of a
   job or none), sent after the change commits, once (`message_sent`), each failed attempt kept
   (`message_send_failed`).
8. `0008-refund-invoice`: `refund_invoice` (a refund's credit note).
9. `0009-item-type-material`: `item_type_material` (the materials an item type usually needs, in order, from the
   configuration's `itemTypes[].materials`) with the presences `item_type_material_required` and
   `item_type_material_stock_item` (the catalogue item's SKU, kept as text: the catalogue is staff's).

A lead's `lead_quoted.job_id` is the job–lead link (there is no `job_lead`).

**Search paths.** The platform's connections look in `platform, account, public` (`PLATFORM_SEARCH_PATH`). The
account system's functions name their tables without a schema, and both schemas have tables of the same names
(file-web-library's `file`, `file_png`…; account-web-library's own `file` tables), so account functions run through
`onAccountPath(database, work)`, which puts `account, public` first for the work, in the platform's transaction when
there is one, and back afterwards (in its own transaction, whose end puts it back: one statement besides the work's).

## API

Each export has its own entry point (`@sharadox/platform-web-library/<name>`), its types at `<name>/type`.

### Configuration

- **`platform-configuration`** (types) `PlatformConfiguration`, `PlatformRole`, `PlatformItemType`,
  `PlatformWarehouse`, `PlatformAddress`.
- **`platform-configuration-check`** `readPlatformConfigurationProblems(configuration)` → every problem in a
  sentence (`[]` when sound); `checkPlatformConfiguration(configuration)` throws them all at once.
- **`platform-configuration-example`** `EXAMPLE_PLATFORM_CONFIGURATION`.
- **`platform-action`** `PLATFORM_ACTIONS` (the 29 Actions and their ways, `AccountAction[]`; a fresh Authentication
  for `payment:delete`, `invoice:delete`, `referral:write`, `staff:write`, `staff-access:write`,
  `platform-setting:write`, `configuration:write`); `platformIndexRole(configuration)` (`<rolePrefix>-index`:
  `own-work` read and write, `own-referral` create and read, `PLATFORM_INDEX_ROLE_ACTIONS`) and
  `platformBanRole(configuration)` (`<rolePrefix>-ban`), as a Role's identifier is unique across every Application;
  `PLATFORM_EVERY_WAY` (every way of every Action: an administrator's `actions`) and `everyWayBut(left)` (all but
  some Actions, `"staff-access"`, or ways, `"payment:delete"`: a manager's). Besides each object's Action:
  `open-job` (read the jobs accepted and not yet complete, with their items and tasks: the workshop's view),
  `stock-arrival` (receive supplier orders' goods, and read the orders, prices hidden), `stock-use` (record a stock
  use one's own task needs), `staff-access` (link staff to Accounts) and `platform-setting` (technical settings),
  the last two system administration.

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
  for feature previews, which refuse to start while anything is pending (two statements, whatever the libraries).
- **`platform-database`** (types) `PlatformDatabase` (every library's tables and the platform's own),
  `PlatformOwnDatabase` and each table's row type.
- **`platform-server`** (type) `PlatformServer`: `database` (the platform's search path), `account` (the account
  system's server on the same database, used through `onAccountPath`), `configuration`, `files` (`fileStorage`,
  `branch`), `paymentProvider?`, `invoicingProvider`, `deliverInvoice?`, `siteAddress` (the platform's address on the
  branch), `email?` (`{ sender, from }`: email-web-library's sender and the site's `EMAIL_SENDER_ADDRESS`), `now?`.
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

### Operations and the API

One registry declares every operation once; the site's API route, server actions, `/openapi.json` and `/llms.txt`
all read it.

- **`platform-operation`** (types) `PlatformOperation` (`name`, `path` `/api/<object>/<verb>`, `methods`,
  `description`, `input` and `output` zod schemas, `access`, `prices`, `run({ database, input, context })`),
  `PlatformAccess` (`{ action, way, scope? }`: any one alternative allows the call), `PlatformScope` (`assigned`,
  `own` or `party-role`, with `apply(database, input, caller)` → the input to run with, narrowed to the caller's own,
  or null), `PlatformCaller` (`accountId`, `roleIds`), `PlatformRegistry` (`operations`, `byName`, `byPath`).
- **`platform-registry`** `createPlatformRegistry(server, { send?, readOptionalTaskKeys?, roleIds? })` → every
  domain library's operations (work with time and staff, stock, payment, invoice, referral, schedule, lead, reminder,
  party), built with the platform's flow (`createPlatformFlow`: accepting sends the requests due at acceptance, paying
  lets the work start, finishing the last task sends the request due before delivery, canceling cancels the open
  requests, commission and reminders; `send` the messages' seam) on the database each call runs on, and mapped to `PLATFORM_ACTIONS`: the object's Action in the operation's way, or as the
  plan's Permissions say: `own-work` for a client's own jobs, items, quotations (read, accept, decline), approvals
  (read, approve, reject), change orders, payment requests (read, checkout), payments, invoices and appointments (read,
  choose a slot); `own-referral` for a referrer's codes, commissions, payouts and summary; `assigned-task` for the
  tasks the caller works on (read, note, start, finish, hold, resume, put first) and their own time; `priority` for
  priorities, start dates, deadlines and assignees; `price` for prices and discounts; `report` for labor; parties by
  their roles (`client`, `supplier`, `referral` for referrers); `team` and `absence` under `staff`, `vehicle` under
  `appointment`, `reminder` under `job`; `invoice:delete` for credit notes and cancellations, `invoice:create` for
  sending; `assigned-task:write` also records a stock use (`stock-movement-create`, `kind: "use"`) of a material one
  of the caller's tasks needs (`stock-use:write`), and notes the open jobs and their tasks the workshop sees
  (`job-note-add`, `task-update` scoped by `openJob()`); `open-job:read` reads open jobs (`openJob()`: a job, item, label
  or task whose job is accepted and neither closed nor canceled; a job list must ask for one of `OPEN_JOB_STATES`);
  `stock-arrival` records arrivals and reads supplier orders (prices hidden without `price:read`); `staff-access`
  links staff to Accounts; `work-type-list` (`configuration:read`) and `staff-work-type-set` (`staff:write`) are the
  platform's own (`work-type-operation`). `feed-read` answers `{ feed, names, workTypeIds }` (`readPlatformFeed`, with
  `locale?`, `workTypeIds?`, `everyWorkType?`, `assigneeIds?`, `minimumPriority?`, `urgent?`). Every list
  answers `{ items, nextCursor }`. Throws when two operations share a name or a path.
- **`job-link-operation`** `createJobLinkOperations(options)`: one job's things the platform links, for staff and
  the job's client (`own-work`, scoped to the job): `job-payment-request-list` (`payment-request:read`; each request
  with its schedule step's `moment`), `job-payment-request-create` (staff's `payment-request:create`: a payment
  requested by hand for the job's client, `{ jobId, amount, dueDate }`, a draft linked to the job; `job-missing`),
  `job-invoice-list` (`invoice:read`), `job-appointment-list`
  (`appointment:read`; each appointment with the job's tasks it is for), `job-referral-code-read` (the code applied
  and the discount it gives, `{ code, discount }` or null: what the quotation page shows the client instead of the
  coupon field), and `job-referral-read` (`referral:read` only: the code, how it `arrived` (`link`, `coupon`,
  `manual`) and its commission, or null). Prices hidden without `price:read`, except to the client.
- **`configuration-operation`** `createConfigurationOperations(server)`, the platform's own configuration
  operations: `payment-schedule-read` (the steps in order with their row ids, `configuration:read`),
  `payment-schedule-update` (replaces them: shares adding up to 10000 basis points, each key and gate once, refused as
  `payment-schedule-share`, `-key-repeated`, `-gate-repeated`; a kept key keeps its row; marked edited, so preparing
  never overwrites them; `configuration:write`, with a fresh Authentication), `tax-rate-delete` (`{ identifier }`:
  deletes a tax rate, refused as `tax-rate-in-use` while it is the company's default or any row names it, an item
  type or an item's price, and as `tax-rate-unknown`; `configuration:write`, fresh; a rate the configuration in code
  still declares comes back at the next preparing) and `terms-version-list` (the recorded
  terms PDFs, oldest first, or one language's, `configuration:read`). `configuration-read` also answers `ids`
  (`readConfigurationIds` in **`configuration-id-read`**: each tax rate's, task type's and item type's id by
  identifier). **`test-owner-role-configuration`** `OWNER_ROLE_CONFIGURATION`: the example with the owner's
  `administrator`, `manager` and `manufacturer` Roles, for tests.
- **`file-operation`** `createFileOperations(server)`: files through file-web-library, each on a thing
  (**`file-thing`** `FILE_THINGS`: `job`, `item`, `task`, `approval`, `supplier-order`, `party` linked by their tables;
  `invoice` and `commission-payout` documents, unlinked, whose id goes to `invoice-record` or the payout):
  `file-upload-create` (a presigned address for the bytes; refused `upload-<reason>`), `file-upload-complete` (checked,
  stored, linked; `staffOnly` keeps it from the client), `file-list` (a thing's files), `file-read` (an address for 60
  seconds), `file-delete` (object first, then row; refused `file-kept` while something holds it, `file-storage` when
  the object stays) and `file-visibility-set`. Access goes by the thing's own Action (an invoice's document by
  `invoice:create`, a payout's by `referral:write`); the workshop reads open jobs' files and adds its assigned tasks'
  (`open-job`, `assigned-task`, through **`file-scope`**'s `openJobFile`, `assignedTaskFile`); a client reads the files
  of their own work not kept for staff (`own-work`, `ownWorkFile`) and uploads to their own jobs, their items and
  approvals, never tasks nor another client's (`own-work:write`, `ownWorkUpload`, checked when starting and when
  completing; never kept from them: `staffOnly` is dropped). Every upload, a client's too, passes file-web-library's
  `checkUpload` at completion, whatever the browser checked: the type from the bytes (and matching the declared type
  and the name's extension), the size, an image's dimensions (decoded), no polyglot, PDFs made safe. The limits are the
  plan's Files section (`PLATFORM_UPLOAD_LIMITS`), checked when starting and again when completing: images up to
  25 MiB and 12,000 px a side, PDFs up to 20 MiB (`upload-size`, `upload-dimensions`), at most 50 files per thing
  (`file-limit`, with `{ thing, maximum }`; counted again at completion under a lock on the thing's row, in the
  transaction that links the file, so two uploads completing at once never pass it together). SVG is refused for every thing (`upload-type`). No amounts.
- **`job-referral-operation`** `createJobReferralOperations(flow)`: `job-referral-set` (a referral code on a job
  before it is accepted: the client's typed coupon or remembered `link` on their own job through `own-work`, or staff's
  through `referral:write` or `job:write`, recorded as `coupon` when staff say so (a code the client gave them), else
  as `manual`; its discount added (none at zero), replacing the
  code before and its discount; a link never replaces a code already there, `job-referral-taken`; an open sent
  quotation sent again as a new version, its id answered; priced), `job-referral-delete` (taking it away before
  acceptance, its discount too; `job-referral-missing`) and `referral-code-request` (a referrer's Ask for a Code,
  `own-referral:create` for their own Party or `referral:create`: a code at once with `referral.selfService`, else a
  lead for staff, `source: "referral"`, message `referral-code-request`; `party-missing`). **`referral-arrival-scope`**
  `staffReferralArrival`, `clientReferralArrival`. The registry's `referral-code-check` takes `arrival` as optional,
  `coupon` unless told.
- **`item-order-status-operation`** `createItemOrderStatusOperations()`: `item-order-status-list` (`{ jobId }`: each
  item with the materials bought for it from suppliers, through `item_supplier_order_line` or its tasks'
  `task_material_line`, once each: the material's name, the quantity ordered and arrived, and `to-order`, `ordered`,
  `arrived` (in full) or `canceled`; never a cost or a supplier), for staff (`item:read`), the workshop's open jobs and
  the job's client (`own-work`). Refused `job-missing`.
- **`people-operation`** `createPeopleOperations(server, { send? })`: `party-choice-list` (accounts whose verified
  Emails match several clients, with their Name, Identifier, Emails and the clients; `client:read`),
  `party-choice-resolve` (staff choose: the account linked, the choice closed, `your-work-is-here` sent through
  **`party-link-announce`**'s `announceLinkedParty`; refused `party-choice-missing`, `party-choice-party-unknown`;
  `client:write`), `account-list` (the account with an exact Identifier or verified Email, never a partial match:
  id, Name, Identifier and its staff member; `staff-access:read`), `staff-role-list`, `staff-role-add` and
  `staff-role-remove` (an account's platform Roles among the configuration's, never the Index or Ban Role, given as
  the Application's owner; refused `role-unknown`, `account-missing`; `staff-access`, writing with a fresh
  Authentication). The registry's libraries now take `(options, server, flow)`.
- **`payment-link-operation`** `createPaymentLinkOperations(options)`: `payment-method-read` (the online methods a
  request's checkout offers now, for what it owes and its payer's kind: `{ owed, payerKind, methods }`;
  `payment-request:read` or the payer's `own-work`), `payment-invoice-list` (`payment_invoice` by `paymentId` or
  `invoiceId`; `payment:read` or `invoice:read`) and `payment-uninvoiced-list` (the payments no document covers yet,
  the latest first, at most `limit`; `payment:read`). Amounts hidden without `price:read`.
- **`report-operation`** `createReportOperations(options, locales, keyring)`, every one `report:read` with its amounts hidden
  without `price:read`: `job-history-read` (what happened to a job, newest first: every row its changes left, as
  `{ event, subjectId, at, by, byName }`, the event in the past tense, `by` the Application Account or null, `byName`
  who it was by name: the staff member's, else the Account's, through `author-read`'s `readAuthors(database, keyring, ids)`, which opens the encrypted Names with the account server's keyring), `report-profit-read`
  (a job's net without VAT against labor at hourly cost (`job-labor-read`) and materials at their supplier order line's
  cost, else the cheapest supplier's; `profit`, `marginBasisPoints`, and what has no cost counted apart), and CSV files
  as `{ fileName, contentType, text }` (`writeCsv`, headers in `locale` or the company's first language:
  `REPORT_WORDS`, Finance's words for the ledger): `report-time-export` (Staff Member, Minutes, Labor Minutes, Cost,
  Labor Cost, Uncosted Minutes, Currency: work-web-library's one rule, so its Labor Cost is what Profit per Job's
  Labor counts), `report-profit-export` (up to 100 jobs),
  `report-ledger-export` (the payments received in a span), `report-invoice-export` (the documents dated in a span,
  newest first, every state, with Finance's Download Documents columns: number, ATCUD, type, state, date, client,
  total, VAT, currency; `report:read`, priced). Being files, the exports can't hide their prices: a caller without
  `price:read` is refused them (403, the reason `may` gave). **`payment-reference`** `paymentReference(source)`.
- **`document-link-operation`** `createDocumentLinkOperations(options, server)`: the operations an email's link opens
  without signing in (`link: true` on the operation: no access alternatives, served without an Access, rate limited
  per address, `x-platform-access: ["link"]` and no security in OpenAPI): `document-link-read` (`{ link }` → the
  quotation, payment request, approval or appointment the token opens, as `{ type, subjectId, expiresAt, document }`)
  and `document-link-checkout-create` (`{ link, locale, successUrl, cancelUrl, method? }`: a checkout for the payment
  request it opens, returning only to the platform's own origin). The token, looked up by its SHA-256 while it hasn't
  expired, is the only authority, and it reaches only its one thing; they run as a system job (no actor). Refusals
  (`document-link-refusal`, `DocumentLinkRefusal`): `link-missing`, `return-address-invalid`. The rate limit's
  question has a null `accountId` and `accessId` for them.
- **`job-commission-adjust`** `adjustJobCommission(database, jobId, flow)`: after a refund, a referred job's
  commission follows the money that stayed, pending or already earned (referral-web-library's `adjustCommission`);
  one in a payout, paid or canceled stays as it is. The flow runs it on every `refund-succeeded`, for the jobs whose
  payment requests the refund gave back; staff can also run referral-web-library's `commission-adjust`
  (`referral:write`). **`job-commission-base`** `readJobCommissionBase(database, jobId, flow)`: what the commission is
  computed on, the job's net less the net share of its refunds (`updateJobCommission` uses it too).
- **`work-change-run`** `runWorkChange(database, flow, name, input, run)`: the operations in `WORK_CHANGES` (tasks
  started, finished, held, resumed, reopened, canceled or created, items created or canceled, approvals answered) run
  in one transaction with the job's progress read before (`readJobProgress`) and the flow's `onWorkChanged` after;
  `job-cancel` calls `onJobCanceled` after; anything else just runs.
- **`material-operation`** `createMaterialOperations(options)`, the platform's own operations on materials (links no
  domain library holds): `task-material-list` (a task's, an item's or a job's materials with `readTaskMaterials`'
  states and places, no costs: `task:read`, `assigned-task:read` for the caller's tasks, `open-job:read`),
  `task-material-add` (from stock, or bought on a supplier order line of the same stock item, which then names the
  item too) and `task-material-remove` (`task:write`), `item-reservation-list` (`stock:read`) and
  `item-reservation-create` (`stock:write`: `item_stock_reservation`; `stock-reservation-release` frees it),
  `item-supplier-line-list` (`supplier-order:read`, priced), `item-type-material-list` (`configuration:read`, at
  `/api/item-type/material-list`). The owner's manufacturer reads its tasks' and open jobs' materials and nothing more
  of stock. **`task-material-read`** `readTaskMaterials(database, taskIds)` → `TaskMaterial[]` (bought: its line's
  `pending`, `partly-arrived` or `arrived`, with the expected day; from stock: `in-stock`, or `short` when the free
  stock less other items' open reservations doesn't cover it), which `readOutsideBlockers` reads too.
  **`task-material-reserve`** `reserveTaskMaterials(database, stockItemIds, options.stock)`: what is there set aside
  (`item_stock_reservation`) for the items whose open tasks need it, the oldest need first, never more than is free;
  run on every arrival, so Reserved follows what arrived for a job (a job's own tasks have no item to reserve for).
- **`note-operation`** `createNoteOperations(keyring)`: `job-note-list` (a job's notes with their authors: `job:read`,
  `open-job:read`, never a client) and `task-note-list` (a task's, an item's tasks' or a job's tasks' notes with
  their authors, as `task-material-list`'s access); an author is the staff member's name, else the Account's Name, null
  for a system job. **`note-list`** `NoteList({ locale, notes, saving?, label? })` draws them ("Ana Teixeira · 4
  January 2027").
  **`item-type-material-write`** `writeItemTypeMaterials(database, itemTypes)` (by `preparePlatform`),
  **`item-type-material-read`** `readItemTypeMaterials(database, { itemTypeId? })` → `ItemTypeMaterial[]` (with the
  stock item of each SKU, case aside, once the catalogue has it), **`item-type-material-copy`**
  `copyItemTypeMaterials(database, taskIds)` → the new `task_material` ids (each new item's usual materials whose SKU
  the catalogue has, the item's quantity of each, taken from stock, on the item's first task; a material without a
  SKU or not in the catalogue yet is left out; an item whose tasks already have a material gets nothing; run by
  `onAccepted` and `onApplied`), **`stock-unit-read`** `readStockUnits(database,
stockItemIds)`.
- **`visit-operation`** `createVisitOperations(options, server)`, the platform's own scheduling of the work's visits
  (`task_appointment`): `task-visit-list` (`appointment:read`: the open visit tasks of open jobs, each titled "<task
  type> · <job number>" in `locale`, the company's first unless given, with its client's name, the day it can be done
  and its standing appointment: Schedule's To Schedule) and `task-appointment-create` (`appointment:create`: books a
  visit task's appointment through `appointment-create`, a time or slots, at the job's address unless another is
  given, once while it stands; refusals `task-missing`, `task-not-visit`, `task-appointment-exists`,
  `address-missing`; a job without an address takes its client's first, as `job-create` does too). **`platform-scope`**
  also exports `isOpenJob(database, jobId)`. **`client-address-read`** `readClientAddress(database, partyId)`: a
  client's first address, or null. **`open-moment-read`** `readOpenMoment(moment, closures, timeZone)`: the moment, or
  the start of the first day after the closures it falls in (`appointment-slot-suggest` starts there).
- **`job-address-operation`** `createJobAddressOperations()`: `job-address-add` (`job:write`: a typed address joins the
  job's client, or the same one already there is reused, and becomes the job's; refusals `job-missing`,
  `address-invalid`).
- **`caller-operation`** `createCallerOperations(options, server)`, the platform's own operations about who calls and
  what screens name: `staff-own-read` (the caller's own staff member from the trusted context, with its work types,
  or null: Start Timer; `assigned-task:read`, `staff:read` or `time-entry:read`), `task-type-list` (every task type
  with its words in `locale`, the company's first unless given, at `/api/task-type/list`; staff and clients alike) and
  `appointment-client-list` (the visits booked for a client's jobs' tasks through `task_appointment`, by start, within
  `from`/`to` when given: `appointment:read` for any client's or every one, `own-work:read` narrowed to the caller's
  Party). `task-list` also takes `own-work:read` with `ownJob()`: a client lists the tasks of their own job, by the
  job or one of its items.
- **`operation-path`** `operationPath(name)` (`payment-request-checkout-create` → `/api/payment-request/checkout-create`,
  the longest of `PLATFORM_OBJECTS` first), `operationMethods(name)` (`GET` and `POST` for reads and lists).
- **`operation-index`** `indexPlatformOperations(operations)` → a `PlatformRegistry`, refusing a duplicate name or path.
- **`platform-scope`** `ownParty(field, unless?)`, `ownThing(thing, field)`, `everyScope(...scopes)`,
  `assignedTask()`, `assignedMaterial()`, `ownStaffMember()`, `ownTimeEntry()`, `ownJob()` (the job named directly, by an item or by a task, is one of the caller's Parties'), `partyRole(role)`, `NO_PARTY_ID` (a client without a Party
  sees empty lists).
- **`caller-party-read`** `readCallerParties(database, accountId)` → the Party linked to the account
  (`party_account`), then the companies it speaks for. **`owner-read`** `readOwnerParties(database, thing, id)` → the
  Parties a job, quotation, approval, change order, payment request, payment, invoice, referral code (by id or text),
  commission, payout or appointment belongs to.
- **`price-redact`** `redactPrices(output)`: every `{ amount, currency }` and every `marginBasisPoints` null and every `discounts` emptied, for a
  caller without `price:read` (a client's own work keeps its prices).
- **`platform-operation-run`** `runPlatformOperation({ server, registry, access, name, input, ipAddress?, userAgent? })`
  → `PlatformAnswer` (`{ status: 200, result }` or `{ status, refused, detail? }`): parses the input, tries each
  alternative (`may` through `onAccountPath`, then its scope), fills the trusted `OperationContext` from the Access
  (Account, platform Roles, person; never the input), runs as the caller's Application Account (`asPlatformActor`,
  so `created_by` and `last_updated_by` name them), hides prices (a priced file, a CSV export, is refused instead).
  Times given as `Date` (a site's server action) are read as their ISO text (**`date-text-write`** `writeDateTexts`), as
  the API's JSON would carry them. Refusals: `operation` 404, `access` 401,
  `input`, `limit`, `cursor` 400, `action`, `authorization`, `prohibition`, `authentication`, `scope` 403, the
  libraries' own reasons 409 (with `detail`). Server actions call it with the session's Access.
- **`platform-api-answer`** `answerPlatformApi(request, { server, registry, cookieNames?, origins?, limit?,
maximumBytes? })`: `/api/<object>/<verb>`; the Access from `Authorization: Bearer` (an artificial-intelligence or
  Application Access of the platform) or the session cookie (the account site's sign-in, `cookieNames.access` tokens
  joined by dots, `cookieNames.current` the Access in use); a browser's change only from the platform's origin or
  `origins` (`origin` 403); `limit` is the rate limit's seam (seconds to wait → 429 with `retry-after`); `GET` reads
  the input from the query (text, else JSON; a repeated name is a list), `POST` from JSON (at most
  `MAXIMUM_REQUEST_BYTES`, 1 MiB); 405 with `allow` for a wrong method. Answers `{ result }` or `{ refused, detail? }`,
  never cached. **`platform-api-route`** `createPlatformApiRoute(server, options?)` → `{ GET, POST }` for
  `src/app/api/[...path]/route.ts`, the registry made once.
- **`platform-open-api`** `createPlatformOpenApi(registry, { title, version, description?, serverAddress? })` → the
  OpenAPI 3.1 document: every operation's `POST` (and `GET` with its query fields), `{ result }` with the output's
  schema, the refusals, `x-platform-access` and `x-platform-prices`, Bearer and session security.
  **`json-schema`** `jsonSchemaOf(schema, "input" | "output")` (zod's `z.toJSONSchema`, dates as `date-time`).
  **`access-describe`** `describeAccess(access)` → `own-work:read (own)`.
- **`platform-llms-text`** `createPlatformLlmsText(registry, { title, summary, serverAddress? })` → the site's
  `llms.txt`: how to call, then every operation under its object with its method, path, access and description.
- **`test-platform-server`** `createTestPlatformServer(configuration?)` → `{ platform, server, ownerAccountId,
applicationId, roleIds, createCaller(identifier, { roles?, type?, authorizations?, authenticatedAt? }), close }`:
  the account Application and its owner, then `preparePlatform` (the platform's sub-Application with its Actions and
  Roles, the work's configuration, warehouses and payment schedule, as on production), memory providers,
  and callers signed in (a person on the parent, or an agent's Access of the platform).

````ts
import { createPlatformApiRoute } from "@sharadox/platform-web-library/platform-api-route";
import { createPlatformOpenApi } from "@sharadox/platform-web-library/platform-open-api";

export const { GET, POST } = createPlatformApiRoute(server, { cookieNames: accessCookieNames(), limit });
const document = createPlatformOpenApi(registry, { title: "Luis Pires Decor Platform", version: "0.1.0" });
### Preparing, resetting and the scheduled runs

- **`platform-prepare`** `preparePlatform(server)` → `PlatformPrepared` (`applicationId`, `ownerAccountId`, `roleIds`
  by identifier with `<rolePrefix>-index`, `seeded`): the deploy step after the migrations, all or nothing,
  idempotent. It checks the configuration, sets the platform up in the account system (`setUpSubApplication` through
  `onAccountPath`: its Application under its parent, `PLATFORM_ACTIONS`, the Roles and its Index Role
  (`platformIndexRole`), its Ban Role `<rolePrefix>-ban`, the languages, `closed` as declared and, off `index`, the `previewAccounts`),
  gives the owner the `ownerRoles`, then writes the Role links, the work's configuration, the work types
  (`writeWorkTypes`), the warehouses, the vehicles (when declared) and the payment schedule, registers the optional
  emails as Communications (`registerPlatformCommunications`), and off `index` seeds once.
- **`preview-staff-seed`** `seedPreviewStaff(server)` → how many it made: off `index`, the configuration's
  `previewStaff` as staff members, each with the Name of the account whose Email it gives, linked to it, with its work
  types and its hourly cost from today; an account with a staff member already, or an Email no account has yet, is
  left. `seedPlatform` runs it every time (seeded or not), so `preparePlatform` and the test-data reset bring the
  team back.
- **`numbering-start-write`** `writeNumberingStart(database, configuration)`: a running count (`yearly: false`)
  carries on from the company's own (`quotation.continueFrom`: `{ quotation: 53 }` makes the next quotation 54),
  written once before the count starts, never moving it; `preparePlatform` and the reset run it.
- **`document-number-write`** `writeDocumentNumber(type, number, locale, style?)` → `"Orçamento 2027/1"`,
  `"Quotation 2027/1"` (`style` `name`, the default) or `"OR 2027/1"` (`code`, the same in every language), for
  `quotation` and `payment-request` (`DOCUMENT_NUMBER_TYPES`: each type's code and names);
  `writeDocumentFileName(…)` → `"Orçamento 2027-1.pdf"` (no slash in a file name). Numbers are stored bare
  (`2027/1`: `quotation.numbering.quotation` and `quotation.numbering.paymentRequest`, each work-web-library's
  `NumberFormat` `{ prefix: "", yearly: true, digits: 1, separator: "/" }`, one counter per type and year in the
  `sequence` table, restarting at 1 each year in the company's time zone, and emptied by the test-data reset), and
  every screen, PDF and attachment writes them through it in `quotation.numbering.style` (`PlatformScreen`'s
  `numberingStyle`). An invoice's number is its invoicing provider's (`FT 2027/1`, the code and series being the
  provider's, as SAF-T requires), or the one typed for a document recorded from elsewhere, shown as it is.
- **`work-type-configuration-write`** `writeWorkTypes(database, workTypes)`: the work types exactly the
  configuration's, each grouping exactly its task types; one left out goes with its staff members' links.
  **`work-type-operation`** `createWorkTypeOperations()`: `work-type-list` and `staff-work-type-set`.
  **`staff-work-type-read`** `readAccountWorkTypes(database, accountId)`: the work types of the account's staff
  member.
- **`platform-configuration-write`** `writePlatformConfiguration(database, configuration, roleIds)`: every row the
  configuration declares (the work's configuration with the item types' materials, the work types, the warehouses,
  the vehicles, the payment schedule, the running counts), as `preparePlatform` and `resetPlatform` write it.
- **`role-link-write`** `writeRoleLinks(database, roleIds)`; **`platform-work-configuration-write`**
  `writePlatformWorkConfiguration(database, configuration, roleIds)` (work-web-library's `writeWorkConfiguration`
  with staff's edits kept); **`warehouse-configuration-write`** `writeWarehouses(database, warehouses)`;
  **`vehicle-configuration-write`** `writeVehicles(database, vehicles)` (each by its plate, in capitals: made, renamed
  or brought back from retirement; one left out goes through schedule-web-library's `deleteVehicle`, deleted when no
  appointment booked it, else retired; a reset keeps the fleet);
  **`payment-schedule-write`** `writePaymentSchedule(database, steps)`, `PAYMENT_SCHEDULE_MOMENT_TABLES`,
  `PAYMENT_SCHEDULE_GATE_TABLES`. Each: a row staff edited (`configuration_edited`) is never overwritten or deleted;
  a row left out is deleted unless something uses it, then kept and retired (`configuration_retired`) until declared
  again.
- **`configuration-edited-read`** `readEditedRows(database, tableName)` → `Set` of ids;
  **`configuration-retired-write`** `writeRetiredRows(database, tableName, rowIds)`; **`unused-row-delete`**
  `deleteUnusedRows(database, table, { id? })` → whether the row (or every row) went, in a savepoint, false when a
  key keeps one.
- **`platform-seed`** `seedPlatform(server)` → whether it seeded: two clients (Ana Silva at
  `PLATFORM_SEED_CLIENT_EMAIL`, `administration+client@sharadox.com`, and a company), a referrer at
  `PLATFORM_SEED_REFERRER_EMAIL` with the code `RUICOSTA`, a draft job; once.
- **`platform-reset`** `resetPlatform(server)` → `{ reset: true, files }` or `{ reset: false, reason:
"branch-protected" | "file-storage" | "file-kept" }`: for testers on development, after `resetAccountSystem`. It
  refuses on `index`; deletes every row but `PLATFORM_CONFIGURATION_TABLES` and the migration records (the tables'
  own triggers off meanwhile), then every file the configuration doesn't keep (`removeFiles`: objects confirmed gone
  before their rows) and unfinished upload (object first), then puts the configuration back to the company's (staff's
  edits and retirements forgotten, `writePlatformConfiguration` again: a tax rate, item type, task type, warehouse…
  added since is gone, one changed has its configured values), then unused addresses, then seeds again.
- **`platform-maintenance`** `runPlatformMaintenance(server)` → `{ addresses, providerEvents, uploads, orphanFiles,
documentLinks }`: the daily run (`deleteUnusedAddresses`, `sweepProviderEvents`, `sweepUploads`,
  `sweepOrphanFiles`, expired `document_link` rows).
- **`platform-hourly`** `runPlatformHourly(server, { send, message? })` → `{ expiredQuotations, invoices: { issued,
  failed }, reminders, readyTasks, messages: { sent, failed } }`: the hourly run (`expireQuotations`,
  `retryDraftInvoices`, `sendDueReminders` with the platform's rules and the configuration's quiet time); with
  `message`, `quotation-expired` to each client whose quotation expired and `task-ready` for the tasks that became
  ready since the last look (`tellReadyTasks`); last, the outbox (`deliverPlatformMessages` with `retry`).
- **`platform-reminder-rule`** `createPlatformReminderRules(server, send)` → the `ReminderRule`s by identifier
  (`PLATFORM_REMINDER_IDENTIFIERS`: `quotation-follow-up`, `quotation-expiring`, `approval-reminder`,
  `appointment-reminder`, `review-request`, `payment-reminder`), each checking its subject still needs it before
  `send` (type `PlatformReminderSend`, the platform's emails).

### Accounts

- **`account-party-link`** `linkAccountParty(server, accountId, { send? })` → party-web-library's `PartySignInLink`:
  on a signed-in account's requests until it has its client; linked, the Communication
  `YOUR_WORK_IS_HERE_COMMUNICATION` (`your-work-is-here`, and its email with `send`); several matches, a
  `party_choice` for staff (once while open), and with `send` the staff Communication `party-link-ambiguous`.
- **`platform-export-contribution`** `platformExportContribution(server)` → an `AccountExportContribution` for
  `exportAccount`: `PlatformExport` (the account's party, jobs, quotations, payment requests, payments, invoices,
  referral codes and the files it may read, without storage keys).
- **`platform-actor`** `asPlatformActor(database, { accountId, applicationId }, work)`: `work` in a transaction acting
  as the account's Application Account (account-web-library's `asActor` sets `account.actor` and `platform.actor`
  together), on the platform's path.
- **`platform-application-read`** `readPlatformApplicationId(server)`.

```ts
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { runPlatformHourly } from "@sharadox/platform-web-library/platform-hourly";

await preparePlatform(server); // after migratePlatform, on every deploy
const send = createPlatformReminderSend();
await runPlatformHourly(server, { send, message: createPlatformMessageSend() }); // GET /api/reminder/send
````

### Flow

The platform's state machine across the libraries (the plan's States, Feed and Money). Every hook runs in the
change's own transaction (the libraries pass it), so a throw undoes the change.

- **`platform-hooks`** `createPlatformHooks(server, { send?, readOptionalTaskKeys?, roleIds? })` → `PlatformHooks`, for
  `createPlatformOptions(server, { hooks })`.
- **`platform-flow`** `createPlatformFlow(server, input?)` → `PlatformFlow` (`server`, `options` with the hooks plugged
  in, `hooks`, `send`, `readOptionalTaskKeys`); type `PlatformFlowInput`. **`flow-hooks`** `createFlowHooks(flow)` and
  `PLATFORM_REMINDERS` (`payment-reminder`, `appointment-reminder`, the quotation's `quotation-follow-up` and
  `quotation-expiring`). What each hook does:
  - `onAccepted`: the item types' usual materials on the new items' tasks (`copyItemTypeMaterials`), the optional job
    tasks `readOptionalTaskKeys` chooses, the quotation's reminders canceled, the
    payment schedule (`createJobPaymentSchedule`: the deposit sent), the commission (`createJobCommission`),
    `quotation-accepted` to the client and `job-accepted` to staff;
  - `onApplied` (a change order): the added items' usual materials (`copyItemTypeMaterials` on `createdTaskIds`),
    `adjustJobPayments` with the change order's difference, `updateJobCommission`,
    `advanceJob`;
  - `onPaymentEvent`: `payment-request-sent` says `payment-requested`, plans the reminders (`reminders.paymentDays`
    after the due day, at the working day's start, moved out of the quiet time) and, with `invoicing.issueOn`
    `request`, plans the invoice (`planRequestInvoice`); `payment-request-paid` cancels the reminders, plans the
    invoice-receipts with `issueOn` `payment` (`planPaymentInvoices`) and advances the job (gates open by themselves:
    `readOutsideBlockers` reads the requests); `payment-request-canceled` cancels the reminders;
    `payment-recorded` says `payment-received`, `refund-succeeded` plans its credit note (`planRefundCreditNote`) and
    says `refund-sent`, `dispute-created` `dispute-opened`
    to staff (the Roles recording payments, `payment:create`);
  - `onScheduleEvent`: `appointment-offered` (slots offered), `slot-chosen` to staff, `appointment-confirmed` with the
    reminder `reminders.appointmentHoursBefore` before (planned again when a confirmed visit changes; canceled when it
    moves, is canceled or done);
  - `onReferralEvent`: `referral-code-created`, `commission-earned` and `commission-paid` (a payout paid) to the
    referrer; `onInvoiceEvent`: `invoice-failed` to staff (the Roles making invoices, `invoice:create`) on a
    document's first failure only, never at each hourly retry; with a provider that can't issue (records-only), each
    document planned (invoice-receipts, request invoices, credit notes) says `invoice-queued` instead, once: "Invoice
    To Record", to make in the company's invoicing program and record in To Invoice (the drafts are never sent to
    the provider: `issueMessageDocuments` and the hourly retry try nothing);
    `onStockEvent`: an arrival sets what arrived aside for the tasks that need it (`reserveTaskMaterials`) and says
    `material-arrived` to staff;
  - `readOutsideBlockers`, `readOutsideDates`, `readWorkers` (below);
  - `onWorkChanged(transaction, { jobId, before? })`: the platform's operations call it after a task or job change
    (the work library has no events of its own), with `readJobProgress` read before: `advanceJob`;
  - `onJobCanceled(transaction, { jobId, reason })`: after work's `cancelJob`, `cancelJobFlow`.
- **`platform-message`** (types) `PlatformMessage` (`identifier`, `audience` `client` | `referrer` | `staff`,
  `subjectId`, `jobId`), `PlatformMessageIdentifier`, `PlatformMessageSend`: the seam the emails and Communications
  plug into; the flow only names what happened.
- **`job-payment-schedule-create`** `createJobPaymentSchedule(transaction, jobId, flow)` → request ids: each step's
  share of the job's total (`calculateJobTotals`), linked by `job_payment_request`, those at acceptance sent (due
  today), the others drafts due on the first open day after today (`readOpenMoment`, skipping `scheduling.closures`);
  nothing for a job with requests, a zero total or no schedule. A refund never reopens a request nor blocks again the
  work its payment opened (payment-web-library's `refunded`).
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
  after the commit: by the outbox, before the email that attaches them (`issueMessageDocuments`), or by
  invoice-web-library's `retryDraftInvoices` (the hourly job).
- **`refund-credit-note-plan`** `planRefundCreditNote(transaction, { refundId }, flow)`: a refund that succeeded
  credits its payment's issued invoice-receipt for the refund's amount (the job's lines in proportion, the refund's
  reason), linked by `refund_invoice` (migration `0008-refund-invoice`) and `job_invoice`; nothing when the
  invoice-receipt isn't issued yet (staff make that credit note) or the invoice library refuses it.
- **`outside-blocker-read`** `readOutsideBlockers(database, taskIds, flow)`: materials (a bought line not fully
  arrived, with its expected day; stock short of the quantity after other items' reservations), payment gates (an
  unpaid start request blocks every item task; a delivery one the task types with `gate: "delivery"`), visits without
  a confirmed appointment. **`outside-date-read`** `readOutsideDates(database, taskIds, server)`: each task's
  appointment day. **`worker-read`** `readPlatformWorkers(database)`: the accounts with platform Roles, those Roles
  and their absences. **`task-job-read`** `readTaskPlaces(database, taskIds)` (`jobId`, `itemId`, `taskTypeId`).
- **`platform-feed-read`** `readPlatformFeed(server, context, { filter?, locale?, workTypeIds?, everyWorkType?,
assigneeIds?, minimumPriority?, urgent? })` → `{ feed, names, workTypeIds }`: work's `readFeed` with the platform's
  blockers and dates, narrowed by work type (by default the caller's own staff member's, keeping the tasks assigned
  to them; `everyWorkType` for all; none of their own: no narrowing), assignee, priority and urgency, and `FeedView`'s
  names (task types and work types from `words` (`platform.task_type.<identifier>`,
  `platform.work_type.<identifier>`), items' descriptions); `caller-missing` without an Account in the context.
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

### Screens

The page bodies the site's thin routes call, in English and Portuguese, built from interface-web-library's pieces
and the domain libraries' screens, following the Applications rules (areas across the top, one page per area with a
sticky side menu, a `Suspense` per section with its real card as fallback, changes shown at once with a loader and a
notification). Every read and every change goes through the registry with the session's Access, exactly as the API
does, so the screens follow whatever the configuration's Roles allow.

- **`platform-words`** `PLATFORM_WORDS` (areas, sections, the platform's refusals), `say(text, locale)`,
  `explainPlatformRefusal(refusal, locale)` (the platform's reasons, then every domain library's, then
  **`refusal-words`** `REFUSAL_WORDS`: every code the libraries throw that their own words lack; a test lists them from
  the libraries' code), `isPlatformLocale`;
  type `PlatformLocale` (`en`, `pt`).
- **`refusal-place`** `placeRefusal(locale, { field: [reason or words…] })`: an editing panel's `refusalField`, so a
  refusal shows on the field it is about (once, with the notification), anything else under the form.
- **`field-refusal`** `<FieldRefusal error id? />`: a refusal said under a field without an error of its own (a select,
  a group of checkboxes).
- **`platform-area`** `PLATFORM_AREAS` (each area's segment and the ways that let an account read it, any one
  enough; Your Work and Your Referrals only for an account linked to a Party), `platformAreas({ locale, allowed,
sections? })` → the menu's links in order (each with its `description`, `PLATFORM_WORDS.areaText`, shown under the
  area's title), `platformAreaOfPath(path)` (`/en/job/12` → `job`, `/en/quotation/…` →
  `work`), `firstPlatformArea(…)` (where `/<locale>` answers 307 to; undefined: the signed-out explanation).
- **`platform-area-read`** `readPlatformAreaKeys(server, access, memory?)` → the areas the Access may read (the account
  system's `may`; with the page's `PlatformCallMemory`, the page asks none of them again); **`platform-way-read`**
  `readPlatformWays(server, access, ways, memory?)` → `{ "job:create": true, … }` (a way that only waits for a fresh
  Authentication counts: the server then asks to confirm it's you), every way asked together (the account system's
  `mayEach`: a few statements however many; an optional `PlatformCallMemory` shares the answers with the page's reads).
- **`platform-call-memory`** `createPlatformCallMemory()` → `PlatformCallMemory`: one page's answers from the account
  system (who calls, and each Action and way asked), so a page's reads and ways ask each once
  (`createPlatformScreen` makes one per screen; `runPlatformOperation`'s `memory`). **`platform-way-ask`**
  `askPlatformWay(server, access, action, way, memory?)`: the account system's `may`, remembered in the memory.
- **`platform-screen`** `createPlatformScreen({ server, registry, access, locale, perform, memory? })` → `PlatformScreen`
  (`memory`: the request's, when its menu shares it; else its own)
  (`locale`, `read(name, input)` through the registry, rejecting with `PlatformScreenRefusal`; `perform`, the
  site's server action; the configuration's `words` in the locale, and `allWords` in every locale; `numberingStyle`,
  the configuration's `quotation.numbering.style` (`name` unless told); `may(action, way)`; `mayRead(name)`, whether
  any of the operation's access alternatives in the registry is one of the account's ways (scopes aside);
  `linkedClient()`, whether the account is linked to a Party with the role client, read once per page: the home's
  client blocks need it), and `performPlatformOperation(call)` → `{ result }` or `{ reason }`, the body of the site's
  one server action.
- **Every page asks only what its Role may read.** A read the account may not do is refused by the server, and a
  refused promise sent with the page is an error the browser gets and the server logs on every visit
  (`PlatformScreenRefusal`), so a page reads a part only when the account may see it, and a hidden part holds an empty
  value: **`reached-read`** `readReached(screen, name, input, empty)` (asks only when `screen.mayRead(name)`; a screen
  without `mayRead`, a fixture's, reads) and **`allowed-read`** `readAllowed(allowed, read, empty)` (asks only when
  `allowed`, a boolean or its Promise, says so), both marking an allowed read's refusal handled for its section. A
  unit test draws every page for every kind of account (`administrator`, `manager`, office staff, `manufacturer`, a
  client, staff who is a client too, and an account without a Role) on a strict screen that refuses what the registry
  would, and fails on any refused read or rejected promise; another hydrates every page drawn on a UTC server in a
  Singapore browser and fails on any mismatch (dates and times are written on the company's clock, `timeZone`; the
  running timer's time only once in the browser).
- **`platform-screen-answer`** (safe in the browser) `toScreenAnswer(answer)` (what the domain libraries' screens
  take), `isRefusal`, `resultOf`; types `PlatformScreenAnswer`, `PlatformPerform`.
- **`platform-shell`** `PlatformShell({ locale, areas, top?, search?, suggestions?, children })`: in the site's
  layout, a side menu of the account's areas in groups (interface-web-library's `SideMenu`: Work, Clients, Company,
  Your Space; `platformAreaGroups`), foldable to its icons (each named in a tip; remembered on the browser), with the
  search above it (`CommandSearch`, Ctrl+K or ⌘K: `search` is the site's server action calling `searchPlatform`,
  `suggestions` the actions offered before typing). While the site's phone menu shows, the menu and the search go into
  it, full width (`phone-menu-read`'s `usePhoneMenu` finds menu-web-library's toggle, `[data-menu-toggle]`, and the
  open menu's slot, `[data-menu-slot]`). An account without any area gets no menu at all (no empty frame, no line).
  The open area's page has its sections' menu gliding to them and marking the one read (`top` holds the timer bar):
  at the end of the page from 1360 px, across its top below. The area's sections show on its own page
  (`/<locale>/<area>`) only; a client's job page (`/<locale>/work/<id>`) lists `WORK_JOB_SECTIONS`, those the page
  drew; a job's and an item's pages and Home keep their own main heading (no area heading over it). Every
  other area's heading has its description under it (the area's `description`), above its sections and their menu.
- **`platform-search`** `searchPlatform(screen, query)` → the search's groups: the actions the account may do whose
  words match (`PLATFORM_SEARCH_ACTIONS`), jobs by number or title (`job-list`, with their client), clients and
  suppliers (`party-list`), leads (`lead-list`), materials (`stock-item-list`) and documents by number
  (`payment-request-list`; quotations, `quotation-list`, the newest version, to the job's Money tab), up to 5 of each, every read with the session's Access (a refused one finds nothing);
  `platformSearchSuggestions(screen)` → the actions alone, before anything is typed.
- **`platform-area`** also `PLATFORM_AREA_GROUPS` and `platformAreaGroups(areas, locale)`: the side menu's groups in
  the reader's language, Home first in the first one with an area (a client's Your Space), empty groups left out.
  **`platform-section`** `PlatformSection({ id, title, description, action?, fallback?, loading, unavailable, … })`:
  one section of a page, drawn by interface-web-library's `Section` (its Add or primary action, `action` or a
  `SectionAction` from inside its content, in the heading's row; full width under the line on a phone), its own `Suspense` and a boundary saying when its data couldn't be read. No screen hands a fallback a
  promise that never settles (the server's HTML stream would never end): a fallback waits on the section's own data.
  `untitled`: content that is its own titled section (no region around it). Every section says what it is
  (`description` is required, `null` only with `hideTitle` or `untitled`), and every page's sections list carries
  each section's `text` beside its `label`; a unit test runs interface-web-library's `checkHeadingDescriptions` over
  the source, so no titled card or section goes without one. A stored file's link (`/file/…`) never
  prefetches: file-web-library's `FileLink` (`@sharadox/file-web-library/file-link`, for `Button`'s `link`) and
  `isFileAddress(href)` (`@sharadox/file-web-library/file-address`).

```ts
// src/app/action/platform.ts
"use server";
export async function perform(name: string, input?: unknown) {
  return performPlatformOperation({ server, registry, access: await readSessionAccess(), name, input });
}
// src/app/[locale]/(platform)/layout.tsx
const allowed = await readPlatformAreaKeys(server, access);
<PlatformShell locale={locale} areas={platformAreas({ locale, allowed })}>{children}</PlatformShell>;
```

**Visual tests.** Every screen has a fixture (`source/<screen>/test-fixture/index.tsx`, its data from
`createFixtureScreen` in `source/test-fixture/screen-fixture`) and an `end-to-end-test.ts` calling
`checkScreenLook(screen, { path })`: both looks (plain and a dark, gold one), on a desktop, a phone and at 320 px,
failing when anything reaches past the screen sideways, compared with the kept screenshots in `snapshot/`. A screen
whose buttons open dialogs also calls `checkDialogsFit(screen, buttons, { path })` (`visual-harness/dialog-check`):
each dialog, in both looks at 1280 and 320 px, must not reach past its own width.
`pnpm visual:start` serves the fixtures (`/?screen=<folder>&theme=plain|decorated&path=/en/feed`) with Vite;
`pnpm test:end-to-end` runs Playwright against them, one worker unless `PLAYWRIGHT_WORKERS` says more
(`--update-snapshots` keeps new screenshots).

#### Feed and Scan

The person's home feed and the phone scanner, made for the phone first, and the task pieces other areas share.
Everything is Action-driven: what shows follows `screen.may`, and the server refuses the rest.

- **`feed-page`** `FeedPage({ screen, filter, staffMemberId? })`, `/<locale>/feed`, and `FEED_SECTIONS` (Now, Next,
  On Hold, Assigned to Others): the work library's `FeedView` with its names from `feed-read`, under a filter bar.
  Reads `feed-read` (with every filter it takes), `work-type-list` and `staff-list` (the work type and people chips;
  refused, the feed's own work types and no people), `party-read` (`readFeedClientNames`, the clients' chips), `task-material-list` (`readFeedMaterials`: each task's materials under it, one read per job), `task-note-list`
  (**`feed-note-read`** `readFeedNotes`: each task's notes with their authors under it, where More's Add Note shows),
  `time-entry-running-read`; does `task-start`, `task-finish`, `task-hold`, `task-resume`, `task-first-put` (offered
  only with `priority:write`), `task-update` (More's Add Note, `{ taskId, note }`, offered only with `task:write` or
  `assigned-task:write`: `FeedBoard`'s `mayNote`) and `time-entry-start` (only with
  `staffMemberId`: no operation answers the caller's own staff member yet). It says which work types the feed shows
  (`workTypeIds`: the person's own by default). **`feed-board`** `FeedBoard` and `FeedBoardFallback({ locale, feed })` are its browser
  half (the fallback waits on the page's own `feed-read`).
- **Filters**, kept in the address: **`feed-filter-read`** `readFeedFilter(searchParams)` and `EMPTY_FEED_FILTER`,
  **`feed-filter-write`** `writeFeedFilter(filter)` (`work-type` or `every-work-type=true`, `task-type`, `job`,
  `client`, `deadline-start`, `deadline-end`, `person` (Account ids), `urgent=true`, `priority=higher|lower`),
  **`feed-filter-apply`** `operationFeedInput(filter, locale)` (`feed-read`'s input: work types, task types, jobs,
  clients, `assigneeIds`, `urgent`, `minimumPriority`; never Roles) and `applyFeedFilter(feed, filter)` (what the
  operation lacks: the deadline range and Lower Priority); type `FeedFilterValue` in `feed-filter/type`.
- **`timer-bar`** `TimerBar({ locale, timer, perform, jobHref?, now? })`, for `PlatformShell`'s `top`: the running
  timer's task, item and job, ticking, Stop Timer (`time-entry-stop`); nothing when none runs.
  **`running-timer-read`** `readRunningTimer(screen)` gives its `timer`; **`timer-announce`** `announceTimer(timer)`
  shows a timer started or stopped elsewhere on the page at once.
- **Shared pieces** (no state, safe on the server): **`task-card`** `TaskCard({ locale, id, name, state, job?,
client?, item?, photo?, deadline?, urgent?, priority?, audience?, blockers?, materials?, actions? })`;
  **`task-strip`** `TaskStrip({ locale, tasks, currentId?, label? })` and `arrangeTaskStrip(tasks)` (columns by
  dependency, left to right; sideways in its own scroll on a phone, wrapped onto more rows on a desktop, never cut
  off at the right); **`blocker-list`** `BlockerList({ locale, audience, blockers })` and
  `describeBlocker(blocker, audience, locale)` ("Waiting for Linen From the Supplier", "Waiting for Your Approval");
  **`material-location`** `MaterialLocation({ locale, name, state, quantity?, expectedOn?, warehouse?, code?, href? })`
  with **`storage-location-path`** `storageLocationPath(locale, labelCode)` (`/<locale>/stock/location/<label code>`,
  the "Show on Map of Shelves" link).
- **`scan-page`** `ScanPage({ screen })`, `/<locale>/scan`, and `SCAN_SECTIONS`: qr-code-web-library's scanner and its
  typed code (**`scan-camera`** `ScanCamera`), opening **`scan-result-path`** `scanResultPath(locale, code)`;
  **`scan-code-read`** `readScanCode(text)` (a label's address or a typed code).
- **`scan-result-page`** `ScanResultPage({ screen, code })`, `/<locale>/s/<code>`: **`scan-target-read`**
  `readScanTarget(screen, code)` (`item-label-read`, else `storage-location-read` by label code); a scanned item shows
  the person's open tasks of it with Start and Finish and its `TaskStrip` (`feed-read`, `task-list`); a scanned
  location opens its page (**`scan-result`** `ScanResult`, its browser half). Words: **`feed-words`** `FEED_WORDS`,
  `fillText`.

```tsx
// src/app/[locale]/(platform)/feed/page.tsx
<FeedPage screen={screen} filter={readFeedFilter(await searchParams)} />;
// src/app/[locale]/(platform)/layout.tsx
<PlatformShell top={<TimerBar locale={locale} timer={readRunningTimer(screen)} perform={perform} jobHref={`/${locale}/job/`} />} …>
```

#### Stock and Schedule

Each page body takes the screen (`PlatformScreen`) and plain values from the route; each section shows only to the
accounts its ways allow (`STOCK_ACCESS`, `SCHEDULE_ACCESS`, read with `readScreenWays`, shown with `MayShow`), and
reads only then.

- **`stock-page`** `StockPage({ screen, currency? })` at `/<locale>/stock`: Items (`StockItemView`, with each item's
  Supplier, reference and unit cost on Add and Edit), Supplier Orders (`SupplierOrderView`: To Order, `ToOrderList` by
  supplier with Create Draft Order, then the orders with New Supplier Order, Edit on drafts, Place Order, Record
  Arrival and Cancel Order; every change reads the page again, `stockHandlers(perform, onDone)`), Arrivals
  (`ArrivalView`: the order, then `ArrivalForm` with the shelf scanned or chosen; for whoever receives goods), and
  Warehouses and Locations (`WarehouseView`, Print Labels). `STOCK_SECTIONS` and `STOCK_AREA_WORDS` in
  `stock-area-words`; `warehouseLabelPath` in `warehouse-label-path` (locations use `storageLocationPath`).
- **`location-page`** `LocationPage({ screen, labelCode })` at `/<locale>/stock/location/<label code>` (what a QR label
  opens): `LocationView`, what is there and Move Here for `stock:write`.
- **`warehouse-label-page`** `WarehouseLabelPage({ screen, warehouseId })` at `/<locale>/stock/label/<warehouse id>`:
  `LabelView`, stock-web-library's `LabelSheet`.
- **`schedule-page`** `SchedulePage({ screen, timeZone, scheduling, today? })` at `/<locale>/schedule`: Calendar
  (`AppointmentCalendarView`, each month read as it is shown, a visit chosen opens its card), To Schedule
  (`ToScheduleList`, from `task-visit-list`), Teams (`TeamView`), Vehicles (`VehicleView`), Absences (`AbsenceView`).
  `SCHEDULE_SECTIONS` and `SCHEDULE_AREA_WORDS` in `schedule-area-words`.
- **`visit-book-action`** `VisitBookAction({ locale, timeZone, taskId, durationMinutes, slotsOffered, perform })`: Offer
  Slots (filled from `appointment-slot-suggest`, the client chooses) and Set Time for a visit task with no appointment
  yet (To Schedule's "No Visit Yet"), each in a dialog with schedule-web-library's form, through
  `task-appointment-create`; a notification for each result, the refusal in words.
- **`appointment-card`** `AppointmentCard({ mode, locale, timeZone, appointmentId, appointment, title, durationMinutes,
slotsOffered, perform, mayWrite?, address?, names? })`, shared: `staff` (Confirm, Mark Done, Offer Slots, Set Time,
  Cancel Visit for `appointment:write`) or `client` (pick an offered time).
- Helpers: `stockHandlers(perform)`, `scheduleHandlers(perform)`, `appointmentHandlers(perform, id, appointment)` (the
  domain screens' callbacks bound to their operations), `toOrderLines(items)`, `scheduleResources(…)`,
  `calendarWindow(date)` (its `from` and `to` as ISO text, as `appointment-list` takes them), `configurationWord(words, kind)`, `platformActionWords(locale)`, `handled(promise)`, `readAllowed(allowed, read, empty)`, `readReached(screen, name, input, empty)`.

```tsx
// src/app/[locale]/(platform)/stock/page.tsx
<StockPage screen={screen} />
// src/app/[locale]/(platform)/schedule/page.tsx
<SchedulePage screen={screen} timeZone={configuration.company.timeZone} scheduling={configuration.scheduling} />
```

#### Finance

- **`finance-page`** `FinancePage({ screen, currency, today, timeZone? })` (`/<locale>/finance`; `timeZone`, the company's, `UTC` unless told: the payments' days on its clock, so the page hydrates as drawn; the same for `PaymentLedger` and `ClientPaymentView`) and `FINANCE_SECTIONS`: Owed
  (`payment-request-list` overdue, partly paid and sent, each a staff `PaymentRequestCard`), Received
  (`payment-list` in payment-web-library's `PaymentSection`: Record Payment for a payer chosen among the open
  requests' payers, on a chosen request or Oldest Open First (that payer's open requests, due first first), every
  method; a refusal reverts the row with an error notification; Refund, whose fresh-Authentication refusal opens
  Confirm It's You, **`identity-confirm`** `useIdentityConfirm(locale)` → `{ dialog, confirming(run) }`: the account
  site's own confirmation, `/<locale>/authentication?confirm` at `accountSiteAddress(origin)` (the host's `application`, or older `platform`, label becomes `account`), in a new tab, then Try
  Again runs it once more; Cancel shows the platform's words; each payment's request named "number · payer", also
  once no longer open), To Invoice (draft documents waiting for the invoicing program; a records-only company's drafts
  each with Record, **`draft-invoice-record`** `DraftInvoiceRecord({ locale, perform, currency, today, invoices, names,
allowed })`: invoice-web-library's `InvoiceRecordForm` in a dialog, the PDF uploaded as an invoice's document,
  recorded through `invoice-record` with `draftInvoiceId`; before the PDF is there, Save Draft keeps the figures typed
  through `invoice-draft-save` (`invoice:create`), and the draft's `recordedDraft` fills the form again), Invoices (`invoice-list` in invoice-web-library's `InvoiceTable`, paged, numbers opening the
  PDF at `/file/<id>.pdf`), Refunds and Disputes, and Exports (a month, the current one on the company's clock by
  default: its SAF-T through `invoice-saft-export`, a provider without it saying the SAF-T comes from the company's
  invoicing program; and its documents and payments as CSV, read page by page). Ways: `payment-request:write|delete`, `payment:create|delete|read`,
  `invoice:read|create`.
- **`payment-request-card`** `PaymentRequestCard({ locale, request?, perform, mode, title?, allowed?, methods?,
returnAddress?, navigate? })` (without `request`, the card's skeletons), shared with the job page and the client's pages: `staff` shows Mark Sent and Cancel
  Request as `allowed` says; `client` shows Pay per method (card unless `methods` is given: no operation reads the
  methods offered yet), making a checkout that comes back to the page. A request whose amounts are null (no
  `price:read`) shows no amount at all.
- Helpers: `explainScreenAnswer(answer, locale, known)` (a refusal a domain screen doesn't know comes in the
  platform's words), `readPartyNames(screen, ids)`, `handleRejection(promise)`, `writeCsv(rows)`.
- Not yet: the To Invoice list of payments without a document waits for a read of `payment_invoice`.

#### Reports

- **`report-page`** `ReportPage({ screen, currency, today })` (`/<locale>/report`, the area `report`, read with
  `report:read`) and `REPORT_SECTIONS` (`profit`, `export`): Profit per Job (the latest 25 jobs of `job-list`, each
  one's `report-profit-read` in `ReportProfitTable`) and Exports (`ReportExport`). Every read goes through the
  registry and streams into its own section; without `price:read` the amounts show as nothing and the exports give
  way to why (`screen.may("report", "read")` and `screen.may("price", "read")`).
- **`report-profit-table`** `ReportProfitTable({ locale, currency, profits? })`: each job (number and title, a link to
  `/<locale>/job/<id>`, Missing Costs when minutes or materials have no cost yet), its price without VAT, materials,
  labor (with its time), profit and margin, sortable, and the total profit; null amounts show as nothing (and no
  margin or total), with a line saying why; skeleton rows without `profits`; the most profit first, its sort select
  saying so. Type `ReportProfit`.
- **`table-sort`** `useTableSort(rows, columns, first)` → `{ rows, sort, onSortChange }`: a `DataTable` that starts in
  an order (the jobs by deadline, time entries by start, profits by profit), sorted by the column's `compare`, so its
  phone sort select shows that order rather than "Sort By".
- **`report-export`** `ReportExport({ locale, perform, today, jobIds, allowed, save? })`: a month (the last 24, the
  one before today's chosen), Download Time per Person, Download Payments and Download Documents (`report-time-export`,
  `report-ledger-export`, `report-invoice-export` for the month) and Download Profit (`report-profit-export` for
  `jobIds`, disabled without any), each saved under the server's file name in the reader's language; `allowed` false
  shows only why.
- Helpers: **`month-option`** `monthBefore(today, months)`, `monthWords(month, locale)`, `monthSpan(month)` →
  `{ from, to }`, `monthOptions(today, count, locale)` (shared with Finance's exports); **`file-download`**
  `downloadFile(fileName, text)` (a CSV saved in the browser). Words: `REPORT_WORDS` (`report-words`).

```tsx
// src/app/[locale]/(platform)/report/page.tsx
<ReportPage screen={screen} currency="EUR" today={readPlatformToday(server)} />
// the menu: platformAreas({ locale, allowed, sections: { report: REPORT_SECTIONS.map(…) } })
```

#### Referrals

- **`referral-page`** `ReferralPage({ screen, currency, today, linkHome, defaults?, payoutKinds? })` and
  `REFERRAL_SECTIONS`: Codes (Add Code for a referrer from `party-list`, Edit, Disable, Enable), Commissions (earned,
  then not yet earned; Pay Selected, Cancel) and Payouts (cash with the document and the tax withheld, or credit;
  Mark Paid, Delete Payout), as `referral:create|write|delete` allow.
- **`your-referral-page`** `YourReferralPage({ screen, referrerPartyId, linkHome })` and `YOUR_REFERRAL_SECTIONS`:
  the account's own codes and links (copy buttons where the code allows), totals, commissions and payouts; Ask for a
  Code makes their code at once where `own-referral:create` allows (self-service).
- The pieces: `ReferralCodeLedger`, `CommissionLedger`, `PayoutLedger` (staff with `perform` and `allowed`, a
  referrer's own without), `YourReferralView`; words in `referral-area-words`.
- Not yet: Set Document on a payout waits for the platform's file upload.

### Documents

The PDFs a company sends and prints, from pdf-web-library, in its look: `documents.branding` in the configuration
brings the logo, the fonts and the bars' and stripes' colors (black bars on light gray stripes unless told), so a
client library styles them without code here. Every text comes from `PLATFORM_DOCUMENT_WORDS` (English and
Portuguese) and the configuration's words; the company block and the legal footer from `documents` (legal name,
registered office, registry, share capital, website, email, phone, IBAN and its bank). Documents with legal value are rendered once,
at their event, and kept (`storeDocumentFile`), so the client's copy and the proof match.

- **Configuration:** `documents` (`PlatformDocuments`): `legalName`, `registeredOffice?`, `registry?`,
  `shareCapital?`, `website`, `email`, `telephone?`, `iban?`, `bank?`, `branding` (`PlatformBranding`: `logo?` as
  black and white PNGs with their shown size, `fonts?`, `fontFamily?`, `barColor?`, `stripeColor?`, `wordmark?`) and
  `terms` (`PlatformTerms`: `version`, `placeholder`, a sentence list per locale), with `previousTerms?` for drafts
  still carrying an earlier version. `checkPlatformConfiguration` refuses terms missing in a language, a version that
  isn't kebab-case and a font family never given. `placeholder: true` marks stand-in terms (the example's are a
  workshop's six terms of 2026 until a lawyer writes them).
- **`quotation-pdf-render`** `renderQuotationPdf(server, quotationId, database?)` → `RenderedDocument`
  (`{ bytes, locale, name }`) or null: the quotation as frozen, in its terms' language (else its client's), as LPD's
  documents look: the header (logo, company block), the title bar ("Quotation · <number>"), the client block on
  stripes, one row per line (quantity with its unit, unit price, amount) with notes for its item type's words
  (`platform.item_type.<identifier>`), its tasks' materials and its own discounts, the quotation's discounts, the net
  total, tax per rate and the total, the payment schedule's shares with their amounts, the IBAN and its bank, and the address to
  accept it online with its QR code; then, on page 2, the terms in full with their version and SHA-256.
- **`payment-request-pdf-render`** `renderPaymentRequestPdf(server, paymentRequestId, database?)`: what it is for
  (the job, its share, its schedule step's moment), its date and due date, the amount, what is paid and owed, the
  IBAN, bank and reference, and the address to pay online with its QR code.
- **`label-pdf-render`** `renderLabelPdf(server, { itemIds?, storageLocationIds? }, { format, locale? })`: QR labels
  opening `<siteAddress>/s/<code>` (`readLabels` in **`label-list-read`**: an item's job number, client's surname and
  description; a location's code and warehouse), `format` `printer` (62 × 29 mm, one a page) or `sheet` (A4, 24 of
  70 × 37 mm).
- **`workshop-sheet-pdf-render`** `renderWorkshopSheetPdf(server, jobId, { locale?, database? })`: a job's items with
  their storage locations, then their tasks in order with materials and quantities and "Done" once finished; never
  prices.
- **`quotation-terms-read`** `readQuotationTerms(server, jobId, database?)` → the `terms_version` of the company's
  current terms in the job's client's language (undefined when the job doesn't exist; refuses `terms-version-missing`
  when not recorded). The registry's `quotation-freeze` uses it when no `termsVersionId` is given, so every quotation
  sent (Send on the job page, a referral's new version) can be accepted.
- **`terms-version-prepare`** `prepareTermsVersions(server)` → each locale's `terms_version` id: the current terms'
  PDF (`TermsDocument`) rendered, kept (the file thing `terms`) and recorded with its SHA-256 once per version and
  language; `preparePlatform` runs it on every deploy. **`terms-sentences-read`** `readTermsSentences(documents,
version, locale)`.
- **`party-language-read`** `readPartyLanguage(server, partyId, database?)`: the language to write to a Party in (its
  account's, else `party_language`, else the company's first; always one of `company.locales`).
- **`document-file-store`** `storeDocumentFile(server, database, { thing, bytes, name })` → `{ fileId, sha256 }` (row
  first, then object, under `<branch>/platform/<thing>/`); **`document-file-read`** `readDocumentFile(server, fileId)`.
- The pieces, for other documents: `QuotationDocument`, `PaymentRequestDocument`, `TermsDocument`,
  `LabelSheetDocument`, `WorkshopSheetDocument` (each taking its texts already written: `writeQuotationDocument`,
  `writePaymentRequestDocument`); `DocumentHeader`, `DocumentBar`, `DocumentFieldGrid`, `DocumentTable`,
  `DocumentPayment`; `readDocumentLook(branding)`, `writeDocumentCompany`, `writeDocumentClient`,
  `writeDocumentAddress`, `writeDocumentDate`, `writeDocumentPercent`, `readDocumentWords(locale)`. For tests:
  `TEST_DOCUMENT_LOGO`, `TEST_QUOTATION`, `TEST_PAYMENT_REQUEST`, `TEST_CLIENT`.

```tsx
const rendered = await renderQuotationPdf(server, quotationId, transaction); // { bytes, locale: "pt", name: "Orçamento Q-2027-0001.pdf" }
const { fileId, sha256 } = await storeDocumentFile(server, transaction, { thing: "quotation", ...rendered! });
```

#### Home

- **`home-page`** `HomePage({ screen, timeZone, now? })` (`/<locale>/home`): each person's start, by what their Roles
  allow, each part in its own `Suspense`: a greeting on the company's clock and today's date; the business at a
  glance for an administrator (`staff-access:read`: open jobs, what is owed, new leads, materials to order, each a
  link: `home-tile-list`'s `HomeTileList`); what needs action for the office (`job:read` or `lead:read`: leads to
  answer, quotations waiting, payments overdue, materials to order) and today's schedule (`appointment:read`); the
  workshop's tasks with Start, Hold and Finish (`assigned-task:write` without `job:read`: the feed's `FeedBoard`); a
  client's what to do next, jobs with their progress and documents (`own-work:read`: `work-entry-read`'s
  `readWorkEntries`, Your Work's too). A part the account can't see asks nothing; `homeGreeting(now, timeZone)`.
  `readHomeDestination` sends `/<locale>` there for staff and linked clients.

#### Jobs

- **`job-list-page`** `JobListPage({ screen, stage? })` (`/<locale>/job`): one paged table of jobs (`job-list` by
  state, every state of the stage at once: `readJobStatesPage`; `party-read` for the clients' names), the open jobs
  first; a stage select (`job-list-stage`'s `JobListStageSelect`, `?stage=` in the address: Drafts, Quoted, Accepted
  and Booked, In Progress, Delivered, Closed, Canceled, `JOB_LIST_STAGES`), a search by number, title or client
  (`party-list` of clients), filters by deadline and priority, Compact Rows (remembered on the browser) and Add Job
  (`job-add`: choose a client, each shown by its name and, on a line of its own, its email, breaking only after "+" and
  "@" and before "."; type a title, `job-create`, then open it). The table sorts by deadline or priority and stacks
  each job as a card on phones. An account that reads only open jobs (`open-job:read`, the workshop) chooses among
  the open stages, each asking for its own open states.
- **`job-page`** `JobPage({ screen, jobId, currency, validityDays, timeZone?, closures? })` (`/<locale>/job/<jobId>`):
  one panel (`job-detail`'s `JobDetail` on interface-web-library's `DetailPanel`): a header with Every Job, the number
  and title as the heading, the state, the client, the main action of the job's state (Open Quotations, Open Tasks,
  Request Payment, each a jump to its tab) and More Actions (Add Note and Change Address, each in its own dialog:
  `job-note-dialog`, `job-address-dialog`; Open History); then the tabs
  Overview (Summary, Items, Visits), Tasks (Job Tasks), Materials (`job-material-list`: what each task needs, whether
  it arrived, where it is kept), Money (Quotations, Approvals, Payments, Invoices, Referral), Notes and History
  (`job-history`: `job-history-read`, newest first, each with who did it or Automatically, with `report:read`; Time), Money and History only for an account
  that may see something in them, the chosen tab kept in the address (`#money`). The sections: Summary
  (`job-summary`: client (left out for an account that can't read it), state, progress; dates and priority editable with
  `priority:write`, the estimate with `job:write`; the address with Change Address, `job-address-panel`: one of the
  client's or another typed (`job-address-fields`, saved by `job-address-save`; `writeJobAddress` from
  `job-address-write`), `job-update` or `job-address-add`), the job's notes with their authors (`job-note-list`
  component and operation, Add Note: `job-note-add`, the workshop's too on an open job; on the item page too), Items
  (`job-item-list`: each card leads to the item, its tasks as chips, its price only with `price:read`), Job Tasks
  (`job-task-list`: under each task its materials, its notes with their authors and Add Material, a stock item and a
  quantity through `task-material-add`, a form, so Enter adds it too; the item page's tasks too; `readTaskExtras` reads them), Quotations (`job-quotation-section`: versions with Send and Withdraw,
  and work-web-library's `QuotationEditor`), Approvals and Change Orders (`job-approval-section`), Payments
  (`job-payment-section`: the job's own requests, `job-payment-request-list`, and the client's payments to them, with
  Record Payment for `payment:create`: the client or another of the requests' payers, `payers`, `mayRecord`; and Add
  Request for `payment-request:create`, `job-payment-request-create`, due by default on the company's first open day,
  `closures`),
  Invoices (`job-invoice-section`, the job's own: `job-invoice-list`), Visits (`job-appointment-list`, on the company's
  clock, `timeZone`), Referral (`job-referral-read`: the code, how it arrived, its commission in `CommissionLedger`;
  `job-referral-action`: Set Code or Remove Code, `job-referral-set` as `coupon`, `job-referral-delete`)
  and Time (`job-time-section`); the last seven only with their read way, and their reads start only once the account
  may (a worker's page asks none of them, nor `configuration-read` without `configuration:read`). `JOB_SECTIONS` lists them with the way each
  needs, for the side menu (`readPlatformWays`); `readJobParts(screen, jobId)` is what the job's pages share.
- **`item-page`** `ItemPage({ screen, jobId, itemId, currency, siteAddress })` (`/<locale>/job/<jobId>/item/<itemId>`):
  Details (`item-detail`, description and quantity editable), Price and Discounts (`item-price`: the item's line,
  unit price with Reset to Base Price, discounts; only with `price:read`), Tasks (what each waits for, editable) and
  Label (`item-label`, printable). `ITEM_SECTIONS`.
- Pieces: **`money-summary`** `MoneySummary({ locale, caption, lines?, discounts?, taxes?, totals, empty? })` (an
  amount that is null, hidden from the account, draws nothing), **`approval-card`** `ApprovalCard({ locale, approval,
changeOrder?, href?, actions? })`, **`label-sheet`** `LabelSheet({ locale, siteAddress, labels, title? })` and
  `itemLabelAddress(siteAddress, code)`, **`file-list`** `FileList({ locale, caption, files, actions?, empty?, readAddress? })` (with
  `readAddress`, Open and the viewer read a fresh address when used, as `file-read`'s last a minute) and
  `writeByteSize`, **`image-viewer`** `ImageViewer({ locale, images, index, onIndexChange })`; **`job-words`** `JOB_WORDS`, `configurationName(words, kind, identifier)`;
  **`job-read`** `readJobStatesPage`, `readPartyNames`, `readThrough`, `quiet`; **`job-action`**
  `useJobAction`, `useJobSave`, `useJobCall`.
- Not drawn yet, as no operation reads them: a job's History, Files, Referral and Time and Profit report, an item's
  Materials and Files and Photos; Payments and Invoices show the client's, as no operation lists a job's own.

#### Clients, Leads and Configuration

- **`client-list-page`** `ClientListPage({ screen, search? })` (`/<locale>/client`): Clients, Suppliers and Referrers
  (`party-list` by role, paged, party-web-library's table and cards, each row leading to `/<locale>/client/<id>`), a
  search (`?search=`, `ClientSearch`) and Add Client, Add Supplier and Add Referrer (party-web-library's form with
  that role ticked, `party-create`; each only with its role's create way), each list read only when the account may
  read that role (`client`, `supplier`, `referral`). Each section's heading names it once: its card has no title of
  its own (`hideTitle` on the party, schedule, stock and referral libraries' sections).
- **`client-page`** `ClientPage({ screen, partyId, timeZone, currency, now? })` (`/<locale>/client/<id>`): Details
  (`party-read`, Edit through `party-update`), Account (linked or not; Unlink through `party-unlink`, Link Account by
  its Account ID through `party-link`), Jobs (`job-list` of the client, each opening `/<locale>/job/<id>`),
  Payments (read-only: `payment-request-list` and `payment-list` of the payer) and Notes (`party-note-add`,
  `party-note-delete`). Its pieces: `ClientDetailView`, `ClientAccountView`, `ClientJobList`, `ClientPaymentView`,
  `ClientNoteView`, `PartyListView`, `ClientSearch`, `ClientAdd` (Add Client, Add Supplier, Add Referrer: the Kind a
  choice, a supplier's starting as Company, a client's and a referrer's chosen each time), `AllowedContent` (its children, or a note when the
  account may not read them).
- **`lead-page`** `LeadPage({ screen, timeZone, now? })` (`/<locale>/lead`): Add Lead (`lead-create`), then New,
  Following Up, Quoted and Lost (`lead-list` by state, named by `party-read`), with lead-web-library's buttons:
  Make a Quotation (`makeLeadQuotation(perform, locale, leadId, choose?)`: `lead-read`; a lead without a Party (a
  booking's) is linked (`lead-update`) to the client with the Email its text gives (`readLeadContact`, `party-list`),
  else to the one `choose` answers, **`lead-client-dialog`** `LeadClientDialog`: search and Choose, or Add Client from
  the lead's name and Email, `party-create`; the party made a client
  (`party-update`), a draft job (`job-create`), `lead-quote`, then `/<locale>/job/<id>`), Follow Up
  (`lead-follow-up-add`, the date in the company's time zone), Follow-Up Done and Mark as Lost (`lead-lose`). Pieces:
  `LeadListView` (`requests?` for the pages read in the browser), `LeadAddView`, `nameLeads(page, readName, locale?,
requests?)` (with a locale, each text's booking form labels in that language: **`lead-text-translate`**
  `translateLeadText(text, locale, requests?)`, "Pedidos:" → "Requests:", "Língua: en" → "Language: English", and
  each request named in it, "Pedidos: sofas" → "Requests: Sofas & Armchairs", by key or by an older lead's name, from
  **`lead-request-name-read`** `readLeadRequestNames(words, locale)`, the configuration's
  `platform.lead_request.<key>` words in every locale; the visitor's message after the first empty line stays as it
  is). Every change's notification shows once the page, read again, is drawn (**`page-refresh`** `usePageRefresh()`:
  `router.refresh()` in a transition, answering once the new data is drawn; also the feed's and the referral
  codes' changes). A page follows what others change without a reload (**`page-follow`** `usePageFollow(everySeconds
= 30)`: read again on coming back to the tab or the window, or to the page from the browser's cache (Back), and every 30 seconds while seen, never while hidden or
  while a refresh is on its way; **`page-follower`** `PageFollower({ everySeconds? })`, drawing nothing, for a server
  page). The pages where another person's action changes what is shown have it: the job's page, the Feed, Finance,
  Jobs, the client lists and a client's page, Leads, Schedule, Stock and a shelf's page, an item's page, Referrals and
  Your Referrals, and the client's Your Work, job, quotation, approval, visit and payment request pages; a refresh
  keeps what someone is typing (each form's state lives in its client component, never keyed by the data). Reports,
  Configuration, Scan and the label sheets don't follow: they are read on demand or edited by one person.
- **`configuration-add`** `ConfigurationAdd({ locale, label, note, fields, refusalField?, onSave })`: a Configuration
  list's Add, like every area's: a button in its page section's heading row (`SectionAction`), its form in a card under
  the heading once pressed, Save and Cancel, a refusal on its field or under the form (Add Tax Rate, Add Staff Member).
- **`configuration-page`** `ConfigurationPage({ screen, currency, timeZone, now? })` (`/<locale>/configuration`): Item
  Types and Base Prices, Task Types and Roles, Task Templates (which task waits for which, per item type) and Tax
  Rates, read once (`configuration-read`) and changed through `configuration-update`; Warehouses (the Stock area's
  `WarehouseView`, Delete with `stock:delete`); Staff (`staff-list`, `staff-read`, `staff-create`,
  `staff-hourly-cost-set`, work types through `work-type-list` and `staff-work-type-set`, Link Account and Unlink
  through `staff-link`/`staff-unlink` only with `staff-access:write`; the teams through the Schedule area's
  `TeamView`); the Payment Schedule and the Terms
  Versions say where they are set until they have operations. Pieces: `ItemTypeView`, `TaskTypeView`,
  `TaskTemplateView`, `TaxRateView`, `StaffView`, `saveConfiguration`. Without `price:read` a price
  shows nothing, never €0.00.
- **`configuration-edited-write`** `editConfiguration(database, { name, currency }, run)`: the registry runs every
  operation through it; what `configuration-update`, `warehouse-create`/`-update` and `storage-location-create`/`-update`
  change is marked in `configuration_edited`, so `preparePlatform` keeps it.
- Words: `CLIENT_WORDS`, `LEAD_AREA_WORDS` with `leadScreenWords(locale)`, `CONFIGURATION_WORDS`, and each page's
  sections (`CLIENT_LIST_SECTIONS`, `CLIENT_SECTIONS`, `LEAD_SECTIONS`, `CONFIGURATION_SECTIONS`).

```tsx
// src/app/[locale]/(platform)/client/[id]/page.tsx
<ClientPage screen={screen} partyId={id} timeZone="Europe/Lisbon" currency="EUR" />
```

#### Your Work (Clients)

The client's own pages, in plain, friendly words, phone first. Every read and change goes through the registry's
`own-work` operations, which narrow them to the account's Parties; amounts are the client's own, so they always show.
Each single-thing page shows its thing once it is the caller's, else one card (**`work-sign-in-gate`**
`WorkSignInGate({ locale, access, signInHref?, quiet?, children })`, from **`work-access-read`** `readWorkAccess(read)`
→ `open`, `sign-in`, `not-yours` or `missing`): a visitor without a session is asked to sign in and comes back.

- **`platform-welcome-page`** `PlatformWelcomePage({ locale, signInHref })`: the signed-out `/<locale>`, what the
  platform is for a client, with Sign In.
- **`home-destination-read`** `readHomeDestination(server, access, { locale, areas? })` → where `/<locale>` redirects
  (307) a signed-in account: its first area among `areas` (the site's built ones), the feed for staff, Your Work for a
  client, Your Referrals for someone who only refers clients (their linked Parties, or, before their first link, the
  one Party without an Account whose Email is one of theirs, as `linkAccountParty` then links it), and Your Work for
  an account with no area yet (not linked to a Party); null signed out (the welcome page).
  The site's home route: `const destination = await readHomeDestination(server, access, { locale, areas: BUILT_AREAS });
if (destination) redirect(destination);`.
- **`work-page`** `WorkPage({ screen })` (`/<locale>/work`) and `WORK_SECTIONS`: To Do (overdue payments, quotations to
  answer, approvals waiting, visits with times offered to choose from, payments due), Active Jobs, Past Jobs and
  Quotations, as cards (**`work-entry-list`** `WorkEntryList`, written by **`work-entry-write`** `writeWorkEntries`).
  Reads `job-list`, `quotation-list`, `payment-request-list`, `appointment-client-list`, and `approval-list` (sent) per
  open job. An account with no linked Party gets empty lists
  that say to ask for the link.
- **`work-job-page`** `WorkJobPage({ screen, jobId, signInHref?, methods?, timeZone? })` (`/<locale>/work/<jobId>`) and
  `WORK_JOB_SECTIONS`: Status (**`work-job-status`**: state, start, estimated finish, tasks done over all), Pieces
  (**`work-item-list`**: each with its steps as a `TaskStrip` and what it waits for, `BlockerList` for the client),
  Approvals, Payments (**`work-payment-list`**, client `PaymentRequestCard`s with Pay), Invoices (`InvoiceLedger`),
  Visits (**`visit-entry-write`** `writeVisitEntries`: each named by its tasks, its state and time, Choose a Time while
  waiting for a choice), Documents (the job's quotations and the terms accepted, **`work-job-entry-write`**) and Files
  (**`work-file-section`** `WorkFileSection({ locale, perform, groups, send? })`: the job's files, then each piece's and
  approval's that has some, as `FileList`s with no Remove or Staff Only; Add Files opens the form only when pressed:
  what the files are for and file-web-library's `FileDrop`, uploading straight to the storage through
  `file-upload-create` and `file-upload-complete` with the client's `own-work` Access, a progress bar per file and a
  notification per result, refusals explained; a stored file shows in its group at once. A piece takes photos; the job
  and approvals PDFs too; never SVG. Read by **`work-file-read`** `readWorkFiles(screen, { jobId, items, approvals })`
  through `file-list` and `file-read`). Reads `job-read`, `item-list`,
  `task-list` and `feed-read` (names; refused for a client today, so the pieces show alone), `approval-list`,
  the job's own `job-payment-request-list`, `job-invoice-list` and `job-appointment-list`, `quotation-list`,
  `quotation-read`, `file-list`, `file-read`.
- **`quotation-page`** `QuotationPage({ screen, quotationId, signInHref?, termsHref? })` (`/<locale>/quotation/<id>`):
  **`work-quotation-view`** `WorkQuotationView`, work-web-library's `QuotationClientView` with `quotation-accept`
  (typed name, terms, early start) and `quotation-decline`, and while sent a coupon (referral-web-library's
  `ReferralCodeField`: `job-referral-set` as `coupon`, Code Applied, then the new version opens; a code already applied
  (`referral`, from `job-referral-code-read`) shows instead, with what it gives and Remove Code, `job-referral-delete`,
  Code Removed); the PDF and terms at `/file/<id>.pdf`
  (**`document-file-path`** `documentFilePath`).
- **`payment-request-page`** `PaymentRequestPage({ screen, paymentRequestId, signInHref?, methods? })`: a client
  `PaymentRequestCard` with Pay (`payment-request-read`, `payment-request-checkout-create`).
- **`approval-page`** `ApprovalPage({ screen, approvalId, signInHref? })`: **`work-approval-view`** `WorkApprovalView`,
  work-web-library's `ApprovalView` with `approval-approve` and `approval-reject` (with a comment); reads
  `approval-read` and `change-order-read`; and its Files (the client uploads to the approval:
  `readWorkFileGroups(screen, owners)`).
- **`appointment-page`** `AppointmentPage({ screen, appointmentId, timeZone, durationMinutes, slotsOffered,
signInHref? })`: a client `AppointmentCard` to pick an offered time (`appointment-read`, `appointment-slot-choose`).
- Words: **`work-area-words`** `WORK_AREA_WORDS`, `WORK_SECTIONS`, `WORK_JOB_SECTIONS` (for `platformAreas({ sections })`), `sectionTitle(sections, key, locale)`.
- Not yet, as no operation does it: reading or paying by an email's `?link=` without a session (the pages ask to sign
  in), a client's tasks and task names, and setting a referral code before accepting.

### Emails and Communications

Every email in English and Portuguese, in email-web-library's one layout and the company's look
(`documents.branding`'s logo as inline images), sent from `"<company.name>" <server.email.from>` (the site's
`EMAIL_SENDER_ADDRESS`, `communications@web.<domain>`) with Reply-To `documents.email`, in the recipient's language,
its subject in Title Case ending with its number. email-web-library's layout has no button: the action is the last
row, a link. Without `server.email` (`{ sender, from }`) nothing is emailed; bell Communications still are.

- **Sent after the commit, once (the outbox).** **`platform-message-send`** `createPlatformMessageSend()` →
  `PlatformMessageSend`, P1's `send` seam, writes each message to the outbox in the change's own transaction (`message`
  with `identifier` and `subject_id`; its audience, exactly one of `message_client`, `message_referrer`,
  `message_staff`; `message_job` when it concerns a job), so a change rolled back tells no one and a failed email
  never undoes a change. **`platform-message-deliver`** `deliverPlatformMessages(server, { retry?, limit? })` →
  `{ sent, failed }` sends them, oldest first, each in its own transaction: locked (`for update skip locked`, so two
  deliveries never send the same one), sent and marked sent (`message_sent`) together; a failure is kept with its
  reason (`message_send_failed`) and undoes only that attempt. `runPlatformOperation` delivers the messages never
  tried right after each change, `linkAccountParty` after its link, and the hourly run tries again those that failed
  fewer than `MESSAGE_ATTEMPTS` (5) times. Before a message's transaction, the draft invoices its email attaches are
  issued at the provider (**`message-document-issue`** `issueMessageDocuments(server, message)`, outside any
  transaction); a reader whose document isn't ready yet throws **`message-wait`**'s `MessageWait` (kept as
  `wait: <reason>`, tried again hourly), and on the last attempt (`isLastAttempt(message)`, the message's `attempt`)
  sends without it. An application that changes things outside them (the payment provider's
  webhook) calls `deliverPlatformMessages(server)` after. Its `sendPlatformMessage(server, transaction, message)`
  sends one: a client's or referrer's message is written by its reader and emailed (**`client-email-send`**
  `sendClientEmail`: to the Party's main email; a page with a `link` gets a new `?link=` token valid
  `DOCUMENT_LINK_DAYS`, 60; an optional email, a reminder or the review request, is not sent when the Party's account
  turned it off for that Contact); a staff message goes to the bells of the Roles it concerns, and by email where they
  keep it on (**`staff-communication-send`** `sendStaffCommunication`).
- **`staff-communication-role`** `staffCommunicationRoles(configuration)` → `Record<PlatformStaffIdentifier,
string[]>`: the configuration's Roles (never `index`) each staff Communication reaches: those holding a way it is
  about (`STAFF_COMMUNICATION_ACCESS`), and for `task-ready` every Role a task type is performed by. The account
  site's Communications page leaves out the ones none of an account's Roles reaches (a client sees none of them).
- **`platform-reminder-send`** `createPlatformReminderSend()` → the reminder rules' `PlatformReminderSend`: the
  reminder's email, written to the outbox in the transaction that records the reminder sent.
- **The readers** (`ClientEmailRead`): **`quotation-email-read`** (`quotation-sent` with its PDF, `-follow-up`,
  `-expiring`, `-expired`, `-accepted` with its PDF and the terms' PDF), **`payment-request-email-read`**
  (`payment-requested` with the request's PDF, rendered and kept the first time; `payment-reminder`),
  **`payment-email-read`** (`payment-received` with its invoice-receipt's PDF, `refund-sent` with its credit note's:
  **`payment-document-read`** `readPaymentDocument`, `Fatura-Recibo FR 2027-14.pdf`), **`approval-email-read`** (`approval-requested`,
  `approval-reminder`), **`appointment-email-read`** (`appointment-offered` with its slots, `-confirmed` with the
  `.ics`, `-reminder`), **`job-email-read`** (`job-ready`, `job-delivered`, `review-request` to
  `reminders.reviewAddress`), **`commission-email-read`** (`commission-earned`, `commission-paid` with the amount
  paid: a cash payout's net of the tax withheld), **`referral-code-email-read`** (`referral-code-created` with the
  code), **`party-email-read`** (`your-work-is-here`, `lead-follow-up`).
- **Turning emails off:** `PLATFORM_OPTIONAL_EMAILS` (`email-words`: the reminders, the review request and a lead's
  follow-up) are registered by `preparePlatform` as the account system's Communications going by Email only
  (**`platform-communication-register`** `registerPlatformCommunications(database)`), so a client sees each in their
  Communications settings and turns it off per Email; documents, payment requests and receipts can't be.
- **`message-change-run`** `runMessageChange(database, flow, name, input, run)` (the registry runs every operation
  through it): `quotation-send` renders, keeps and attaches the quotation's PDF first, plans its follow-ups and expiry
  warning and sends `quotation-sent`; `approval-send` sends `approval-requested` and plans its reminders;
  `approval-approve` and `approval-reject` end them and tell staff (`approval-answered`); `lead-create` tells staff
  (`lead-created`, to the Roles with `lead:write`, with the lead's name); `lead-follow-up-add` plans the email
  `lead-follow-up` to the lead's Party when the follow-up comes due, through the reminder engine (its rule holds while
  the follow-up isn't done, as quoting or losing the lead marks it).
- **`task-ready-tell`** `tellReadyTasks(transaction, flow, jobId?)`: staff hear of each task that became ready since it
  was seen blocked (`task_blocked_seen`), once; run on acceptance, by `advanceJob` and hourly.
- **Delivery** plans the review request (`reminders.reviewDaysAfterDelivery`) when there is a review address.
- **`document-link-create`** `createDocumentLink(transaction, { type, subjectId, expiresAt })` → the token (only its
  SHA-256 is kept); **`document-link-read`** `readDocumentLink(database, token, now?)` → `{ type, subjectId,
expiresAt }` or null: what a `?link=` opens.
- **`email-words`** `PLATFORM_EMAIL_WORDS`, `readEmailWords(locale)`; types `PlatformEmailIdentifier`,
  `PlatformStaffIdentifier` (together `PlatformMessageIdentifier`). **`platform-email-write`**
  `writePlatformEmail(configuration, { identifier, locale, values, rows?, address?, optional? })` →
  `{ subject, html, text, inlineImages }`. **`email-format`** `createEmailFormat(locale, timeZone)`.
  **`company-locale-pick`** `pickCompanyLocale(locales, chosen?)`. **`website-address-write`**
  `writeWebsiteAddress(website)`. For tests: **`test-email-sender`** `createTestEmailSender()`.

```ts
const server: PlatformServer = {
  ...rest,
  email: { sender: createAmazonSesSender(ses), from: process.env.EMAIL_SENDER_ADDRESS! },
};
const registry = createPlatformRegistry(server, { send: createPlatformMessageSend(), roleIds });
// After a change made outside runPlatformOperation (the payment provider's webhook):
await deliverPlatformMessages(server);
```

## License

Licença de Código Aberto Sharadox (Sharadox Open Source License), versão 0.3.0. See [LICENSE.md](LICENSE.md): the
[Portuguese text](source/license/portuguese.md) is the binding one, the [English translation](source/license/english.md)
is for convenience.

```

```
