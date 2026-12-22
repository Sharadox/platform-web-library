import { afterAll, beforeAll, expect, test } from "vitest";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { acceptTestJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { createPaymentLinkOperations } from "@sharadox/platform-web-library/payment-link-operation";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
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
let job: TestAcceptedJob;
let other: TestAcceptedJob;
let requestId: string;
let otherRequestId: string;

const request = async (caller: TestPlatformCaller, path: string, input: unknown) => {
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers:
        caller === agent
          ? { authorization: `Bearer ${caller.token}` }
          : { cookie: `${COOKIES.access}=${caller.token}`, origin: ORIGIN },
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
const firstRequest = async (jobId: string) =>
  (await result(agent, "/api/job/payment-request-list", { jobId })).items[0].request;

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, MANAGER, MANUFACTURER],
    paymentMethods: (amount) => (amount.amount > 50_000 ? ["bank-transfer", "card"] : ["card", "mb-way"]),
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server), cookieNames: COOKIES };
  agent = await test_.createCaller("agent", { roles: ["manager"], type: "artificial-intelligence" });
  maker = await test_.createCaller("nilson", { roles: ["manufacturer"] });
  eva = await test_.createCaller("eva");
  const flowTest = {
    server: test_.server,
    flow: createPlatformFlow(test_.server, { roleIds: test_.roleIds }),
  } as unknown as TestPlatformFlow;
  job = await acceptTestJob(flowTest, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
  other = await acceptTestJob(flowTest, [{ itemType: "cushion", quantity: 1, unitAmount: 5_000 }]);
  await result(agent, "/api/party/link", { partyId: job.clientPartyId, accountId: eva.accountId });
  requestId = (await firstRequest(job.jobId)).id;
  otherRequestId = (await firstRequest(other.jobId)).id;
});
afterAll(() => test_.close());

test("lists the payment methods offered for what a request owes and its payer, to staff and its payer", async () => {
  const offered = await result(agent, "/api/payment/method-read", { paymentRequestId: requestId });
  expect(offered).toEqual({
    owed: { amount: expect.any(Number), currency: "EUR" },
    payerKind: "consumer",
    methods: ["card", "mb-way"],
  });
  expect(await result(eva, "/api/payment/method-read", { paymentRequestId: requestId })).toEqual(offered);
  expect((await request(eva, "/api/payment/method-read", { paymentRequestId: otherRequestId })).status).toBe(403);
  expect((await request(maker, "/api/payment/method-read", { paymentRequestId: requestId })).status).toBe(403);
  expect(
    await request(agent, "/api/payment/method-read", { paymentRequestId: "0195f2a4-0000-7000-8000-000000000001" }),
  ).toMatchObject({ status: 409, body: { refused: "payment-request-missing" } });
});

test("lists payments without an invoice, then the invoices of a payment and the payments of an invoice", async () => {
  const owed = (await firstRequest(other.jobId)).owed;
  // A payment placed on no request: nothing plans its invoice.
  const { id: loose } = await result(agent, "/api/payment/record", {
    payerPartyId: other.clientPartyId,
    amount: { amount: 1_000, currency: "EUR" },
    method: "cash",
    reference: "Left at the shop",
  });
  const { id: paid } = await result(agent, "/api/payment/record", {
    payerPartyId: other.clientPartyId,
    amount: owed,
    method: "cash",
    reference: "Paid at the shop",
    paymentRequestIds: [otherRequestId],
  });
  const uninvoiced = await result(agent, "/api/payment/uninvoiced-list", {});
  expect(uninvoiced.items.map(({ id }: { id: string }) => id)).toEqual([loose]);
  expect(uninvoiced.items[0].amount).toEqual({ amount: 1_000, currency: "EUR" });
  expect((await result(agent, "/api/payment/uninvoiced-list", { limit: 1 })).items).toHaveLength(1);
  const links = await result(agent, "/api/payment/invoice-list", { paymentId: paid });
  expect(links.items).toEqual([{ paymentId: paid, invoiceId: expect.any(String) }]);
  expect(await result(agent, "/api/payment/invoice-list", { invoiceId: links.items[0].invoiceId })).toEqual(links);
  expect((await result(agent, "/api/payment/invoice-list", { paymentId: loose })).items).toEqual([]);
  expect((await request(agent, "/api/payment/invoice-list", {})).status).toBe(400);
  expect((await request(eva, "/api/payment/invoice-list", { paymentId: paid })).status).toBe(403);
  expect((await request(eva, "/api/payment/uninvoiced-list", {})).status).toBe(403);
  expect((await request(maker, "/api/payment/uninvoiced-list", {})).status).toBe(403);
});

test("refuses a payer the payments' options can't read, and offers cards when the company says nothing", async () => {
  const operations = createPaymentLinkOperations({
    ...createPlatformOptions(test_.server),
    payment: { ...createPlatformOptions(test_.server).payment, readPayer: undefined, methods: undefined },
  });
  await expect(
    operations["payment-method-read"].run(test_.platform.database, { paymentRequestId: requestId }),
  ).rejects.toMatchObject({ reason: "payer-missing" });
  // Without the company's methods, cards only (payment-web-library's default).
  const defaults = createPaymentLinkOperations({
    ...createPlatformOptions(test_.server),
    payment: { ...createPlatformOptions(test_.server).payment, methods: undefined },
  });
  expect(
    (await defaults["payment-method-read"].run(test_.platform.database, { paymentRequestId: requestId })).methods,
  ).toEqual(["card"]);
});
