import type { Kysely } from "kysely";
import { z } from "zod";
import type { Way } from "@sharadox/account-web-library/way/type";
import { createWorkOperations } from "@sharadox/work-web-library/work-operation-create";
import { createStockOperations } from "@sharadox/stock-web-library/stock-operation";
import { createPaymentOperations } from "@sharadox/payment-web-library/payment-operation";
import { createInvoiceOperations } from "@sharadox/invoice-web-library/invoice-operation";
import { createReferralOperations } from "@sharadox/referral-web-library/referral-operation";
import { createScheduleOperations } from "@sharadox/schedule-web-library/schedule-operation";
import { createLeadOperations } from "@sharadox/lead-web-library/lead-operation";
import { createReminderOperations } from "@sharadox/reminder-web-library/reminder-operation";
import { createPartyOperations } from "@sharadox/party-web-library/party-operation";
import { createWorkTypeOperations } from "@sharadox/platform-web-library/work-type-operation";
import { createDocumentLinkOperations } from "@sharadox/platform-web-library/document-link-operation";
import { createVisitOperations } from "@sharadox/platform-web-library/visit-operation";
import { createJobAddressOperations } from "@sharadox/platform-web-library/job-address-operation";
import { createJobLinkOperations } from "@sharadox/platform-web-library/job-link-operation";
import { createConfigurationOperations } from "@sharadox/platform-web-library/configuration-operation";
import { createPeopleOperations } from "@sharadox/platform-web-library/people-operation";
import { createFileOperations } from "@sharadox/platform-web-library/file-operation";
import { createJobReferralOperations } from "@sharadox/platform-web-library/job-referral-operation";
import { createItemOrderStatusOperations } from "@sharadox/platform-web-library/item-order-status-operation";
import { clientReferralArrival, staffReferralArrival } from "@sharadox/platform-web-library/referral-arrival-scope";
import {
  assignedTaskFile,
  fileOf,
  openJobFile,
  ownWorkFile,
  ownWorkUpload,
} from "@sharadox/platform-web-library/file-scope";
import { readConfigurationIds } from "@sharadox/platform-web-library/configuration-id-read";
import { readOpenMoment } from "@sharadox/platform-web-library/open-moment-read";
import { readClientAddress } from "@sharadox/platform-web-library/client-address-read";
import { readQuotationTerms } from "@sharadox/platform-web-library/quotation-terms-read";
import { createPaymentLinkOperations } from "@sharadox/platform-web-library/payment-link-operation";
import { createReportOperations } from "@sharadox/platform-web-library/report-operation";
import { createMaterialOperations } from "@sharadox/platform-web-library/material-operation";
import { createNoteOperations } from "@sharadox/platform-web-library/note-operation";
import { createCallerOperations } from "@sharadox/platform-web-library/caller-operation";
import type { OperationContext } from "@sharadox/work-web-library/operation-context/type";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { readPlatformFeed } from "@sharadox/platform-web-library/platform-feed-read";
import { runMessageChange } from "@sharadox/platform-web-library/message-change-run";
import { runWorkChange } from "@sharadox/platform-web-library/work-change-run";
import { editConfiguration } from "@sharadox/platform-web-library/configuration-edited-write";
import type { PlatformFlow, PlatformFlowInput } from "@sharadox/platform-web-library/platform-flow/type";
import { indexPlatformOperations } from "@sharadox/platform-web-library/operation-index";
import { operationMethods, operationPath, PLATFORM_OBJECTS } from "@sharadox/platform-web-library/operation-path";
import {
  assignedMaterial,
  assignedTask,
  everyScope,
  ownJob,
  ownParty,
  ownStaffMember,
  openJob,
  ownThing,
  ownTimeEntry,
  partyRole,
} from "@sharadox/platform-web-library/platform-scope";
import type {
  PlatformAccess,
  PlatformOperation,
  PlatformRegistry,
} from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { PlatformDatabase } from "@sharadox/platform-web-library/platform-database/type";
import type { PlatformOptions } from "@sharadox/platform-web-library/platform-options/type";

/** What every domain library's operation is: a name, a way, what it does, its schemas and what runs it. */
interface LibraryOperation {
  name: string;
  way: Way;
  description: string;
  input: z.ZodType;
  output: z.ZodType;
  run: (database: never, input: never, context: OperationContext) => Promise<unknown>;
  /** Opened by an email's link instead of an Access (`document-link-operation`). */
  link?: true;
}

type PlatformObject = (typeof PLATFORM_OBJECTS)[number];

/** Each object's Action, unless its operation says otherwise. */
const OBJECT_ACTIONS: Record<PlatformObject, string> = {
  job: "job",
  quotation: "quotation",
  item: "item",
  discount: "price",
  configuration: "configuration",
  task: "task",
  feed: "assigned-task",
  approval: "approval",
  "change-order": "approval",
  "time-entry": "time-entry",
  staff: "staff",
  report: "report",
  "stock-item": "stock",
  "stock-movement": "stock",
  "stock-reservation": "stock",
  warehouse: "stock",
  "storage-location": "stock",
  "supplier-order": "supplier-order",
  "payment-request": "payment-request",
  payment: "payment",
  invoice: "invoice",
  "referral-code": "referral",
  commission: "referral",
  "referrer-summary": "referral",
  appointment: "appointment",
  team: "staff",
  vehicle: "appointment",
  absence: "staff",
  lead: "lead",
  reminder: "job",
  party: "client",
  "work-type": "configuration",
  "payment-schedule": "configuration",
  "terms-version": "configuration",
  "tax-rate": "configuration",
  "item-type": "configuration",
  "party-choice": "client",
  file: "job",
  account: "staff-access",
  // Opened by an email's link: no Action (see `link`).
  "document-link": "own-work",
  "task-type": "configuration",
};

type Access = PlatformAccess;
const on = (action: string, way: Way, scope?: Access["scope"]): Access =>
  scope ? { action, way, scope } : { action, way };

/** A client's own work (`own-work`), with the staff's Action first. */
const ownWork = (staff: Access, way: Way, scope: Access["scope"]): Access[] => [staff, on("own-work", way, scope)];
/** A referrer's own referrals (`own-referral`), with the staff's `referral` first. */
const ownReferral = (staffWay: Way, way: Way, scope: Access["scope"]): Access[] => [
  on("referral", staffWay),
  on("own-referral", way, scope),
];
/** An open job's thing (`open-job`, the workshop's view), with the staff's Action first. */
const open = (staff: Access): Access[] => [staff, on("open-job", "read", openJob())];
/** A task the caller works on (`assigned-task`), with the staff's Action first. */
const assigned = (staff: Access, way: Way): Access[] => [staff, on("assigned-task", way, assignedTask())];
/** The caller's own time (`assigned-task`), with the staff's `time-entry` first. */
const ownTime = (way: Way, ownWay: Way, scope: Access["scope"]): Access[] => [
  on("time-entry", way),
  on("assigned-task", ownWay, scope),
];

/** A party operation's alternatives: the client's, the supplier's or the referrer's Action, by the Party's roles. */
const partyAccess = (way: Way): Access[] => [
  on("client", way, partyRole("client")),
  on("supplier", way, partyRole("supplier")),
  on("referral", way, partyRole("referrer")),
];

/** Each thing's files, by the thing's own Action in a way (an invoice's document as invoices are recorded). */
const fileAccess = (way: "read" | "write"): Access[] => [
  on("job", way, fileOf(["job"])),
  on("item", way, fileOf(["item"])),
  on("task", way, fileOf(["task"])),
  on("approval", way, fileOf(["approval"])),
  on("supplier-order", way, fileOf(["supplier-order"])),
  on("client", way, fileOf(["party"])),
  on("invoice", way === "read" ? "read" : "create", fileOf(["invoice"])),
  on("referral", way, fileOf(["commission-payout"])),
];
/** A file the workshop reads: an open job's, or one of a task it works on. */
const workshopFileRead = (): Access[] => [
  on("open-job", "read", openJobFile()),
  on("assigned-task", "read", assignedTaskFile()),
];

/**
 * Each operation's access alternatives where its object's Action in its own way isn't the one (see the plan's
 * Permissions): clients' and referrers' own things, the tasks and time people work on, priorities, prices, reports,
 * and the Actions whose ways differ from the libraries' (`invoice` has no `write`, `staff` no `create` or `delete`).
 */
const ACCESS: Record<string, Access[]> = {
  // The open jobs before one's own work as a client: that narrows a list instead of refusing it.
  "job-list": [
    on("job", "read"),
    on("open-job", "read", openJob()),
    ...ownWork(on("job", "read"), "read", ownParty("clientPartyId")).slice(1),
  ],
  "job-read": [...ownWork(on("job", "read"), "read", ownThing("job", "jobId")), on("open-job", "read", openJob())],
  "job-priority-set": [on("priority", "write")],
  "job-start-set": [on("priority", "write")],
  "job-deadline-set": [on("priority", "write")],
  "job-labor-read": [on("report", "read")],
  // The workshop notes what it finds on the open jobs it sees (as it reads them); deleting a note stays staff's.
  "job-note-add": [on("job", "write"), on("assigned-task", "write", openJob())],
  // Notes name their authors: staff's and the workshop's, never a client's.
  "job-note-list": [on("job", "read"), on("open-job", "read", openJob())],
  // One job's linked things: staff's Action of the thing, or the client whose job it is.
  "job-payment-request-list": ownWork(on("payment-request", "read"), "read", ownThing("job", "jobId")),
  // Requesting a payment by hand is staff's: the payment request's own Action.
  "job-payment-request-create": [on("payment-request", "create")],
  "job-invoice-list": ownWork(on("invoice", "read"), "read", ownThing("job", "jobId")),
  "job-appointment-list": ownWork(on("appointment", "read"), "read", ownThing("job", "jobId")),
  // The referrer's code and commission are staff's: the client sees the discount it gave on the job.
  "job-referral-read": [on("referral", "read")],
  "job-referral-code-read": [on("referral", "read"), ...ownWork(on("job", "read"), "read", ownThing("job", "jobId"))],
  "job-history-read": [on("report", "read")],
  "item-list": [...ownWork(on("item", "read"), "read", ownThing("job", "jobId")), on("open-job", "read", openJob())],
  "item-read": open(on("item", "read")),
  "item-label-read": open(on("item", "read")),
  "item-price-set": [on("price", "write")],
  "discount-create": [on("price", "write")],
  "discount-update": [on("price", "write")],
  "discount-delete": [on("price", "write")],
  "item-price-reset": [on("price", "write")],
  "quotation-list": ownWork(
    on("quotation", "read"),
    "read",
    everyScope(ownThing("job", "jobId"), ownParty("clientPartyId", "jobId")),
  ),
  "quotation-read": ownWork(on("quotation", "read"), "read", ownThing("quotation", "quotationId")),
  "quotation-accept": ownWork(on("quotation", "write"), "write", ownThing("quotation", "quotationId")),
  "quotation-decline": ownWork(on("quotation", "write"), "write", ownThing("quotation", "quotationId")),
  "quotation-view-record": ownWork(on("quotation", "read"), "read", ownThing("quotation", "quotationId")),
  "task-material-list": [
    on("task", "read"),
    on("assigned-task", "read", assignedTask()),
    on("open-job", "read", openJob()),
  ],
  "task-note-list": [
    on("task", "read"),
    on("assigned-task", "read", assignedTask()),
    on("open-job", "read", openJob()),
  ],
  // Stock set aside and supplier lines (with costs) are the stock's and the orders' staff's.
  "item-reservation-list": [on("stock", "read")],
  "item-reservation-create": [on("stock", "write")],
  "item-supplier-line-list": [on("supplier-order", "read")],
  // Scheduling visits is the calendar's.
  "task-visit-list": [on("appointment", "read")],
  "task-appointment-create": [on("appointment", "create")],
  "task-list": [
    on("task", "read"),
    on("assigned-task", "read"),
    on("open-job", "read", openJob()),
    on("own-work", "read", ownJob()),
  ],
  // Who calls: any staff Role's reading; the task types' names for staff and clients alike.
  "staff-own-read": [on("assigned-task", "read"), on("staff", "read"), on("time-entry", "read")],
  "task-type-list": [
    on("configuration", "read"),
    on("task", "read"),
    on("assigned-task", "read"),
    on("own-work", "read"),
  ],
  "appointment-client-list": [on("appointment", "read"), on("own-work", "read", ownParty("clientPartyId"))],
  "task-read": [...assigned(on("task", "read"), "read"), on("open-job", "read", openJob())],
  // A task's note: the tasks one works on, or any task of an open job the workshop sees.
  "task-update": [...assigned(on("task", "write"), "write"), on("assigned-task", "write", openJob())],
  "task-start": assigned(on("task", "write"), "write"),
  "task-finish": assigned(on("task", "write"), "write"),
  "task-hold": assigned(on("task", "write"), "write"),
  "task-resume": assigned(on("task", "write"), "write"),
  "task-first-put": [on("priority", "write")],
  "task-assign": [on("priority", "write")],
  "task-unassign": [on("priority", "write")],
  "task-priority-set": [on("priority", "write")],
  "task-start-set": [on("priority", "write")],
  "task-deadline-set": [on("priority", "write")],
  "feed-read": [on("assigned-task", "read"), on("task", "read")],
  "feed-estimate-read": [on("task", "read"), on("assigned-task", "read"), on("job", "read")],
  "approval-list": ownWork(on("approval", "read"), "read", ownThing("job", "jobId")),
  "approval-read": ownWork(on("approval", "read"), "read", ownThing("approval", "approvalId")),
  "approval-approve": ownWork(on("approval", "write"), "write", ownThing("approval", "approvalId")),
  "approval-reject": ownWork(on("approval", "write"), "write", ownThing("approval", "approvalId")),
  "change-order-read": ownWork(on("approval", "read"), "read", ownThing("change-order", "changeOrderId")),
  "time-entry-start": ownTime("create", "write", ownStaffMember()),
  "time-entry-stop": ownTime("write", "write", ownStaffMember()),
  "time-entry-create": ownTime("create", "write", ownStaffMember()),
  "time-entry-update": ownTime("write", "write", ownTimeEntry()),
  "time-entry-delete": ownTime("delete", "write", ownTimeEntry()),
  "time-entry-list": ownTime("read", "read", ownStaffMember()),
  "time-entry-running-read": [on("time-entry", "read"), on("assigned-task", "read")],
  "payment-request-list": ownWork(on("payment-request", "read"), "read", ownParty("payerPartyId")),
  "payment-request-read": ownWork(
    on("payment-request", "read"),
    "read",
    ownThing("payment-request", "paymentRequestId"),
  ),
  "payment-request-checkout-create": ownWork(
    on("payment-request", "write"),
    "write",
    ownThing("payment-request", "paymentRequestId"),
  ),
  "payment-list": ownWork(
    on("payment", "read"),
    "read",
    everyScope(ownThing("payment-request", "paymentRequestId"), ownParty("payerPartyId", "paymentRequestId")),
  ),
  "payment-read": ownWork(on("payment", "read"), "read", ownThing("payment", "paymentId")),
  "payment-method-read": ownWork(
    on("payment-request", "read"),
    "read",
    ownThing("payment-request", "paymentRequestId"),
  ),
  "payment-invoice-list": [on("payment", "read"), on("invoice", "read")],
  "invoice-list": ownWork(on("invoice", "read"), "read", ownParty("customerPartyId")),
  "invoice-read": ownWork(on("invoice", "read"), "read", ownThing("invoice", "invoiceId")),
  "invoice-pdf-read": ownWork(on("invoice", "read"), "read", ownThing("invoice", "invoiceId")),
  "invoice-send": [on("invoice", "create")],
  "invoice-credit": [on("invoice", "delete")],
  "invoice-cancel": [on("invoice", "delete")],
  // Saving the figures of a document made elsewhere before its PDF is part of recording it.
  "invoice-draft-save": [on("invoice", "create")],
  "referral-code-list": ownReferral("read", "read", ownParty("referrerPartyId")),
  "referral-code-read": ownReferral(
    "read",
    "read",
    everyScope(ownThing("referral-code", "referralCodeId"), ownThing("referral-code-text", "code")),
  ),
  "referral-code-create": ownReferral("create", "create", ownParty("referrerPartyId")),
  "commission-list": ownReferral("read", "read", ownParty("referrerPartyId")),
  "commission-read": ownReferral("read", "read", ownThing("commission", "commissionId")),
  "commission-payout-list": ownReferral("read", "read", ownParty("referrerPartyId")),
  "commission-payout-read": ownReferral("read", "read", ownThing("commission-payout", "commissionPayoutId")),
  "commission-payout-create": [on("referral", "write")],
  "commission-payout-delete": [on("referral", "write")],
  "referrer-summary-read": ownReferral("read", "read", ownParty("referrerPartyId")),
  "appointment-read": ownWork(on("appointment", "read"), "read", ownThing("appointment", "appointmentId")),
  "appointment-slot-choose": ownWork(on("appointment", "write"), "write", ownThing("appointment", "appointmentId")),
  "stock-movement-create": [on("stock", "write"), on("stock-use", "write", assignedMaterial())],
  "supplier-order-list": [on("supplier-order", "read"), on("stock-arrival", "read")],
  "supplier-order-read": [on("supplier-order", "read"), on("stock-arrival", "read")],
  "supplier-order-line-list": [on("supplier-order", "read"), on("stock-arrival", "read")],
  "supplier-order-arrival-record": [on("supplier-order", "write"), on("stock-arrival", "create")],
  // Receiving goods needs the shelves and the items' names (costs hidden without `price:read`).
  "storage-location-list": [on("stock", "read"), on("stock-arrival", "read")],
  "storage-location-read": [on("stock", "read"), on("stock-arrival", "read")],
  "warehouse-list": [on("stock", "read"), on("stock-arrival", "read")],
  "stock-item-list": [on("stock", "read"), on("stock-arrival", "read")],
  "stock-item-read": [on("stock", "read"), on("stock-arrival", "read")],
  // And the suppliers' names.
  "party-list": [...partyAccess("read"), on("stock-arrival", "read", partyRole("supplier"))],
  // A client (or referrer) reads their own Party too: their name beside their invoices.
  "party-read": [
    ...partyAccess("read"),
    on("stock-arrival", "read", partyRole("supplier")),
    on("own-work", "read", ownParty("partyId")),
  ],
  "staff-link": [on("staff-access", "write")],
  "staff-unlink": [on("staff-access", "write")],
  "staff-role-list": [on("staff-access", "read")],
  "item-order-status-list": [
    ...ownWork(on("item", "read"), "read", ownThing("job", "jobId")),
    on("open-job", "read", openJob()),
  ],
  "job-referral-set": [
    on("referral", "write", staffReferralArrival()),
    on("job", "write", staffReferralArrival()),
    on("own-work", "write", clientReferralArrival()),
  ],
  "job-referral-delete": [
    on("referral", "write"),
    on("job", "write"),
    on("own-work", "write", ownThing("job", "jobId")),
  ],
  "referral-code-request": [on("referral", "create"), on("own-referral", "create", ownParty("referrerPartyId"))],
  "file-list": [...fileAccess("read"), ...workshopFileRead(), on("own-work", "read", ownWorkFile())],
  "file-read": [...fileAccess("read"), ...workshopFileRead(), on("own-work", "read", ownWorkFile())],
  "file-upload-create": [
    ...fileAccess("write"),
    on("assigned-task", "write", assignedTaskFile()),
    on("stock-arrival", "create", fileOf(["supplier-order"])),
    on("own-work", "write", ownWorkUpload()),
  ],
  "file-upload-complete": [
    ...fileAccess("write"),
    on("assigned-task", "write", assignedTaskFile()),
    on("stock-arrival", "create", fileOf(["supplier-order"])),
    on("own-work", "write", ownWorkUpload()),
  ],
  "file-delete": [...fileAccess("write"), on("assigned-task", "write", assignedTaskFile())],
  "file-visibility-set": fileAccess("write"),
  "staff-role-add": [on("staff-access", "write")],
  "staff-role-remove": [on("staff-access", "write")],
  "team-create": [on("staff", "write")],
  "team-delete": [on("staff", "write")],
  "absence-create": [on("staff", "write")],
  "absence-delete": [on("staff", "write")],
};

/** The operations whose output holds prices: shown only with `price:read`, or to the client whose work it is. */
const PRICED = new Set([
  "job-read",
  "job-referral-set",
  "job-payment-request-list",
  "job-payment-request-create",
  "job-invoice-list",
  "job-referral-read",
  "job-referral-code-read",
  "payment-method-read",
  "payment-uninvoiced-list",
  "report-profit-read",
  "report-profit-export",
  "report-time-export",
  "report-ledger-export",
  "report-invoice-export",
  "job-total-read",
  "item-list",
  "item-read",
  "item-label-read",
  "change-order-read",
  "configuration-read",
  "quotation-list",
  "quotation-read",
  "supplier-order-list",
  "supplier-order-read",
  "supplier-order-line-list",
  "supplier-order-arrival-record",
  "stock-item-list",
  "stock-item-read",
  "item-supplier-line-list",
]);

/** Every domain library's operations, built with the flow's options. */
type Library = (
  options: PlatformOptions,
  server: PlatformServer,
  flow: PlatformFlow,
) => Record<string, LibraryOperation>;
const LIBRARIES: Library[] = [
  (options: PlatformOptions) => createWorkOperations(options.workOperations),
  (options: PlatformOptions) => createStockOperations(options.stock),
  (options: PlatformOptions) => createPaymentOperations(options.payment),
  (options: PlatformOptions) => createInvoiceOperations(options.invoice),
  (options: PlatformOptions) => createReferralOperations(options.referral),
  (options: PlatformOptions) => createScheduleOperations(options.schedule),
  () => createLeadOperations(),
  () => createReminderOperations(),
  () => createPartyOperations(),
  () => createWorkTypeOperations(),
  (options: PlatformOptions) => createJobLinkOperations(options),
  () => createJobAddressOperations(),
  (_options: PlatformOptions, server: PlatformServer) => createConfigurationOperations(server),
  (_options: PlatformOptions, server: PlatformServer, flow: PlatformFlow) =>
    createPeopleOperations(server, { send: flow.send }),
  (options: PlatformOptions) => createPaymentLinkOperations(options),
  (options: PlatformOptions, server: PlatformServer) =>
    createReportOperations(options, server.configuration.company.locales, server.account.keyring),
  (options: PlatformOptions, server: PlatformServer) => createDocumentLinkOperations(options, server),
  (options: PlatformOptions) => createMaterialOperations(options),
  (_options: PlatformOptions, server: PlatformServer) => createNoteOperations(server.account.keyring),
  (options: PlatformOptions, server: PlatformServer) => createVisitOperations(options, server),
  (options: PlatformOptions, server: PlatformServer) => createCallerOperations(options, server),
  (_options: PlatformOptions, server: PlatformServer) => createFileOperations(server),
  (_options: PlatformOptions, _server: PlatformServer, flow: PlatformFlow) => createJobReferralOperations(flow),
  () => createItemOrderStatusOperations(),
] as unknown as Library[];

const objectOf = (name: string) => operationPath(name).split("/")[2] as PlatformObject;

/**
 * A list's output, always paged: `{ items, nextCursor }` (null after the last page, and for lists never paged). A list
 * of something else (`appointment-conflict-list`'s `conflicts`) stays as it is.
 */
function paged(operation: LibraryOperation): Pick<LibraryOperation, "output" | "run"> {
  const { output, run } = operation;
  const definition = output.def as { type: string; shape?: Record<string, z.ZodType> };
  const pageless = definition.type !== "array" && (definition.shape?.nextCursor || !definition.shape?.items);
  if (!operation.name.endsWith("-list") || pageless) return { output, run };
  if (definition.type === "array")
    return {
      output: z.object({ items: output, nextCursor: z.null() }),
      run: async (...arguments_) => ({ items: await run(...arguments_), nextCursor: null }),
    };
  return {
    output: (output as z.ZodObject).extend({ nextCursor: z.null() }),
    run: async (...arguments_) => ({ ...((await run(...arguments_)) as object), nextCursor: null }),
  };
}

/**
 * The feed with its names (`readPlatformFeed`): the task types' words in the locale asked for (the company's first
 * unless told) and the items' descriptions, as `FeedView` takes them.
 */
function namedFeed(operation: LibraryOperation, server: PlatformServer): LibraryOperation {
  return {
    ...operation,
    description: `${operation.description} Narrowed by work type (by default the caller's own; \`everyWorkType\` for all, or \`workTypeIds\`), assignees, a minimum priority and urgency. With the names its cards show: each task type's and work type's words in \`locale\` (the company's first language unless given) and each item's description, and the work types it shows (null: not narrowed).`,
    input: (operation.input as z.ZodObject).extend({
      locale: z.string().optional(),
      workTypeIds: z.array(z.uuid()).max(100).optional(),
      everyWorkType: z.boolean().optional(),
      assigneeIds: z.array(z.uuid()).max(100).optional(),
      minimumPriority: z.number().int().optional(),
      urgent: z.boolean().optional(),
    }),
    output: z.object({
      feed: operation.output,
      names: z.object({
        taskTypes: z.record(z.string(), z.string()),
        workTypes: z.record(z.string(), z.string()),
        items: z.record(z.string(), z.string()),
      }),
      workTypeIds: z.array(z.uuid()).nullable(),
    }),
    run: (database, input, context) =>
      readPlatformFeed({ ...server, database: database as PlatformServer["database"] }, context, input as never),
  };
}

/**
 * A code checked as it would arrive (`referral-code-check`), as typed (`coupon`) unless told: the screens and agents
 * checking a code before setting it needn't say how it came.
 */
function couponByDefault(operation: LibraryOperation): LibraryOperation {
  const input = operation.input as z.ZodObject<{ arrival: z.ZodType }>;
  return {
    ...operation,
    description: `${operation.description} \`arrival\` is \`coupon\` unless told.`,
    input: input.extend({ arrival: input.shape.arrival.optional() }),
    run: (database, given, context) =>
      operation.run(database, { arrival: "coupon", ...(given as object) } as never, context),
  };
}

/**
 * Freezing a quotation under the company's current terms in the client's language when none is given
 * (`readQuotationTerms`), so every quotation sent can be accepted; refused (`terms-version-missing`) when they aren't
 * recorded in that language.
 */
function freezeUnderTerms(operation: LibraryOperation, server: PlatformServer): LibraryOperation {
  return {
    ...operation,
    description: `${operation.description} Without \`termsVersionId\`, the company's current terms in the client's language (refused \`terms-version-missing\` when they aren't recorded).`,
    run: async (database, input, context) => {
      const given = input as { jobId: string; termsVersionId?: string };
      const termsVersionId =
        given.termsVersionId ?? (await readQuotationTerms(server, given.jobId, database as Kysely<PlatformDatabase>));
      return operation.run(database, (termsVersionId ? { ...given, termsVersionId } : given) as never, context);
    },
  };
}

/**
 * The slots suggested from the first open day: a `from` (by default now) that falls in one of the company's closures
 * (`scheduling.closures`) moves to the first day after it (`readOpenMoment`).
 */
function afterClosures(operation: LibraryOperation, server: PlatformServer): LibraryOperation {
  const { closures = [] } = server.configuration.scheduling;
  return {
    ...operation,
    description: `${operation.description} Never inside one of the company's closures (holidays): a start that falls in one moves to the first open day after it.`,
    run: (database, input, context) => {
      const given = input as { from?: Date };
      const from = readOpenMoment(
        given.from ?? server.now?.() ?? new Date(),
        closures,
        server.configuration.company.timeZone,
      );
      return operation.run(database, { ...given, from } as never, context);
    },
  };
}

/** A job made without an address is at its client's first address (`readClientAddress`), when it has one. */
function atClientAddress(operation: LibraryOperation): LibraryOperation {
  return {
    ...operation,
    description: `${operation.description} Without \`addressId\`, the client's first address, when it has one.`,
    run: async (database, input, context) => {
      const given = input as { clientPartyId: string; addressId?: string };
      const addressId =
        given.addressId ?? (await readClientAddress(database as Kysely<PlatformDatabase>, given.clientPartyId));
      return operation.run(database, (addressId ? { ...given, addressId } : given) as never, context);
    },
  };
}

/**
 * The work's configuration with the ids of its rows (`readConfigurationIds`): `ids.taxRates`, `ids.taskTypes` and
 * `ids.itemTypes`, each by identifier, as the operations that take them need.
 */
function configurationWithIds(operation: LibraryOperation): LibraryOperation {
  return {
    ...operation,
    description: `${operation.description} With \`ids\`: each tax rate's, task type's and item type's row id by its identifier.`,
    output: (operation.output as z.ZodObject).extend({
      ids: z.object({
        taxRates: z.record(z.string(), z.uuid()),
        taskTypes: z.record(z.string(), z.uuid()),
        itemTypes: z.record(z.string(), z.uuid()),
      }),
    }),
    run: async (database, input, context) => ({
      ...((await operation.run(database, input, context)) as object),
      ids: await readConfigurationIds(database as Kysely<PlatformDatabase>),
    }),
  };
}

/**
 * A library's operation as one of the platform's, with its access alternatives, telling the flow of its changes. It
 * runs as the library built it on the database it is given (a transaction: `onDatabase` builds the flow and the
 * operation on it, so nothing waits for a connection the transaction holds).
 */
function platformOperation(
  operation: LibraryOperation,
  onDatabase: (database: Kysely<PlatformDatabase>) => { flow: PlatformFlow; operation: LibraryOperation },
  currency: string,
): PlatformOperation {
  const { output } = paged(operation);
  const object = objectOf(operation.name);
  return {
    name: operation.name,
    path: operationPath(operation.name),
    methods: operationMethods(operation.name),
    description: operation.description,
    input: operation.input,
    output,
    access: operation.link
      ? []
      : (ACCESS[operation.name] ??
        (object === "party" ? partyAccess(operation.way) : [on(OBJECT_ACTIONS[object], operation.way)])),
    prices: PRICED.has(operation.name),
    ...(operation.link ? { link: true as const } : {}),
    // A change to what `preparePlatform` syncs marks its rows edited (`editConfiguration`), so preparing keeps them.
    run: ({ database, input, context }) =>
      editConfiguration(database, { name: operation.name, currency }, (on) => {
        const built = onDatabase(on);
        return runWorkChange(on, built.flow, operation.name, input, (transaction) =>
          runMessageChange(transaction, built.flow, operation.name, input, (inner) =>
            paged(built.operation).run(inner as never, input as never, context),
          ),
        );
      }),
  };
}

/**
 * The platform's one operation registry: every domain library's operations (work, time and staff, stock, payments,
 * invoices, referrals, scheduling, leads, reminders and parties), each built with the company's options and the
 * platform's flow plugged in (`createPlatformFlow`, with `input`'s `send`, `readOptionalTaskKeys` and `roleIds`), so
 * accepting, paying, finishing the last task or canceling moves the rest (`runWorkChange` tells the flow of the work
 * changes the work library tells nobody of; `editConfiguration` marks the configuration rows staff change, so
 * `preparePlatform` keeps them), and mapped to the platform's Actions (`PLATFORM_ACTIONS`) with its access alternatives:
 * the object's Action in the operation's way, or as the plan's Permissions say (a client's `own-work` and a
 * referrer's `own-referral` scoped to their Parties, `assigned-task` scoped to the tasks the caller works on and
 * their own time, `priority`, `price`, `report`, parties by their roles). Every list answers `{ items, nextCursor }`.
 * The API route, server actions, OpenAPI and `llms.txt` all read it; throws when two operations share a name.
 *
 * @example
 * const registry = createPlatformRegistry(server, { send: sendPlatformMessage, roleIds });
 * const operation = registry.byPath.get("/api/job/read");
 */
export function createPlatformRegistry(server: PlatformServer, input: PlatformFlowInput = {}): PlatformRegistry {
  const build = (database: Kysely<PlatformDatabase>) => {
    const on = database === server.database ? server : { ...server, database };
    const flow = createPlatformFlow(on, input);
    const operations = new Map<string, LibraryOperation>();
    const wrap = (operation: LibraryOperation) =>
      operation.name === "feed-read"
        ? namedFeed(operation, on)
        : operation.name === "configuration-read"
          ? configurationWithIds(operation)
          : operation.name === "referral-code-check"
            ? couponByDefault(operation)
            : operation.name === "quotation-freeze"
              ? freezeUnderTerms(operation, on)
              : operation.name === "job-create"
                ? atClientAddress(operation)
                : operation.name === "appointment-slot-suggest"
                  ? afterClosures(operation, on)
                  : operation;
    for (const library of LIBRARIES)
      for (const operation of Object.values(library(flow.options, on, flow)))
        operations.set(operation.name, wrap(operation));
    return { flow, operations };
  };
  const built = new WeakMap<object, ReturnType<typeof build>>();
  const onDatabase = (database: Kysely<PlatformDatabase>) => {
    if (!built.has(database)) built.set(database, build(database));
    return built.get(database)!;
  };
  const { operations } = onDatabase(server.database);
  return indexPlatformOperations(
    [...operations.values()].map((operation) =>
      platformOperation(
        operation,
        (database) => {
          const on = onDatabase(database);
          return { flow: on.flow, operation: on.operations.get(operation.name)! };
        },
        server.configuration.company.currency,
      ),
    ),
  );
}
