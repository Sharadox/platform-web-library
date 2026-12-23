import { expect, test } from "vitest";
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
import { createVisitOperations } from "@sharadox/platform-web-library/visit-operation";
import { createJobAddressOperations } from "@sharadox/platform-web-library/job-address-operation";
import { createJobLinkOperations } from "@sharadox/platform-web-library/job-link-operation";
import { createConfigurationOperations } from "@sharadox/platform-web-library/configuration-operation";
import { createMaterialOperations } from "@sharadox/platform-web-library/material-operation";
import { createPeopleOperations } from "@sharadox/platform-web-library/people-operation";
import { createPaymentLinkOperations } from "@sharadox/platform-web-library/payment-link-operation";
import { createReportOperations } from "@sharadox/platform-web-library/report-operation";
import { createDocumentLinkOperations } from "@sharadox/platform-web-library/document-link-operation";
import { createCallerOperations } from "@sharadox/platform-web-library/caller-operation";
import { createFileOperations } from "@sharadox/platform-web-library/file-operation";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createJobReferralOperations } from "@sharadox/platform-web-library/job-referral-operation";
import { createItemOrderStatusOperations } from "@sharadox/platform-web-library/item-order-status-operation";
import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** A server for building the registry: nothing here reaches the database. */
const server = {
  database: {},
  account: {},
  configuration: EXAMPLE_PLATFORM_CONFIGURATION,
  files: { fileStorage: createMemoryFileStorage(), branch: "development" },
  invoicingProvider: createMemoryInvoicingProvider(),
  siteAddress: "https://platform.example.com",
} as unknown as PlatformServer;

const registry = createPlatformRegistry(server);
const access = (name: string) =>
  registry.byName.get(name)!.access.map(({ action, way, scope }) => [action, way, scope?.name]);

test("holds every operation of every domain library, once each", () => {
  const options = createPlatformOptions(server);
  const libraries = [
    createWorkOperations(options.workOperations),
    createStockOperations(options.stock),
    createPaymentOperations(options.payment),
    createInvoiceOperations(options.invoice),
    createReferralOperations(options.referral),
    createScheduleOperations(options.schedule),
    createLeadOperations(),
    createReminderOperations(),
    createPartyOperations(),
    createWorkTypeOperations(),
    createJobLinkOperations(options),
    createJobAddressOperations(),
    createConfigurationOperations(server),
    createPeopleOperations(server),
    createPaymentLinkOperations(options),
    createReportOperations(options, server.configuration.company.locales),
    createDocumentLinkOperations(options, server),
    createMaterialOperations(options),
    createVisitOperations(options, server),
    createCallerOperations(options, server),
    createFileOperations(server),
    createJobReferralOperations(createPlatformFlow(server)),
    createItemOrderStatusOperations(),
  ];
  const names = libraries.flatMap((operations) => Object.keys(operations));
  expect(registry.operations.map(({ name }) => name)).toEqual(names);
  expect(new Set(names).size).toBe(names.length);
  expect(registry.byPath.get("/api/payment-request/checkout-create")?.name).toBe("payment-request-checkout-create");
});

test("names only the platform's Actions, each in a way it has", () => {
  const ways = new Map(PLATFORM_ACTIONS.map((action) => [action.identifier, Object.keys(action.ways)]));
  for (const operation of registry.operations) {
    // Only the operations an email's link opens need no Access, and say so.
    expect(operation.access.length === 0, operation.name).toBe(operation.link === true);
    for (const { action, way } of operation.access) expect(ways.get(action), operation.name).toContain(way);
  }
});

test("maps each object to its Action, and the plan's exceptions", () => {
  expect(access("job-create")).toEqual([["job", "create", undefined]]);
  expect(access("job-read")).toEqual([
    ["job", "read", undefined],
    ["own-work", "read", "own"],
    ["open-job", "read", "open-job"],
  ]);
  expect(access("task-read")).toEqual([
    ["task", "read", undefined],
    ["assigned-task", "read", "assigned"],
    ["open-job", "read", "open-job"],
  ]);
  expect(access("job-invoice-list")).toEqual([
    ["invoice", "read", undefined],
    ["own-work", "read", "own"],
  ]);
  expect(access("job-referral-read")).toEqual([["referral", "read", undefined]]);
  expect(access("document-link-read")).toEqual([]);
  expect(registry.byName.get("document-link-checkout-create")!.link).toBe(true);
  expect(registry.byName.get("job-read")!.link).toBeUndefined();
  // Staff adjust a commission by hand (the flow does it after a refund): referral-web-library's own operation.
  expect(access("commission-adjust")).toEqual([["referral", "write", undefined]]);
  expect(registry.byName.get("job-payment-request-list")!.prices).toBe(true);
  expect(access("payment-invoice-list")).toEqual([
    ["payment", "read", undefined],
    ["invoice", "read", undefined],
  ]);
  expect(registry.byName.get("payment-uninvoiced-list")!.prices).toBe(true);
  expect(access("job-history-read")).toEqual([["report", "read", undefined]]);
  expect(registry.byName.get("report-ledger-export")!.prices).toBe(true);
  expect(registry.byName.get("report-invoice-export")!.prices).toBe(true);
  expect(access("item-label-read")).toEqual([
    ["item", "read", undefined],
    ["open-job", "read", "open-job"],
  ]);
  // The owner's manufacturer receives goods, nothing else of stock or supplier orders; staff access is apart.
  expect(access("supplier-order-arrival-record")).toEqual([
    ["supplier-order", "write", undefined],
    ["stock-arrival", "create", undefined],
  ]);
  expect(access("supplier-order-read")).toEqual([
    ["supplier-order", "read", undefined],
    ["stock-arrival", "read", undefined],
  ]);
  expect(registry.byName.get("supplier-order-read")?.prices).toBe(true);
  // Receiving needs the shelves, the items' and the suppliers' names, with costs hidden.
  for (const name of [
    "storage-location-list",
    "storage-location-read",
    "warehouse-list",
    "stock-item-list",
    "stock-item-read",
  ])
    expect(access(name)).toEqual([
      ["stock", "read", undefined],
      ["stock-arrival", "read", undefined],
    ]);
  expect(registry.byName.get("stock-item-list")?.prices).toBe(true);
  expect(access("party-list")).toContainEqual(["stock-arrival", "read", "party-role"]);
  expect(access("party-read")).toContainEqual(["stock-arrival", "read", "party-role"]);
  expect(access("staff-link")).toEqual([["staff-access", "write", undefined]]);
  expect(access("task-first-put")).toEqual([["priority", "write", undefined]]);
  expect(access("work-type-list")).toEqual([["configuration", "read", undefined]]);
  expect(access("staff-work-type-set")).toEqual([["staff", "write", undefined]]);
  expect(registry.byName.get("work-type-list")?.path).toBe("/api/work-type/list");
  expect(access("payment-schedule-update")).toEqual([["configuration", "write", undefined]]);
  expect(access("terms-version-list")).toEqual([["configuration", "read", undefined]]);
  expect(access("party-choice-resolve")).toEqual([["client", "write", undefined]]);
  expect(access("account-list")).toEqual([["staff-access", "read", undefined]]);
  expect(access("staff-role-add")).toEqual([["staff-access", "write", undefined]]);
  expect(access("task-start")).toEqual([
    ["task", "write", undefined],
    ["assigned-task", "write", "assigned"],
  ]);
  expect(access("quotation-accept")).toEqual([
    ["quotation", "write", undefined],
    ["own-work", "write", "own"],
  ]);
  expect(access("referral-code-create")).toEqual([
    ["referral", "create", undefined],
    ["own-referral", "create", "own"],
  ]);
  expect(access("party-update")).toEqual([
    ["client", "write", "party-role"],
    ["supplier", "write", "party-role"],
    ["referral", "write", "party-role"],
  ]);
  expect(access("team-create")).toEqual([["staff", "write", undefined]]);
  expect(access("absence-list")).toEqual([["staff", "read", undefined]]);
  expect(access("vehicle-create")).toEqual([["appointment", "create", undefined]]);
  expect(access("reminder-cancel")).toEqual([["job", "write", undefined]]);
  expect(access("configuration-update")).toEqual([["configuration", "write", undefined]]);
  expect(access("discount-create")).toEqual([["price", "write", undefined]]);
  expect(access("invoice-credit")).toEqual([["invoice", "delete", undefined]]);
  expect(access("stock-movement-create")).toEqual([
    ["stock", "write", undefined],
    ["stock-use", "write", "assigned"],
  ]);
  expect(registry.byName.get("feed-read")?.description).toMatch(/locale/);
  expect(access("supplier-order-place")).toEqual([["supplier-order", "write", undefined]]);
  expect(registry.byName.get("item-read")?.prices).toBe(true);
  expect(registry.byName.get("task-read")?.prices).toBe(false);
  // Materials: the workshop reads its tasks' and open jobs'; stock set aside and supplier lines are staff's.
  expect(access("task-material-list")).toEqual([
    ["task", "read", undefined],
    ["assigned-task", "read", "assigned"],
    ["open-job", "read", "open-job"],
  ]);
  expect(access("task-material-add")).toEqual([["task", "write", undefined]]);
  expect(access("item-reservation-create")).toEqual([["stock", "write", undefined]]);
  expect(access("item-supplier-line-list")).toEqual([["supplier-order", "read", undefined]]);
  expect(registry.byName.get("item-supplier-line-list")?.prices).toBe(true);
  expect(registry.byName.get("task-material-list")?.prices).toBe(false);
  expect(access("item-type-material-list")).toEqual([["configuration", "read", undefined]]);
  expect(registry.byName.get("item-type-material-list")?.path).toBe("/api/item-type/material-list");
  // Scheduling visits is the calendar's.
  expect(access("task-visit-list")).toEqual([["appointment", "read", undefined]]);
  expect(access("task-appointment-create")).toEqual([["appointment", "create", undefined]]);
  // A client lists their own job's tasks; who calls and the task types' names; a client's visits.
  expect(access("task-list")).toContainEqual(["own-work", "read", "own"]);
  expect(access("staff-own-read")).toEqual([
    ["assigned-task", "read", undefined],
    ["staff", "read", undefined],
    ["time-entry", "read", undefined],
  ]);
  expect(access("task-type-list")).toContainEqual(["own-work", "read", undefined]);
  expect(registry.byName.get("task-type-list")?.path).toBe("/api/task-type/list");
  expect(access("appointment-client-list")).toEqual([
    ["appointment", "read", undefined],
    ["own-work", "read", "own"],
  ]);
  // The workshop notes what it sees on a job it works on (an open one), as staff do.
  expect(access("job-note-add")).toEqual([
    ["job", "write", undefined],
    ["assigned-task", "write", "open-job"],
  ]);
  expect(access("job-address-add")).toEqual([["job", "write", undefined]]);
});

test("pages every list: { items, nextCursor }", () => {
  const lists = registry.operations.filter(
    ({ name }) => name.endsWith("-list") && name !== "appointment-conflict-list",
  );
  for (const operation of lists) {
    const shape = (operation.output.def as { shape?: Record<string, unknown> }).shape;
    expect(Object.keys(shape ?? {}), operation.name).toEqual(expect.arrayContaining(["items", "nextCursor"]));
  }
  expect(registry.byName.get("job-read")?.methods).toEqual(["GET", "POST"]);
  expect(registry.byName.get("job-create")?.methods).toEqual(["POST"]);
});

test("the workshop adds notes to the jobs and tasks it sees", () => {
  // A job's note: staff's `job:write`, or the workshop's own (`assigned-task:write`) on an open job, as it reads it.
  expect(access("job-note-add")).toEqual([
    ["job", "write", undefined],
    ["assigned-task", "write", "open-job"],
  ]);
  expect(access("job-note-delete")).toEqual([["job", "write", undefined]]);
  // A task's note (`task-update`): the tasks it works on, or any task of an open job.
  expect(access("task-update")).toEqual([
    ["task", "write", undefined],
    ["assigned-task", "write", "assigned"],
    ["assigned-task", "write", "open-job"],
  ]);
});
