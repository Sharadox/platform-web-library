import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import {
  createJobReferralOperations,
  REFERRAL_CODE_REQUEST_MESSAGE,
} from "@sharadox/platform-web-library/job-referral-operation";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { OWNER_ROLE_CONFIGURATION } from "@sharadox/platform-web-library/test-owner-role-configuration";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let manager: TestPlatformCaller;
let manufacturer: TestPlatformCaller;
let client: TestPlatformCaller;
let stranger: TestPlatformCaller;
let referrer: TestPlatformCaller;
let clientPartyId: string;
let referrerPartyId: string;
let jobId: string;

type Answer = { status: number; body: { result?: Record<string, never>; refused?: string; detail?: unknown } };
const call = async (caller: TestPlatformCaller, path: string, input: unknown = {}): Promise<Answer> => {
  const response = await answerPlatformApi(
    new Request(`https://platform.example.com${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${caller.token}` },
      body: JSON.stringify(input),
    }),
    options,
  );
  return { status: response.status, body: await response.json() };
};
const result = async (caller: TestPlatformCaller, path: string, input: unknown = {}) => {
  const answer = await call(caller, path, input);
  expect(answer.status, JSON.stringify(answer.body)).toBe(200);
  return answer.body.result as unknown as Record<string, unknown>;
};
const discounts = () => test_.platform.database.selectFrom("discount_referral").select("discount_id").execute();

beforeAll(async () => {
  test_ = await createTestPlatformServer(OWNER_ROLE_CONFIGURATION);
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" as const, authenticatedAt: new Date(Date.now() + 60_000) };
  manager = await test_.createCaller("vera", { ...agent, roles: ["manager"] });
  manufacturer = await test_.createCaller("nilson", { ...agent, roles: ["manufacturer"] });
  client = await test_.createCaller("lia", agent);
  stranger = await test_.createCaller("rui", agent);
  referrer = await test_.createCaller("ana", agent);
  const database = test_.platform.database;
  clientPartyId = await createParty(database, { name: "Lia", kind: "person", roles: ["client"] });
  await linkParty(database, { partyId: clientPartyId, accountId: client.accountId });
  referrerPartyId = await createParty(database, { name: "Ana Reis", kind: "person", roles: ["referrer"] });
  await linkParty(database, { partyId: referrerPartyId, accountId: referrer.accountId });
  await result(manager, "/api/referral-code/create", {
    referrerPartyId,
    code: "ANA2027",
    ways: ["coupon"],
    discount: { basisPoints: 1000 },
  });
  await result(manager, "/api/referral-code/create", {
    referrerPartyId,
    code: "FIFTY2027",
    discount: { amount: { amount: 5000, currency: "EUR" } },
  });
  await result(manager, "/api/referral-code/create", {
    referrerPartyId,
    code: "ZERO2027",
    discount: { basisPoints: 0 },
  });
  ({ jobId } = (await result(manager, "/api/job/create", { clientPartyId, title: "Curtains" })) as { jobId: string });
  await result(manager, "/api/item/create", { jobId, itemType: "curtain", description: "Linen", quantity: 2 });
});
afterAll(() => test_.close());

test("a client types a code on their quotation: its discount joins the job, and a new version is sent", async () => {
  const { quotationId: first } = (await result(manager, "/api/quotation/freeze", { jobId, validityDays: 30 })) as {
    quotationId: string;
  };
  await result(manager, "/api/quotation/send", { quotationId: first });
  const set = await result(client, "/api/job/referral-set", { jobId, code: "ana2027" });
  expect(set).toEqual({
    referralCodeId: expect.any(String),
    code: "ANA2027",
    arrival: "coupon",
    discount: { basisPoints: 1000 },
    quotationId: expect.any(String),
  });
  expect(set.quotationId).not.toBe(first);
  const totals = (await result(manager, "/api/job/total-read", { jobId })) as { total: { amount: number } };
  expect(totals.total.amount).toBe(21_600);
  const quotations = (await result(client, "/api/quotation/list", { jobId })) as { items: { quotationId: string }[] };
  expect(quotations.items.length).toBe(2);
  // A remembered link never replaces it; the code allows only typing anyway.
  expect((await call(client, "/api/job/referral-set", { jobId, code: "ANA2027", arrival: "link" })).body).toEqual({
    refused: "job-referral-taken",
    detail: { jobId },
  });
  // Clients never set it as staff do.
  expect((await call(client, "/api/job/referral-set", { jobId, code: "ANA2027", arrival: "manual" })).status).toBe(403);
});

test("staff set any code by hand, replacing the one before and its discount; taking it away", async () => {
  // A coupon the client gave staff is stored as a coupon, in its own table.
  const set = await result(manager, "/api/job/referral-set", { jobId, code: "ZERO2027", arrival: "coupon" });
  expect(set).toMatchObject({ code: "ZERO2027", arrival: "coupon", discount: { basisPoints: 0 } });
  expect(
    await test_.platform.database
      .selectFrom("job_referral_coupon")
      .innerJoin("job_referral", "job_referral.id", "job_referral_coupon.job_referral_id")
      .select("job_referral.job_id")
      .execute(),
  ).toEqual([{ job_id: jobId }]);
  // Said as nothing, or as a link staff can't have, it was set by hand.
  expect(await result(manager, "/api/job/referral-set", { jobId, code: "ZERO2027", arrival: "link" })).toMatchObject({
    arrival: "manual",
  });
  // A zero discount adds none, and the one before is gone.
  expect(await discounts()).toEqual([]);
  expect(await result(manager, "/api/job/referral-set", { jobId, code: "ANA2027" })).toMatchObject({
    arrival: "manual",
  });
  expect(await discounts()).toHaveLength(1);
  // A discount of an amount takes that amount off.
  expect(await result(manager, "/api/job/referral-set", { jobId, code: "FIFTY2027" })).toMatchObject({
    discount: { amount: { amount: 5000 } },
  });
  const totals = (await result(manager, "/api/job/total-read", { jobId })) as { total: { amount: number } };
  expect(totals.total.amount).toBe(19_000);
  expect(await result(client, "/api/job/referral-delete", { jobId })).toEqual({ quotationId: expect.any(String) });
  expect(await discounts()).toEqual([]);
  expect((await call(manager, "/api/job/referral-delete", { jobId })).body).toEqual({
    refused: "job-referral-missing",
    detail: { jobId },
  });
});

test("refuses a code that may not refer, a job already accepted, and other people's jobs", async () => {
  expect((await call(client, "/api/job/referral-set", { jobId, code: "NOPE2027" })).body).toEqual({
    refused: "referral-code-missing",
  });
  const draftJob = (await result(manager, "/api/job/create", { clientPartyId, title: "Cushions" })) as {
    jobId: string;
  };
  // Without an open quotation, nothing is sent again.
  expect(await result(manager, "/api/job/referral-set", { jobId: draftJob.jobId, code: "ANA2027" })).toMatchObject({
    quotationId: null,
  });
  const accepted = await createTestAcceptedJob({ server: test_.server } as TestPlatformFlow, [
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
  ]);
  expect((await call(manager, "/api/job/referral-set", { jobId: accepted.jobId, code: "ANA2027" })).body).toMatchObject(
    {
      refused: "job-accepted",
    },
  );
  expect((await call(manager, "/api/job/referral-delete", { jobId: accepted.jobId })).body).toMatchObject({
    refused: "job-accepted",
  });
  for (const caller of [stranger, manufacturer]) {
    expect((await call(caller, "/api/job/referral-set", { jobId, code: "ANA2027" })).status).toBe(403);
    expect((await call(caller, "/api/job/referral-delete", { jobId })).status).toBe(403);
  }
});

test("a referrer asks for a code: a lead for staff, or a code at once with self-service", async () => {
  const asked = await result(referrer, "/api/referral-code/request");
  expect(asked).toEqual({ referralCodeId: null, code: null, leadId: expect.any(String) });
  const lead = (await result(manager, "/api/lead/read", { leadId: asked.leadId })) as Record<string, unknown>;
  expect(lead).toMatchObject({ source: "referral", messageText: REFERRAL_CODE_REQUEST_MESSAGE });
  const flow = createPlatformFlow({
    ...test_.server,
    configuration: {
      ...OWNER_ROLE_CONFIGURATION,
      referral: { ...OWNER_ROLE_CONFIGURATION.referral, selfService: true },
    },
  });
  const made = await createJobReferralOperations(flow)["referral-code-request"].run(test_.platform.database, {
    referrerPartyId,
  });
  expect(made).toEqual({ referralCodeId: expect.any(String), code: expect.stringMatching(/^ANA/), leadId: null });
  // Someone with no Party of their own, or staff naming none, can't.
  expect((await call(stranger, "/api/referral-code/request")).body).toEqual({ refused: "party-missing" });
  expect((await call(manager, "/api/referral-code/request")).body).toEqual({ refused: "party-missing" });
  expect((await call(manufacturer, "/api/referral-code/request", { referrerPartyId })).status).toBe(403);
});

test("checks a code without saying how it arrived: as typed", async () => {
  expect(await result(manager, "/api/referral-code/check", { code: "ANA2027" })).toMatchObject({ code: "ANA2027" });
  expect(
    await result(manager, "/api/referral-code/check", { code: "ana2027", arrival: "manual", clientPartyId }),
  ).toMatchObject({ code: "ANA2027" });
});
