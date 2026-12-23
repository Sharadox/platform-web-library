import { afterAll, beforeAll, expect, test } from "vitest";
import { z } from "zod";
import { readAccess } from "@sharadox/account-web-library/access-read";
import { addTestApproval, addTestQuotation, addTestTask } from "@sharadox/work-web-library/test-job-fixture";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { indexPlatformOperations } from "@sharadox/platform-web-library/operation-index";
import { PLATFORM_ACTIONS, everyWayBut } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { runPlatformOperation } from "@sharadox/platform-web-library/platform-operation-run";
import { createCommission } from "@sharadox/referral-web-library/commission-create";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { NO_PARTY_ID } from "@sharadox/platform-web-library/platform-scope";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { createPlatformMessageSend } from "@sharadox/platform-web-library/platform-message-send";
import { createTestEmailSender } from "@sharadox/platform-web-library/test-email-sender";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const OTHER_ID = "0195f2a4-0000-7000-8000-000000000001";

/** A Role permitting every way of every platform Action. */
const MANAGER: PlatformRole = {
  identifier: "manager",
  actions: Object.fromEntries(PLATFORM_ACTIONS.map((action) => [action.identifier, Object.keys(action.ways) as Way[]])),
};

/** The owner's manufacturer (2026-12-21): the tasks they work on, open jobs, where stock is, receiving goods. */
const MANUFACTURER: PlatformRole = {
  identifier: "manufacturer",
  actions: {
    "assigned-task": ["read", "write"],
    "open-job": ["read"],
    stock: ["read"],
    "stock-arrival": ["create", "read"],
  },
};

/** The owner's manager: everything but system administration (and a client's or referrer's own things). */
const OFFICE: PlatformRole = {
  identifier: "office",
  actions: everyWayBut(["staff-access", "platform-setting", "own-work", "own-referral"]),
};

/** Reads the reports, without `price:read`: what the reports hold beyond prices (minutes, history). */
const REPORTER: PlatformRole = { identifier: "reporter", actions: { report: ["read"] } };

let test_: TestPlatformServer;
let maker: TestPlatformCaller;
let office: TestPlatformCaller;
let registry: PlatformRegistry;
let manager: TestPlatformCaller;
let administrator: TestPlatformCaller;
let rita: TestPlatformCaller;
let ines: TestPlatformCaller;
let eva: TestPlatformCaller;
let stranger: TestPlatformCaller;
let reporter: TestPlatformCaller;
let evaPartyId: string;
let evaJobId: string;
let otherJobId: string;
let taskId: string;

const call = async (
  caller: TestPlatformCaller | null,
  name: string,
  input: unknown,
  applicationIdentifier?: string,
) => {
  const access = caller
    ? ((await onAccountPath(test_.platform.database, (database) =>
        readAccess(database, { token: caller.token, applicationIdentifier: applicationIdentifier ?? "example" }),
      )) ?? null)
    : null;
  return runPlatformOperation({
    server: test_.server,
    registry,
    access,
    name,
    input,
    ipAddress: "203.0.113.7",
    userAgent: "Test",
  });
};
const result = async (caller: TestPlatformCaller, name: string, input: unknown) => {
  const answer = await call(caller, name, input);
  if (answer.status !== 200) throw new Error(`${name}: ${JSON.stringify(answer)}`);
  return answer.result as Record<string, unknown>;
};

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, MANAGER, MANUFACTURER, OFFICE, REPORTER],
  });
  registry = createPlatformRegistry(test_.server, { roleIds: test_.roleIds });
  const fresh = new Date(Date.now() + 60_000);
  manager = await test_.createCaller("manager", { roles: ["manager"], authenticatedAt: fresh });
  administrator = await test_.createCaller("ana", { roles: ["administration"] });
  rita = await test_.createCaller("rita", { roles: ["workshop"] });
  maker = await test_.createCaller("nilson", { roles: ["manufacturer"] });
  office = await test_.createCaller("vera", { roles: ["office"], authenticatedAt: fresh });
  ines = await test_.createCaller("ines", { roles: ["installer"] });
  eva = await test_.createCaller("eva");
  stranger = await test_.createCaller("stranger");
  reporter = await test_.createCaller("reporter", { roles: ["reporter"] });
  const { partyId } = await result(manager, "party-create", {
    name: "Eva",
    kind: "person",
    roles: ["client"],
    emails: ["eva@example.com"],
    addresses: [{ line1: "Rua do Sol 1", postalCode: "8135-000", locality: "Almancil", countryCode: "PT" }],
  });
  evaPartyId = partyId as string;
  await result(manager, "party-link", { partyId: evaPartyId, accountId: eva.accountId });
  const { partyId: otherPartyId } = await result(manager, "party-create", { name: "Other", kind: "company" });
  evaJobId = (await result(manager, "job-create", { clientPartyId: evaPartyId, title: "Sofa" })).jobId as string;
  otherJobId = (await result(manager, "job-create", { clientPartyId: otherPartyId, title: "Chairs" })).jobId as string;
  await result(manager, "discount-create", { jobId: evaJobId, description: "Friend", basisPoints: 500 });
  const { id: taskTypeId } = await test_.platform.database
    .insertInto("task_type")
    .values({ identifier: "sewing-test" })
    .returning("id")
    .executeTakeFirstOrThrow();
  for (const role of ["workshop", "manufacturer"])
    await test_.platform.database
      .insertInto("task_type_role")
      .values({ task_type_id: taskTypeId, role_id: test_.roleIds[role]! })
      .execute();
  taskId = await addTestTask(test_.platform.database, { jobId: evaJobId }, taskTypeId);
});
afterAll(() => test_.close());

test("answers an unknown operation 404, no Access 401 and a wrong input 400 with its issues", async () => {
  expect(await call(manager, "spaceship-launch", {})).toEqual({ status: 404, refused: "operation" });
  expect(await call(null, "job-read", { jobId: evaJobId })).toEqual({ status: 401, refused: "access" });
  expect(await call(manager, "job-read", { jobId: "seven" })).toEqual({
    status: 400,
    refused: "input",
    detail: [{ path: ["jobId"], message: expect.any(String) }],
  });
});

test("runs an operation the caller's Roles allow, and refuses one they don't", async () => {
  expect(await result(manager, "job-read", { jobId: evaJobId })).toMatchObject({ id: evaJobId, title: "Sofa" });
  expect(await call(rita, "job-create", { clientPartyId: evaPartyId, title: "No" })).toEqual({
    status: 403,
    refused: "authorization",
  });
});

test("asks for a fresh Authentication where the way needs one", async () => {
  expect(await call(administrator, "staff-list", {})).toEqual({ status: 200, result: { items: [], nextCursor: null } });
  expect(await call(administrator, "staff-create", { name: "Rita" })).toEqual({
    status: 403,
    refused: "authentication",
  });
});

test("hides prices from a Role without price:read", async () => {
  const shown = await result(administrator, "job-read", { jobId: evaJobId });
  expect(shown.discounts).toHaveLength(1);
  const hidden = await result(rita, "job-read", { jobId: evaJobId });
  expect(hidden).toMatchObject({ id: evaJobId, discounts: [] });
});

test("refuses a priced file (a CSV export) without price:read, which can't hide its prices", async () => {
  const span = { from: "2026-12-01", to: "2026-12-31" };
  expect(await call(reporter, "report-time-export", span)).toEqual({ status: 403, refused: "authorization" });
  expect(await call(reporter, "report-profit-export", { jobIds: [evaJobId] })).toEqual({
    status: 403,
    refused: "authorization",
  });
  expect(await result(reporter, "report-profit-read", { jobId: evaJobId })).toMatchObject({ net: null, profit: null });
  expect(await result(manager, "report-time-export", span)).toMatchObject({
    fileName: "time-2026-12-01-2026-12-31.csv",
  });
});

test("answers a library's refusal 409, with its detail when it has one", async () => {
  expect(await call(manager, "job-read", { jobId: OTHER_ID })).toMatchObject({ status: 409, refused: "job-missing" });
  expect(await call(manager, "invoice-list", { cursor: "bad" })).toEqual({ status: 400, refused: "cursor" });
  const conflict = await call(manager, "task-dependency-add", { taskId, requiredTaskId: taskId });
  expect(conflict).toMatchObject({ status: 409 });
});

test("rethrows what isn't a refusal", async () => {
  const failing = indexPlatformOperations(
    [new Error("broken"), Object.assign(new Error("odd"), { reason: "odd" })].map((error, index) => ({
      name: `job-fail-${index}`,
      path: `/api/job/fail-${index}`,
      methods: ["POST"],
      description: "Fails.",
      input: z.object({}),
      output: z.null(),
      access: [{ action: "job", way: "read" }],
      prices: false,
      run: async () => {
        throw error;
      },
    })),
  );
  const access = (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: manager.token, applicationIdentifier: "example" }),
  ))!;
  for (const name of ["job-fail-0", "job-fail-1"])
    await expect(
      runPlatformOperation({ server: test_.server, registry: failing, access, name, input: {} }),
    ).rejects.toThrow();
});

test("sends what the change told once it committed, and nothing of a change refused", async () => {
  const { sender, messages } = createTestEmailSender();
  const send = createPlatformMessageSend();
  const telling = indexPlatformOperations(
    [false, true].map((refuse, index) => ({
      name: `job-tell-${index}`,
      path: `/api/job/tell-${index}`,
      methods: ["POST"],
      description: "Tells the client the job is ready.",
      input: z.object({}),
      output: z.null(),
      access: [{ action: "job", way: "read" }],
      prices: false,
      run: ({ database }) =>
        inTransaction(database, async (transaction) => {
          await send(
            { identifier: "job-ready", audience: "client", subjectId: evaJobId, jobId: evaJobId },
            transaction,
          );
          expect(messages).toEqual([]);
          if (refuse)
            throw Object.assign(new Error("job-tell: job-closed"), { name: "WorkRefusal", reason: "job-closed" });
          return null;
        }),
    })),
  );
  const access = (await onAccountPath(test_.platform.database, (database) =>
    readAccess(database, { token: manager.token, applicationIdentifier: "example" }),
  ))!;
  const server = { ...test_.server, email: { sender, from: "communications@web.example.com" } };
  expect(await runPlatformOperation({ server, registry: telling, access, name: "job-tell-1", input: {} })).toEqual({
    status: 409,
    refused: "job-closed",
  });
  expect(await runPlatformOperation({ server, registry: telling, access, name: "job-tell-0", input: {} })).toEqual({
    status: 200,
    result: null,
  });
  expect(messages.map((message) => message.to)).toEqual([{ name: "Eva", address: "eva@example.com" }]);
});

test("shows a client only their own work, with its prices", async () => {
  const page = await result(eva, "job-list", {});
  expect((page.items as { id: string }[]).map(({ id }) => id)).toEqual([evaJobId]);
  expect(await result(eva, "job-read", { jobId: evaJobId })).toMatchObject({ discounts: [expect.anything()] });
  expect(await call(eva, "job-read", { jobId: otherJobId })).toEqual({ status: 403, refused: "scope" });
  const otherClient = (await result(manager, "job-read", { jobId: otherJobId })).clientPartyId;
  expect(await call(eva, "job-list", { clientPartyId: otherClient })).toEqual({ status: 403, refused: "scope" });
  expect(await call(eva, "job-list", { clientPartyId: evaPartyId })).toMatchObject({ status: 200 });
  // Their own Party's name (their invoices' Client column), never another's.
  expect(await result(eva, "party-read", { partyId: evaPartyId })).toMatchObject({ name: "Eva" });
  expect(await call(eva, "party-read", { partyId: otherClient })).toMatchObject({ status: 403 });
  expect(await result(stranger, "job-list", {})).toEqual({ items: [], nextCursor: null });
  expect(NO_PARTY_ID).toMatch(/^0{8}-/);
});

test("lets a client answer their own quotations and approvals, narrowed by the thing", async () => {
  const quotationId = await addTestQuotation(test_.platform.database, evaJobId, ["sent"]);
  const otherQuotationId = await addTestQuotation(test_.platform.database, otherJobId, ["sent"]);
  expect(await call(eva, "quotation-read", { quotationId })).toMatchObject({ status: 200 });
  expect(await call(eva, "quotation-read", { quotationId: otherQuotationId })).toMatchObject({ refused: "scope" });
  expect(await call(eva, "quotation-list", { jobId: evaJobId })).toMatchObject({ status: 200 });
  expect(await call(eva, "quotation-list", { jobId: otherJobId })).toMatchObject({ refused: "scope" });
  expect(await call(eva, "quotation-list", {})).toMatchObject({ status: 200 });
  const accepted = await call(eva, "quotation-accept", { quotationId, typedName: "Eva" });
  expect(accepted.status).not.toBe(403);
  const approvalId = await addTestApproval(test_.platform.database, evaJobId, { sent: true });
  expect(await call(eva, "approval-read", { approvalId })).toMatchObject({ status: 200 });
  expect(await call(eva, "approval-list", { jobId: evaJobId })).toMatchObject({
    status: 200,
    result: { items: [expect.objectContaining({ id: approvalId })], nextCursor: null },
  });
  for (const [name, input] of [
    ["change-order-read", { changeOrderId: OTHER_ID }],
    ["payment-read", { paymentId: OTHER_ID }],
    ["invoice-read", { invoiceId: OTHER_ID }],
    ["appointment-read", { appointmentId: OTHER_ID }],
    ["commission-read", { commissionId: OTHER_ID }],
    ["commission-payout-read", { commissionPayoutId: OTHER_ID }],
    ["referral-code-read", { referralCodeId: OTHER_ID }],
    ["referral-code-read", { code: "NOBODY" }],
  ] as const)
    expect(await call(eva, name, input)).toEqual({ status: 403, refused: "scope" });
});

test("lets a client read the appointments of their own work", async () => {
  const { address_id: addressId } = await test_.platform.database
    .selectFrom("party_address")
    .select("address_id")
    .where("party_id", "=", evaPartyId)
    .executeTakeFirstOrThrow();
  const appointment = await result(manager, "appointment-create", {
    addressId,
    startsAt: "2027-01-04T10:00:00Z",
    endsAt: "2027-01-04T11:00:00Z",
  });
  await test_.platform.database
    .insertInto("task_appointment")
    .values({ task_id: taskId, appointment_id: appointment.id as string })
    .execute();
  expect(await call(eva, "appointment-read", { appointmentId: appointment.id })).toMatchObject({ status: 200 });
  expect(await call(stranger, "appointment-read", { appointmentId: appointment.id })).toMatchObject({
    refused: "scope",
  });
});

test("lets a client read and pay their own payment requests", async () => {
  const request = await result(manager, "payment-request-create", {
    payerPartyId: evaPartyId,
    dueDate: "2027-02-01",
    amount: { amount: 10_000, currency: "EUR" },
  });
  expect(await call(eva, "payment-request-read", { paymentRequestId: request.id })).toMatchObject({ status: 200 });
  expect(await call(eva, "payment-list", { paymentRequestId: request.id })).toMatchObject({ status: 200 });
  expect(await call(eva, "payment-list", {})).toMatchObject({ status: 200 });
});

test("lets a person work on the tasks their Roles perform or that are assigned to them", async () => {
  expect(await call(rita, "task-read", { taskId })).toMatchObject({ status: 200 });
  expect(await call(ines, "task-read", { taskId })).toEqual({ status: 403, refused: "scope" });
  await test_.platform.database
    .insertInto("task_assignee")
    .values({ task_id: taskId, account_id: ines.accountId })
    .execute();
  expect(await call(ines, "task-read", { taskId })).toMatchObject({ status: 200 });
  expect(await call(rita, "task-list", { jobId: evaJobId })).toMatchObject({
    status: 200,
    result: { items: [expect.objectContaining({ id: taskId })], nextCursor: null },
  });
  expect(await call(rita, "feed-read", {})).toMatchObject({ status: 200 });
});

test("lets a person record stock their tasks use with stock-use:write, nothing else", async () => {
  const { id: stockItemId } = await result(manager, "stock-item-create", {
    name: "Linen",
    sku: "LIN-TEST",
    unit: "meter",
    minimum: null,
    suppliers: [],
  });
  const { id: storageLocationId } = await test_.platform.database
    .selectFrom("storage_location")
    .select("id")
    .executeTakeFirstOrThrow();
  await result(manager, "stock-movement-create", {
    kind: "adjustment",
    stockItemId,
    storageLocationId,
    counted: 10,
    reason: "Counted.",
  });
  // Needed by someone else's task only.
  const { id: otherTypeId } = await test_.platform.database
    .insertInto("task_type")
    .values({ identifier: "upholstery-test" })
    .returning("id")
    .executeTakeFirstOrThrow();
  const otherTaskId = await addTestTask(test_.platform.database, { jobId: otherJobId }, otherTypeId);
  await test_.platform.database
    .insertInto("task_material")
    .values({ task_id: otherTaskId, stock_item_id: stockItemId as string, quantity: 1 })
    .execute();
  const use = { kind: "use", stockItemId, storageLocationId, quantity: 2 };
  expect(await call(rita, "stock-movement-create", use)).toEqual({ status: 403, refused: "scope" });
  await test_.platform.database
    .insertInto("task_material")
    .values({ task_id: taskId, stock_item_id: stockItemId as string, quantity: 2 })
    .execute();
  expect(await call(rita, "stock-movement-create", use)).toMatchObject({ status: 200 });
  const transfer = {
    kind: "transfer",
    stockItemId,
    fromLocationId: storageLocationId,
    toLocationId: storageLocationId,
  };
  expect(await call(rita, "stock-movement-create", { ...transfer, quantity: 1 })).toEqual({
    status: 403,
    refused: "scope",
  });
  expect(
    await call(rita, "stock-movement-create", {
      kind: "adjustment",
      stockItemId,
      storageLocationId,
      counted: 1,
      reason: "No.",
    }),
  ).toEqual({ status: 403, refused: "scope" });
  expect(await call(stranger, "stock-movement-create", use)).toMatchObject({ status: 403 });
});

test("lets a person keep their own time with assigned-task:write", async () => {
  expect(await call(rita, "time-entry-list", { taskId })).toEqual({ status: 403, refused: "scope" });
  const { staffMemberId } = await result(manager, "staff-create", { name: "Rita", accountId: rita.accountId });
  const { staffMemberId: otherStaffMemberId } = await result(manager, "staff-create", { name: "Rui" });
  expect(await call(rita, "time-entry-list", { taskId })).toEqual({
    status: 200,
    result: { items: [], nextCursor: null },
  });
  expect(await call(rita, "time-entry-start", { taskId, staffMemberId: otherStaffMemberId })).toEqual({
    status: 403,
    refused: "scope",
  });
  const started = await result(rita, "time-entry-start", { taskId, staffMemberId });
  expect(await call(ines, "time-entry-delete", { timeEntryId: started.timeEntryId })).toEqual({
    status: 403,
    refused: "scope",
  });
  expect(await call(rita, "time-entry-delete", { timeEntryId: started.timeEntryId })).toEqual({
    status: 200,
    result: null,
  });
});

test("manages a Party with the Action of its role", async () => {
  const { partyId: supplierId } = await result(manager, "party-create", {
    name: "Fabrics",
    kind: "company",
    roles: ["supplier"],
  });
  expect(await call(administrator, "party-create", { name: "Foams", kind: "company", roles: ["supplier"] })).toEqual({
    status: 403,
    refused: "scope",
  });
  expect(await call(administrator, "party-read", { partyId: supplierId })).toMatchObject({ refused: "scope" });
  expect(await call(administrator, "party-read", { partyId: evaPartyId })).toMatchObject({ status: 200 });
  expect(await call(administrator, "party-read", { partyId: OTHER_ID })).toMatchObject({ status: 409 });
  const otherPartyId = (await result(manager, "job-read", { jobId: otherJobId })).clientPartyId;
  expect(await call(administrator, "party-read", { partyId: otherPartyId })).toMatchObject({ status: 200 });
  expect(await call(administrator, "party-update", { partyId: evaPartyId, roles: ["supplier"] })).toMatchObject({
    refused: "scope",
  });
  const clients = await result(administrator, "party-list", {});
  expect((clients.items as { id: string }[]).map(({ id }) => id)).not.toContain(supplierId);
  expect(await call(administrator, "party-list", { role: "supplier" })).toMatchObject({ refused: "scope" });
  expect(await call(manager, "party-list", { role: "supplier" })).toMatchObject({ status: 200 });
  expect(await call(administrator, "party-merge", { partyId: evaPartyId, mergedPartyId: supplierId })).toMatchObject({
    refused: "scope",
  });
});

test("names no person when the caller has no Email (an account being deleted, in its transaction)", async () => {
  const answer = inTransaction(test_.platform.database, async (transaction) => {
    await onAccountPath(transaction, (database) =>
      database.deleteFrom("account_contact").where("account_id", "=", stranger.accountId).execute(),
    );
    const access = (await onAccountPath(transaction, (database) =>
      readAccess(database, { token: stranger.token, applicationIdentifier: "example" }),
    ))!;
    const server = { ...test_.server, database: transaction };
    const listed = await runPlatformOperation({ server, registry, access, name: "job-list", input: {} });
    throw new Error(JSON.stringify(listed));
  });
  await expect(answer).rejects.toThrow('"status":200');
});

test("lets a referrer read their own codes and commissions", async () => {
  const code = await result(manager, "referral-code-create", { referrerPartyId: evaPartyId, code: "EVA2027" });
  expect(await call(eva, "referral-code-read", { code: "eva2027" })).toMatchObject({ status: 200 });
  expect(await call(eva, "referral-code-read", { referralCodeId: code.id })).toMatchObject({ status: 200 });
  const options = createPlatformOptions(test_.server);
  const commission = await createCommission(
    test_.platform.database,
    { referralCodeId: code.id as string, baseAmount: { amount: 100_000, currency: "EUR" } },
    options.referral,
  );
  expect(await call(eva, "commission-read", { commissionId: commission!.id })).toMatchObject({ status: 200 });
  expect(await call(eva, "commission-list", {})).toMatchObject({ status: 200 });
  expect(await call(eva, "referrer-summary-read", { referrerPartyId: evaPartyId })).toMatchObject({ status: 200 });
});

test("reads an agent's Access of the platform, limited to its Authorizations", async () => {
  const agent = await test_.createCaller("agent", {
    roles: ["manager"],
    type: "artificial-intelligence",
    authorizations: [{ action: "job", way: "read" }],
  });
  const read = (name: string, input: unknown) => call(agent, name, input, "example-platform");
  expect(await read("job-read", { jobId: evaJobId })).toMatchObject({ status: 200 });
  expect(await read("job-create", { clientPartyId: evaPartyId, title: "No" })).toEqual({
    status: 403,
    refused: "authorization",
  });
});

test("shows a manufacturer the jobs accepted and not yet complete, with their items and tasks, prices hidden", async () => {
  const { database } = test_.platform;
  // Eva's job is a draft: not the workshop's yet.
  expect(await call(maker, "job-read", { jobId: evaJobId })).toEqual({ status: 403, refused: "scope" });
  expect(await call(maker, "item-list", { jobId: evaJobId })).toEqual({ status: 403, refused: "scope" });
  const { itemId, labelCode } = await result(manager, "item-create", {
    jobId: evaJobId,
    itemType: "curtain",
    description: "Cushion",
    quantity: 1,
  });
  const quotationId = await addTestQuotation(database, evaJobId, ["sent", "accepted"]);
  expect(await result(maker, "job-read", { jobId: evaJobId })).toMatchObject({ id: evaJobId, discounts: [] });
  expect(await call(maker, "item-list", { jobId: evaJobId })).toMatchObject({ status: 200 });
  expect(await call(maker, "task-list", { jobId: evaJobId })).toMatchObject({ status: 200 });
  expect(await call(maker, "task-read", { taskId })).toMatchObject({ status: 200 });
  // A list asks for an open state: accepted, booked, in progress or delivered.
  // (Otherwise they get their own work as a client: none.)
  const listed = (await result(maker, "job-list", { state: "accepted" })) as { items: { id: string }[] };
  expect(listed.items.map((job) => job.id)).toContain(evaJobId);
  for (const input of [{ state: "draft" }, {}])
    expect(await call(maker, "job-list", input)).toMatchObject({ status: 200, result: { items: [] } });
  // An item, by its id or its label's code.
  expect(await call(maker, "item-read", { itemId })).toMatchObject({ status: 200 });
  const { id: taskTypeId } = await database
    .selectFrom("task_type")
    .select("id")
    .where("identifier", "=", "sewing-test")
    .executeTakeFirstOrThrow();
  const itemTaskId = await addTestTask(database, { itemId: itemId as string }, taskTypeId);
  expect(await call(maker, "task-read", { taskId: itemTaskId })).toMatchObject({ status: 200 });
  expect(await call(maker, "item-label-read", { code: labelCode })).toMatchObject({ status: 200 });
  expect(await call(maker, "item-label-read", { code: "0000-0000" })).toEqual({ status: 403, refused: "scope" });
  expect(await call(maker, "item-read", { itemId: OTHER_ID })).toEqual({ status: 403, refused: "scope" });
  expect(await call(maker, "task-read", { taskId: OTHER_ID })).toEqual({ status: 403, refused: "scope" });
  // Closed (delivered and fully paid) or canceled: done, gone from the workshop's view.
  await database.insertInto("job_closed").values({ job_id: evaJobId }).execute();
  expect(await call(maker, "job-read", { jobId: evaJobId })).toEqual({ status: 403, refused: "scope" });
  await database.deleteFrom("job_closed").where("job_id", "=", evaJobId).execute();
  await database.insertInto("job_canceled").values({ job_id: evaJobId, reason_text: "Test." }).execute();
  expect(await call(maker, "job-read", { jobId: evaJobId })).toEqual({ status: 403, refused: "scope" });
  await database.deleteFrom("job_canceled").where("job_id", "=", evaJobId).execute();
  await database.deleteFrom("quotation").where("id", "=", quotationId).execute();
  // Never more than that: no quotation, no client, no priority, no price.
  expect(await call(maker, "job-create", { clientPartyId: evaPartyId, title: "No" })).toMatchObject({ status: 403 });
  expect(await call(maker, "task-first-put", { taskId })).toMatchObject({ status: 403 });
  expect(await call(maker, "item-update", { itemId, quantity: 2 })).toMatchObject({ status: 403 });
});

test("lets a manufacturer note what it finds on the jobs and tasks it sees, and nowhere else", async () => {
  const { database } = test_.platform;
  const { jobId } = await result(manager, "job-create", { clientPartyId: evaPartyId, title: "Armchair" });
  const { id: taskTypeId } = await database
    .selectFrom("task_type")
    .select("id")
    .where("identifier", "=", "sewing-test")
    .executeTakeFirstOrThrow();
  const jobTaskId = await addTestTask(database, { jobId: jobId as string }, taskTypeId);
  // A draft: not the workshop's to see, so not to note either.
  expect(await call(maker, "job-note-add", { jobId, text: "Frame cracked." })).toEqual({
    status: 403,
    refused: "scope",
  });
  await addTestQuotation(database, jobId as string, ["sent", "accepted"]);
  expect(await result(maker, "job-note-add", { jobId, text: "Frame cracked." })).toMatchObject({
    noteId: expect.any(String),
  });
  expect(await result(maker, "task-update", { taskId: jobTaskId, note: "Needs more foam." })).toMatchObject({
    noteId: expect.any(String),
  });
  expect(await result(maker, "job-read", { jobId })).toMatchObject({ notes: [{ text: "Frame cracked." }] });
  expect(await call(maker, "job-note-add", { jobId: otherJobId, text: "No." })).toEqual({
    status: 403,
    refused: "scope",
  });
  expect(await call(maker, "task-update", { taskId: OTHER_ID, note: "No." })).toMatchObject({ status: 403 });
  // Deleting a note stays the staff's.
  expect(await call(maker, "job-note-delete", { jobId, noteId: OTHER_ID })).toMatchObject({ status: 403 });
});

test("lets a manufacturer receive goods, and nothing else of stock or supplier orders", async () => {
  const { id: stockItemId } = await result(manager, "stock-item-create", {
    name: "Velvet",
    sku: "VEL-TEST",
    unit: "meter",
    minimum: null,
    suppliers: [],
  });
  const { id: storageLocationId } = await test_.platform.database
    .selectFrom("storage_location")
    .select("id")
    .executeTakeFirstOrThrow();
  const { partyId: supplierPartyId } = await result(manager, "party-create", {
    name: "Velvets Lda",
    kind: "company",
    roles: ["supplier"],
  });
  const order = {
    supplierPartyId,
    lines: [{ stockItemId, quantity: 5, unitCostAmount: 1_234 }],
  };
  expect(await call(maker, "supplier-order-create", order)).toMatchObject({ status: 403 });
  const created = await result(manager, "supplier-order-create", order);
  const supplierOrderId = created.id as string;
  await result(manager, "supplier-order-place", { supplierOrderId });
  expect(await call(maker, "supplier-order-place", { supplierOrderId })).toMatchObject({ status: 403 });
  const read = await result(maker, "supplier-order-read", { supplierOrderId });
  // The costs are hidden from them.
  expect(JSON.stringify(read)).not.toContain("1234");
  expect(await call(maker, "supplier-order-list", {})).toMatchObject({ status: 200 });
  const lines = (read.lines as { id: string }[]).map((line) => line.id);
  expect(
    await call(maker, "supplier-order-arrival-record", {
      supplierOrderLineId: lines[0],
      quantity: 5,
      storageLocationId,
    }),
  ).toMatchObject({ status: 200 });
  expect(await call(maker, "stock-item-read", { stockItemId })).toMatchObject({ status: 200 });
  // Arrivals only: no use, transfer or count, no new stock item.
  for (const movement of [
    { kind: "use", stockItemId, storageLocationId, quantity: 1 },
    { kind: "transfer", stockItemId, fromLocationId: storageLocationId, toLocationId: storageLocationId, quantity: 1 },
    { kind: "adjustment", stockItemId, storageLocationId, counted: 1, reason: "No." },
  ])
    expect(await call(maker, "stock-movement-create", movement)).toMatchObject({ status: 403 });
  expect(
    await call(maker, "stock-item-create", { name: "No", sku: "NO", unit: "meter", minimum: null, suppliers: [] }),
  ).toMatchObject({ status: 403 });
});

test("lets a manager do everything but system administration", async () => {
  expect(await call(office, "job-create", { clientPartyId: evaPartyId, title: "Office" })).toMatchObject({
    status: 200,
  });
  expect(await call(office, "configuration-read", {})).toMatchObject({ status: 200 });
  expect(await call(office, "work-type-list", {})).toMatchObject({ status: 200 });
  const { staffMemberId } = await result(office, "staff-create", { name: "Gelson" });
  expect(await call(office, "staff-work-type-set", { staffMemberId, workTypes: ["sewing"] })).toEqual({
    status: 200,
    result: null,
  });
  // Linking staff to Accounts is the administrator's.
  expect(await call(office, "staff-link", { staffMemberId, accountId: office.accountId })).toEqual({
    status: 403,
    refused: "authorization",
  });
  expect(await call(manager, "staff-link", { staffMemberId, accountId: office.accountId })).toMatchObject({
    status: 200,
  });
});
