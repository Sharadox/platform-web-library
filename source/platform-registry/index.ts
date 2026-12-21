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
import type { OperationContext } from "@sharadox/work-web-library/operation-context/type";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { indexPlatformOperations } from "@sharadox/platform-web-library/operation-index";
import { operationMethods, operationPath, PLATFORM_OBJECTS } from "@sharadox/platform-web-library/operation-path";
import {
  assignedTask,
  everyScope,
  ownParty,
  ownStaffMember,
  ownThing,
  ownTimeEntry,
  partyRole,
} from "@sharadox/platform-web-library/platform-scope";
import type {
  PlatformAccess,
  PlatformOperation,
  PlatformRegistry,
} from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformOptionsInput } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** What every domain library's operation is: a name, a way, what it does, its schemas and what runs it. */
interface LibraryOperation {
  name: string;
  way: Way;
  description: string;
  input: z.ZodType;
  output: z.ZodType;
  run: (database: never, input: never, context: OperationContext) => Promise<unknown>;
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
/** A task the caller works on (`assigned-task`), with the staff's Action first. */
const assigned = (staff: Access, way: Way): Access[] => [staff, on("assigned-task", way, assignedTask())];
/** The caller's own time (`assigned-task`), with the staff's `time-entry` first. */
const ownTime = (way: Way, ownWay: Way, scope: Access["scope"]): Access[] => [
  on("time-entry", way),
  on("assigned-task", ownWay, scope),
];

/**
 * Each operation's access alternatives where its object's Action in its own way isn't the one (see the plan's
 * Permissions): clients' and referrers' own things, the tasks and time people work on, priorities, prices, reports,
 * and the Actions whose ways differ from the libraries' (`invoice` has no `write`, `staff` no `create` or `delete`).
 */
const ACCESS: Record<string, Access[]> = {
  "job-list": ownWork(on("job", "read"), "read", ownParty("clientPartyId")),
  "job-read": ownWork(on("job", "read"), "read", ownThing("job", "jobId")),
  "job-priority-set": [on("priority", "write")],
  "job-start-set": [on("priority", "write")],
  "job-deadline-set": [on("priority", "write")],
  "job-labor-read": [on("report", "read")],
  "item-list": ownWork(on("item", "read"), "read", ownThing("job", "jobId")),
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
  "task-list": [on("task", "read"), on("assigned-task", "read")],
  "task-read": assigned(on("task", "read"), "read"),
  "task-update": assigned(on("task", "write"), "write"),
  "task-start": assigned(on("task", "write"), "write"),
  "task-finish": assigned(on("task", "write"), "write"),
  "task-hold": assigned(on("task", "write"), "write"),
  "task-resume": assigned(on("task", "write"), "write"),
  "task-first-put": assigned(on("priority", "write"), "write"),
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
  "invoice-list": ownWork(on("invoice", "read"), "read", ownParty("customerPartyId")),
  "invoice-read": ownWork(on("invoice", "read"), "read", ownThing("invoice", "invoiceId")),
  "invoice-pdf-read": ownWork(on("invoice", "read"), "read", ownThing("invoice", "invoiceId")),
  "invoice-send": [on("invoice", "create")],
  "invoice-credit": [on("invoice", "delete")],
  "invoice-cancel": [on("invoice", "delete")],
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
  "team-create": [on("staff", "write")],
  "team-delete": [on("staff", "write")],
  "absence-create": [on("staff", "write")],
  "absence-delete": [on("staff", "write")],
};

/** The operations whose output holds prices: shown only with `price:read`, or to the client whose work it is. */
const PRICED = new Set([
  "job-read",
  "job-total-read",
  "item-list",
  "item-read",
  "item-label-read",
  "change-order-read",
  "configuration-read",
  "quotation-list",
  "quotation-read",
]);

/** A party operation's alternatives: the client's, the supplier's or the referrer's Action, by the Party's roles. */
const partyAccess = (way: Way): Access[] => [
  on("client", way, partyRole("client")),
  on("supplier", way, partyRole("supplier")),
  on("referral", way, partyRole("referrer")),
];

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

/** A library's operation as one of the platform's, with its access alternatives. */
function platformOperation(operation: LibraryOperation): PlatformOperation {
  const { output, run } = paged(operation);
  const object = objectOf(operation.name);
  return {
    name: operation.name,
    path: operationPath(operation.name),
    methods: operationMethods(operation.name),
    description: operation.description,
    input: operation.input,
    output,
    access:
      ACCESS[operation.name] ??
      (object === "party" ? partyAccess(operation.way) : [on(OBJECT_ACTIONS[object], operation.way)]),
    prices: PRICED.has(operation.name),
    run: ({ database, input, context }) => run(database as never, input as never, context),
  };
}

/**
 * The platform's one operation registry: every domain library's operations (work, time and staff, stock, payments,
 * invoices, referrals, scheduling, leads, reminders and parties), each built with the company's options
 * (`createPlatformOptions`) and mapped to the platform's Actions (`PLATFORM_ACTIONS`) with its access alternatives:
 * the object's Action in the operation's way, or as the plan's Permissions say (a client's `own-work` and a
 * referrer's `own-referral` scoped to their Parties, `assigned-task` scoped to the tasks the caller works on and
 * their own time, `priority`, `price`, `report`, parties by their roles). Every list answers `{ items, nextCursor }`.
 * The API route, server actions, OpenAPI and `llms.txt` all read it; throws when two operations share a name.
 *
 * @example
 * const registry = createPlatformRegistry(server, { hooks, roleIds });
 * const operation = registry.byPath.get("/api/job/read");
 */
export function createPlatformRegistry(server: PlatformServer, input: PlatformOptionsInput = {}): PlatformRegistry {
  const options = createPlatformOptions(server, input);
  const libraries: Record<string, LibraryOperation>[] = [
    createWorkOperations(options.workOperations),
    createStockOperations(options.stock),
    createPaymentOperations(options.payment),
    createInvoiceOperations(options.invoice),
    createReferralOperations(options.referral),
    createScheduleOperations(options.schedule),
    createLeadOperations(),
    createReminderOperations(),
    createPartyOperations(),
  ] as unknown as Record<string, LibraryOperation>[];
  return indexPlatformOperations(libraries.flatMap((operations) => Object.values(operations).map(platformOperation)));
}
