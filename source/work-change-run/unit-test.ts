import { afterAll, beforeAll, expect, test } from "vitest";
import type { Way } from "@sharadox/account-web-library/way/type";
import { createTermsVersion } from "@sharadox/work-web-library/terms-version-create";
import { createOperationContext } from "@sharadox/work-web-library/operation-context";
import { insertFile } from "@sharadox/file-web-library/file-record";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { runWorkChange, WORK_CHANGES } from "@sharadox/platform-web-library/work-change-run";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformMessage } from "@sharadox/platform-web-library/platform-message/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const COOKIES = { access: "access", current: "access-current" };
const MANAGER: PlatformRole = {
  identifier: "manager",
  actions: Object.fromEntries(PLATFORM_ACTIONS.map((action) => [action.identifier, Object.keys(action.ways) as Way[]])),
};

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let agent: TestPlatformCaller;
let eva: TestPlatformCaller;
let evaPartyId: string;
let termsVersionId: string;
const SHA_256 = "a".repeat(64);
const messages: PlatformMessage[] = [];

/** Calls the API: the agent with its Bearer token, a client from the browser with the session cookie. */
async function api(caller: TestPlatformCaller, path: string, input: unknown = {}) {
  const headers: Record<string, string> =
    caller === agent
      ? { authorization: `Bearer ${caller.token}` }
      : {
          cookie: `${COOKIES.access}=${caller.token}`,
          origin: ORIGIN,
          "user-agent": "Test",
          "x-forwarded-for": "203.0.113.7",
        };
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, { method: "POST", headers, body: JSON.stringify(input) }),
    options,
  );
  const body = await response.json();
  if (response.status !== 200) throw new Error(`${path}: ${response.status} ${JSON.stringify(body)}`);
  return body.result;
}

/** A job of Eva's with two cushions, its quotation sent, then accepted by her through the API. */
async function acceptJob(title: string) {
  const { jobId } = await api(agent, "/api/job/create", { clientPartyId: evaPartyId, title });
  const { itemId } = await api(agent, "/api/item/create", {
    jobId,
    itemType: "cushion",
    description: "Linen",
    quantity: 2,
  });
  await api(agent, "/api/item/price-set", { itemId, unitAmount: 5_000 });
  // Its PDF is the application's to render: a stand-in file here.
  const { fileId } = await insertFile(createPlatformOptions(test_.server).file, {
    thing: "quotation",
    contentType: "application/pdf",
    byteSize: 100,
  });
  const { quotationId } = await api(agent, "/api/quotation/freeze", { jobId, validityDays: 30, termsVersionId });
  await api(agent, "/api/quotation/file-attach", { quotationId, fileId, sha256: SHA_256 });
  await api(agent, "/api/quotation/send", { quotationId });
  await api(eva, "/api/quotation/accept", { quotationId, typedName: "Eva Costa", earlyStart: false });
  return jobId as string;
}

/** The job's payment requests (`job_payment_request`), each with its state. */
async function requestsOf(jobId: string, whole = false) {
  const links = await test_.platform.database
    .selectFrom("job_payment_request")
    .select("payment_request_id")
    .where("job_id", "=", jobId)
    .execute();
  const { items } = await api(agent, "/api/payment-request/list", {
    paymentRequestIds: links.map((link) => link.payment_request_id),
  });
  return whole ? (items as unknown[]) : (items as { state: string }[]).map(({ state }) => state);
}

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, MANAGER],
  });
  options = {
    server: test_.server,
    registry: createPlatformRegistry(test_.server, {
      roleIds: test_.roleIds,
      send: async (message) => void messages.push(message),
    }),
    cookieNames: COOKIES,
  };
  agent = await test_.createCaller("agent", {
    roles: ["manager"],
    type: "artificial-intelligence",
    authenticatedAt: new Date(Date.now() + 60_000),
  });
  eva = await test_.createCaller("eva");
  ({ partyId: evaPartyId } = await api(agent, "/api/party/create", {
    name: "Eva Costa",
    kind: "person",
    roles: ["client"],
    emails: ["eva@example.com"],
  }));
  await api(agent, "/api/party/link", { partyId: evaPartyId, accountId: eva.accountId });
  const { fileId } = await insertFile(createPlatformOptions(test_.server).file, {
    thing: "terms",
    contentType: "application/pdf",
    byteSize: 100,
  });
  termsVersionId = await createTermsVersion(test_.platform.database as never, {
    identifier: "2027-01",
    localeIdentifier: "pt",
    sha256: SHA_256,
    fileId,
  });
});
afterAll(() => test_.close());

test("accepting asks for the deposit; finishing the last task sends the request before delivery", async () => {
  const jobId = await acceptJob("Curtains");
  expect(await requestsOf(jobId)).toEqual(["sent", "draft"]);
  expect(messages.map(({ identifier }) => identifier)).toContain("payment-requested");
  // Sending through the registry tells the client (the flow's `runMessageChange`).
  expect(messages.map(({ identifier }) => identifier)).toContain("quotation-sent");
  const [deposit] = await requestsOf(jobId, true);
  await api(agent, "/api/payment/record", {
    payerPartyId: evaPartyId,
    amount: (deposit as { owed: unknown }).owed,
    method: "cash",
    reference: "Receipt 1",
    paymentRequestIds: [(deposit as { id: string }).id],
  });
  const { items: tasks } = await api(agent, "/api/task/list", { jobId });
  for (const task of tasks as { id: string; itemId: string | null }[]) {
    if (!task.itemId) continue;
    await api(agent, "/api/task/start", { taskId: task.id }).catch(() => undefined);
    await api(agent, "/api/task/finish", { taskId: task.id });
  }
  expect(await requestsOf(jobId)).toEqual(["paid", "sent"]);
});

test("canceling a job cancels its open requests", async () => {
  const jobId = await acceptJob("Cushions");
  await api(agent, "/api/job/cancel", { jobId, reason: "The client changed their mind." });
  expect(await requestsOf(jobId)).toEqual(["canceled", "canceled"]);
});

test("runs an operation straight on the server's database too", async () => {
  const jobId = await acceptJob("Pillows");
  const read = options.registry!.byName.get("job-read")!;
  const context = createOperationContext({ accountId: agent.accountId, roleIds: [], person: null });
  expect(await read.run({ database: test_.platform.database, input: { jobId }, context })).toMatchObject({ id: jobId });
});

test("records who made a change in its audit columns", async () => {
  const { jobId } = await api(agent, "/api/job/create", { clientPartyId: evaPartyId, title: "Blinds" });
  const job = await test_.platform.database
    .selectFrom("job")
    .select("created_by")
    .where("id", "=", jobId)
    .executeTakeFirstOrThrow();
  expect(job.created_by).toEqual(expect.any(String));
});

test("runs any other operation as it is, and a change of nothing there without the flow", async () => {
  expect(Object.keys(WORK_CHANGES)).toContain("task-finish");
  const flow = { options: {} as never, hooks: {} };
  expect(await runWorkChange(test_.platform.database, flow, "job-read", {}, async () => "read")).toBe("read");
  const missing = "0195f2a4-0000-7000-8000-000000000001";
  for (const [name, input] of [
    ["task-finish", { taskId: missing }],
    ["item-cancel", { itemId: missing }],
    ["task-create", { itemId: missing }],
    ["approval-approve", { approvalId: missing }],
  ] as const)
    expect(await runWorkChange(test_.platform.database, flow, name, input, async () => "refused")).toBe("refused");
});
