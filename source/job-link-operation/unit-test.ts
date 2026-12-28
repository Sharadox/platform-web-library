import { afterAll, beforeAll, expect, test } from "vitest";
import { inTransaction } from "@sharadox/database-web-library/transaction";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import {
  acceptTestJob,
  createTestAddress,
  createTestReferral,
} from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestAcceptedJob, TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const COOKIES = { access: "__Secure-development-access", current: "__Secure-development-access-current" };

const MANAGER: PlatformRole = {
  identifier: "manager",
  actions: Object.fromEntries(PLATFORM_ACTIONS.map((action) => [action.identifier, Object.keys(action.ways) as Way[]])),
};
const MANUFACTURER: PlatformRole = {
  identifier: "manufacturer",
  actions: {
    "assigned-task": ["read", "write"],
    "open-job": ["read"],
    stock: ["read"],
    "stock-arrival": ["create", "read"],
  },
};

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let agent: TestPlatformCaller;
let maker: TestPlatformCaller;
let eva: TestPlatformCaller;
let stranger: TestPlatformCaller;
let job: TestAcceptedJob;
let other: TestAcceptedJob;
let referralCodeId: string;
let appointmentId: string;

/** An agent's call (a Bearer Access) or a browser's (the session cookie), answered as the API answers it. */
const request = async (caller: TestPlatformCaller, path: string, input: unknown) => {
  const human = caller !== agent;
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: human
        ? { cookie: `${COOKIES.access}=${caller.token}`, origin: ORIGIN }
        : { authorization: `Bearer ${caller.token}` },
      body: JSON.stringify(input),
    }),
    options,
  );
  return { status: response.status, body: await response.json() };
};
const result = async (caller: TestPlatformCaller, path: string, input: unknown) => {
  const answer = await request(caller, path, input);
  if (answer.status !== 200) throw new Error(`${path}: ${JSON.stringify(answer)}`);
  return answer.body.result;
};

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, MANAGER, MANUFACTURER],
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server), cookieNames: COOKIES };
  agent = await test_.createCaller("agent", { roles: ["manager"], type: "artificial-intelligence" });
  maker = await test_.createCaller("nilson", { roles: ["manufacturer"] });
  eva = await test_.createCaller("eva");
  stranger = await test_.createCaller("stranger");
  const flowTest = {
    server: test_.server,
    flow: createPlatformFlow(test_.server, { roleIds: test_.roleIds }),
  } as unknown as TestPlatformFlow;
  job = await acceptTestJob(flowTest, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }], {
    prepare: async ({ jobId }) => ({ referralCodeId } = await createTestReferral(flowTest, jobId)),
  });
  other = await acceptTestJob(flowTest, [{ itemType: "cushion", quantity: 1, unitAmount: 5_000 }]);
  await result(agent, "/api/party/link", { partyId: job.clientPartyId, accountId: eva.accountId });
  const addressId = await createTestAddress(flowTest);
  const from = new Date("2027-03-02T09:00:00Z");
  ({ id: appointmentId } = await result(agent, "/api/appointment/create", {
    addressId,
    outsideWorkingHours: true,
    startsAt: from.toISOString(),
    endsAt: new Date(from.getTime() + 3_600_000).toISOString(),
  }));
  await test_.platform.database
    .insertInto("task_appointment")
    .values({ task_id: job.taskIds[0]!, appointment_id: appointmentId })
    .execute();
});
afterAll(() => test_.close());

test("lists a job's payment requests, with the moment of their schedule step, to staff and to its client", async () => {
  const listed = await result(agent, "/api/job/payment-request-list", { jobId: job.jobId });
  expect(listed.nextCursor).toBeNull();
  expect(listed.items.map(({ moment }: { moment: string }) => moment)).toEqual(["acceptance", "before-delivery"]);
  expect(listed.items[0].request).toMatchObject({ id: expect.any(String), payerPartyId: job.clientPartyId });
  expect(listed.items[0].request.amount.amount).toEqual(expect.any(Number));
  expect(await result(eva, "/api/job/payment-request-list", { jobId: job.jobId })).toEqual(listed);
  expect((await result(agent, "/api/job/payment-request-list", { jobId: other.jobId })).items).toHaveLength(2);
});

test("lists a job's invoices and appointments", async () => {
  const [{ request }] = (await result(agent, "/api/job/payment-request-list", { jobId: job.jobId })).items;
  await result(agent, "/api/payment/record", {
    payerPartyId: job.clientPartyId,
    amount: request.owed,
    method: "cash",
    reference: "Cash at the shop",
    paymentRequestIds: [request.id],
  });
  const invoices = await result(agent, "/api/job/invoice-list", { jobId: job.jobId });
  expect(invoices.items).toEqual([expect.objectContaining({ customerPartyId: job.clientPartyId })]);
  expect(await result(eva, "/api/job/invoice-list", { jobId: job.jobId })).toEqual(invoices);
  expect((await result(agent, "/api/job/invoice-list", { jobId: other.jobId })).items).toEqual([]);
  const appointments = await result(agent, "/api/job/appointment-list", { jobId: job.jobId });
  expect(appointments.items).toEqual([
    { taskIds: [job.taskIds[0]], appointment: expect.objectContaining({ id: appointmentId }) },
  ]);
  expect(await result(eva, "/api/job/appointment-list", { jobId: job.jobId })).toEqual(appointments);
  expect((await result(agent, "/api/job/appointment-list", { jobId: other.jobId })).items).toEqual([]);
});

test("reads a job's referral: the code, how it arrived and its commission, to staff only", async () => {
  const referral = await result(agent, "/api/job/referral-read", { jobId: job.jobId });
  expect(referral).toEqual({
    referralCodeId,
    arrived: "manual",
    code: expect.objectContaining({ id: referralCodeId, code: "ANA2027" }),
    commission: expect.objectContaining({ id: expect.any(String) }),
  });
  expect(await result(agent, "/api/job/referral-read", { jobId: other.jobId })).toBeNull();
  expect((await request(eva, "/api/job/referral-read", { jobId: job.jobId })).status).toBe(403);
});

// The client's coupon field stayed after a code was applied: the quotation page had no way to know the job's code.
test("reads a job's applied code and the discount it gives, to its client too (never whose it is or what it earns)", async () => {
  const applied = { code: "ANA2027", discount: expect.anything() };
  expect(await result(eva, "/api/job/referral-code-read", { jobId: job.jobId })).toEqual(applied);
  expect(Object.keys(await result(agent, "/api/job/referral-code-read", { jobId: job.jobId })).sort()).toEqual([
    "code",
    "discount",
  ]);
  expect(await result(agent, "/api/job/referral-code-read", { jobId: other.jobId })).toBeNull();
  expect((await request(eva, "/api/job/referral-code-read", { jobId: other.jobId })).status).toBe(403);
  expect((await request(stranger, "/api/job/referral-code-read", { jobId: job.jobId })).status).toBe(403);
});

test("says whether the code arrived by a remembered link or a typed coupon", async () => {
  const database = test_.platform.database;
  const { id } = await database
    .selectFrom("job_referral")
    .select("id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  for (const [from, to] of [
    ["job_referral_manual", "job_referral_link"],
    ["job_referral_link", "job_referral_coupon"],
  ] as const) {
    await inTransaction(database, async (transaction) => {
      await transaction.deleteFrom(from).where("job_referral_id", "=", id).execute();
      await transaction.insertInto(to).values({ job_referral_id: id }).execute();
    });
    const { arrived } = await result(agent, "/api/job/referral-read", { jobId: job.jobId });
    expect(arrived).toBe(to === "job_referral_link" ? "link" : "coupon");
  }
  // Before its commission is made.
  await database.deleteFrom("job_commission").where("job_id", "=", job.jobId).execute();
  expect((await result(agent, "/api/job/referral-read", { jobId: job.jobId })).commission).toBeNull();
});

test("refuses another client's job, and never shows a manufacturer the job's money", async () => {
  for (const path of ["/api/job/payment-request-list", "/api/job/invoice-list", "/api/job/appointment-list"]) {
    expect((await request(eva, path, { jobId: other.jobId })).status).toBe(403);
    expect((await request(stranger, path, { jobId: job.jobId })).status).toBe(403);
    expect((await request(maker, path, { jobId: job.jobId })).status).toBe(403);
  }
  expect((await request(maker, "/api/job/referral-read", { jobId: job.jobId })).status).toBe(403);
});

test("requests a payment for a job by hand: the job's client pays, the request is the job's, a draft until sent", async () => {
  const before = await result(agent, "/api/job/payment-request-list", { jobId: other.jobId });
  const made = await result(agent, "/api/job/payment-request-create", {
    jobId: other.jobId,
    amount: { amount: 2_500, currency: "EUR" },
    dueDate: "2027-04-01",
  });
  expect(made).toMatchObject({
    payerPartyId: other.clientPartyId,
    state: "draft",
    dueDate: "2027-04-01",
    amount: { amount: 2_500, currency: "EUR" },
  });
  const after = await result(agent, "/api/job/payment-request-list", { jobId: other.jobId });
  expect(after.items).toHaveLength(before.items.length + 1);
  // Made by hand: no schedule step's moment.
  expect(after.items.at(-1)).toMatchObject({ request: { id: made.id }, moment: null });
  // Staff's only: never the client, a stranger or the workshop; a job that isn't there is refused.
  const input = { jobId: other.jobId, amount: { amount: 100, currency: "EUR" }, dueDate: "2027-04-01" };
  for (const caller of [eva, stranger, maker])
    expect((await request(caller, "/api/job/payment-request-create", input)).status).toBe(403);
  const missing = await request(agent, "/api/job/payment-request-create", {
    ...input,
    jobId: "01890000-0000-7000-8000-000000000000",
  });
  expect(missing.body.refused).toBe("job-missing");
  // A refused request (no amount) is neither made nor linked.
  const refused = await request(agent, "/api/job/payment-request-create", {
    ...input,
    amount: { amount: 0, currency: "EUR" },
  });
  expect(refused.body.refused).toBe("amount-invalid");
  expect((await result(agent, "/api/job/payment-request-list", { jobId: other.jobId })).items).toHaveLength(
    after.items.length,
  );
});
