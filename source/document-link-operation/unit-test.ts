import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createDocumentLink } from "@sharadox/platform-web-library/document-link-create";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createPlatformOpenApi } from "@sharadox/platform-web-library/platform-open-api";
import { createPlatformLlmsText } from "@sharadox/platform-web-library/platform-llms-text";
import { acceptTestJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestAcceptedJob, TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const COOKIES = { access: "__Secure-development-access", current: "__Secure-development-access-current" };
const DAY = 86_400_000;

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let job: TestAcceptedJob;
let requestId: string;
let requestLink: string;
let quotationLink: string;
let expiredLink: string;
const limit = vi.fn(async () => null as number | null);

/** What anyone holding an email's link sends: no Access, no cookie. */
const request = async (path: string, input: unknown, headers: Record<string, string> = {}) => {
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, { method: "POST", headers, body: JSON.stringify(input) }),
    options,
  );
  return { status: response.status, headers: response.headers, body: await response.json() };
};

beforeAll(async () => {
  test_ = await createTestPlatformServer();
  options = { server: test_.server, registry: createPlatformRegistry(test_.server), cookieNames: COOKIES, limit };
  const flowTest = {
    server: test_.server,
    flow: createPlatformFlow(test_.server, { roleIds: test_.roleIds }),
  } as unknown as TestPlatformFlow;
  job = await acceptTestJob(flowTest, [{ itemType: "cushion", quantity: 1, unitAmount: 12_300 }]);
  const [deposit] = await listJobPaymentRequests(test_.server.database, job.jobId, flowTest.flow.options.payment);
  requestId = deposit!.request.id;
  const expiresAt = new Date(Date.now() + 60 * DAY);
  const { database } = test_.platform;
  requestLink = await createDocumentLink(database, { type: "payment-request", subjectId: requestId, expiresAt });
  quotationLink = await createDocumentLink(database, { type: "quotation", subjectId: job.quotationId, expiresAt });
  expiredLink = await createDocumentLink(database, {
    type: "payment-request",
    subjectId: requestId,
    expiresAt: new Date(Date.now() - DAY),
  });
});
afterAll(() => test_.close());

test("reads the one thing an email's link opens, without signing in", async () => {
  const read = await request("/api/document-link/read", { link: requestLink });
  expect(read.status).toBe(200);
  expect(read.headers.get("cache-control")).toBe("no-store");
  expect(read.body.result).toMatchObject({
    type: "payment-request",
    subjectId: requestId,
    expiresAt: expect.any(String),
    document: { id: requestId, owed: { amount: expect.any(Number), currency: "EUR" } },
  });
  const quotation = await request("/api/document-link/read", { link: quotationLink });
  expect(quotation.body.result).toMatchObject({ type: "quotation", document: { id: job.quotationId } });
  // The rate limit is asked about every call, by address (no account, no Access).
  expect(limit).toHaveBeenCalledWith({
    operation: "document-link-read",
    accountId: null,
    accessId: null,
    clientAddress: "unknown",
  });
});

test("pays a payment request through its link with a checkout returning to the platform", async () => {
  const paid = await request("/api/document-link/checkout-create", {
    link: requestLink,
    locale: "en",
    successUrl: `${ORIGIN}/en/payment-request/${requestId}`,
    cancelUrl: `${ORIGIN}/en/payment-request/${requestId}`,
  });
  expect(paid).toMatchObject({
    status: 200,
    body: { result: { url: expect.any(String), methods: expect.any(Array) } },
  });
  expect(
    await request("/api/document-link/checkout-create", {
      link: requestLink,
      locale: "en",
      successUrl: "https://elsewhere.example.com/thanks",
      cancelUrl: `${ORIGIN}/en`,
    }),
  ).toMatchObject({ status: 409, body: { refused: "return-address-invalid" } });
  expect(
    await request("/api/document-link/checkout-create", {
      link: quotationLink,
      locale: "en",
      successUrl: `${ORIGIN}/en`,
      cancelUrl: `${ORIGIN}/en`,
    }),
  ).toMatchObject({ status: 409, body: { refused: "link-missing" } });
});

test("refuses a link that is unknown, expired or malformed, and waits when the limit says so", async () => {
  for (const link of ["nothing", expiredLink])
    expect(await request("/api/document-link/read", { link })).toMatchObject({
      status: 409,
      body: { refused: "link-missing" },
    });
  expect((await request("/api/document-link/read", {})).status).toBe(400);
  limit.mockResolvedValueOnce(30);
  const waited = await request("/api/document-link/read", { link: requestLink });
  expect(waited.status).toBe(429);
  expect(waited.headers.get("retry-after")).toBe("30");
  // Every other operation still needs an Access.
  expect((await request("/api/payment-request/read", { paymentRequestId: requestId })).status).toBe(401);
});

test("documents the link operations as needing no Access", () => {
  const document = createPlatformOpenApi(options.registry, { title: "Test", version: "0.1.0" }) as {
    paths: Record<string, { post: { security?: unknown[]; "x-platform-access": string[] } }>;
  };
  expect(document.paths["/api/document-link/read"]!.post.security).toEqual([]);
  expect(document.paths["/api/document-link/read"]!.post["x-platform-access"]).toEqual(["link"]);
  expect(document.paths["/api/job/read"]!.post.security).toBeUndefined();
  const text = createPlatformLlmsText(options.registry, { title: "Test", summary: "A test." });
  expect(text).toContain("`/api/document-link/read` (the email's link, no Access)");
});
