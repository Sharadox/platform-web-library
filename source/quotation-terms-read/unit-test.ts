import { afterAll, beforeAll, expect, test } from "vitest";
import type { Way } from "@sharadox/account-web-library/way/type";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { readQuotationTerms } from "@sharadox/platform-web-library/quotation-terms-read";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const COOKIES = { access: "access", current: "access-current" };
const MANAGER: PlatformRole = {
  identifier: "manager",
  actions: Object.fromEntries(PLATFORM_ACTIONS.map((action) => [action.identifier, Object.keys(action.ways) as Way[]])),
};
const VERSION = EXAMPLE_PLATFORM_CONFIGURATION.documents.terms.version;

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let agent: TestPlatformCaller;
let eva: TestPlatformCaller;
let evaPartyId: string;

/** Calls the API: the agent with its Bearer token, a client from the browser with the session cookie. */
async function call(caller: TestPlatformCaller, path: string, input: unknown = {}, on = options) {
  const headers: Record<string, string> =
    caller === agent
      ? { authorization: `Bearer ${caller.token}` }
      : { cookie: `${COOKIES.access}=${caller.token}`, origin: ORIGIN, "user-agent": "Test" };
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, { method: "POST", headers, body: JSON.stringify(input) }),
    on,
  );
  return { status: response.status, body: (await response.json()) as { result?: never; refused?: string } };
}
async function api(caller: TestPlatformCaller, path: string, input: unknown = {}) {
  const answer = await call(caller, path, input);
  expect(answer.status, `${path}: ${JSON.stringify(answer.body)}`).toBe(200);
  return answer.body.result!;
}

/** A priced job of a client's, ready to quote. */
async function pricedJob(clientPartyId: string) {
  const { jobId } = await api(agent, "/api/job/create", { clientPartyId, title: "Cushions" });
  const { itemId } = await api(agent, "/api/item/create", {
    jobId,
    itemType: "cushion",
    description: "Linen",
    quantity: 2,
  });
  await api(agent, "/api/item/price-set", { itemId, unitAmount: 5_000 });
  return jobId as string;
}

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, MANAGER],
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server), cookieNames: COOKIES };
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
    language: "en",
  }));
  await api(agent, "/api/party/link", { partyId: evaPartyId, accountId: eva.accountId });
});
afterAll(() => test_.close());

test("reads the company's current terms version in the client's language", async () => {
  const jobId = await pricedJob(evaPartyId);
  const english = await test_.platform.database
    .selectFrom("terms_version")
    .select("id")
    .where("identifier", "=", VERSION)
    .where("locale_identifier", "=", "en")
    .executeTakeFirstOrThrow();
  expect(await readQuotationTerms(test_.server, jobId)).toBe(english.id);
  const older = {
    ...test_.server.configuration.documents,
    terms: { ...test_.server.configuration.documents.terms, version: "1999-01" },
  };
  const elsewhere: PlatformServer = {
    ...test_.server,
    configuration: { ...test_.server.configuration, documents: older },
  };
  await expect(readQuotationTerms(elsewhere, jobId)).rejects.toMatchObject({ reason: "terms-version-missing" });
  expect(await readQuotationTerms(test_.server, "0195f2a4-0000-7000-8000-000000000001")).toBeUndefined();
});

test("Send freezes the quotation under the current terms, so the client can accept it", async () => {
  const jobId = await pricedJob(evaPartyId);
  const { quotationId } = await api(agent, "/api/quotation/freeze", { jobId, validityDays: 30 });
  await api(agent, "/api/quotation/send", { quotationId });
  const quotation = (await api(eva, "/api/quotation/read", { quotationId })) as {
    terms: { identifier: string; localeIdentifier: string } | null;
  };
  expect(quotation.terms).toMatchObject({ identifier: VERSION, localeIdentifier: "en" });
  await api(eva, "/api/quotation/accept", { quotationId, typedName: "Eva Costa", earlyStart: false });
});

test("without the current terms recorded in the client's language, Send refuses in words", async () => {
  const jobId = await pricedJob(evaPartyId);
  const terms = { ...test_.server.configuration.documents.terms, version: "1999-01" };
  const server: PlatformServer = {
    ...test_.server,
    configuration: {
      ...test_.server.configuration,
      documents: { ...test_.server.configuration.documents, terms },
    },
  };
  const answer = await call(
    agent,
    "/api/quotation/freeze",
    { jobId, validityDays: 30 },
    {
      ...options,
      server,
      registry: createPlatformRegistry(server),
    },
  );
  expect(answer.body.refused).toBe("terms-version-missing");
  // A job that doesn't exist is still the freeze's own refusal.
  const missing = await call(agent, "/api/quotation/freeze", {
    jobId: "0195f2a4-0000-7000-8000-000000000001",
    validityDays: 30,
  });
  expect(missing.body.refused).toBe("job-missing");
});
