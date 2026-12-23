import { afterAll, beforeAll, expect, test } from "vitest";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const MISSING = "0195f2a4-0000-7000-8000-000000000001";
const HOME = { line1: "Rua das Flores 12", postalCode: "8135-001", locality: "Almancil", countryCode: "PT" };
const SHOP = {
  line1: "Avenida 5 de Outubro 40",
  line2: "Loja B",
  postalCode: "8000-076",
  locality: "Faro",
  countryCode: "pt",
};

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let office: TestPlatformCaller;
let worker: TestPlatformCaller;

const call = async (caller: TestPlatformCaller, path: string, input: object = {}) => {
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}${path}`, {
      method: "POST",
      headers: { authorization: `Bearer ${caller.token}` },
      body: JSON.stringify(input),
    }),
    options,
  );
  return { status: response.status, body: await response.json() };
};
const result = async (caller: TestPlatformCaller, path: string, input: object = {}) => {
  const answer = await call(caller, path, input);
  expect(answer.status, JSON.stringify(answer.body)).toBe(200);
  return answer.body.result;
};

beforeAll(async () => {
  test_ = await createTestPlatformServer(EXAMPLE_PLATFORM_CONFIGURATION);
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" } as const;
  office = await test_.createCaller("ana", { roles: ["administration"], ...agent });
  worker = await test_.createCaller("rita", { roles: ["workshop"], ...agent });
});
afterAll(() => test_.close());

test("a typed address joins the client's addresses and becomes the job's; the client's others stay", async () => {
  const { partyId } = await result(office, "/api/party/create", {
    name: "Eva Costa",
    kind: "person",
    roles: ["client"],
    addresses: [{ ...HOME, billing: true }],
  });
  const { jobId } = await result(office, "/api/job/create", { clientPartyId: partyId, title: "Curtains" });
  const home = (await result(office, "/api/party/read", { partyId })).addresses[0];
  const { addressId } = await result(office, "/api/job/address-add", { jobId, address: SHOP });
  const party = await result(office, "/api/party/read", { partyId });
  expect(party.addresses).toEqual([{ ...home }, { id: addressId, ...SHOP, countryCode: "PT", billing: false }]);
  expect((await result(office, "/api/job/read", { jobId })).addressId).toBe(addressId);
  // The same address again is the one the client has.
  expect(await result(office, "/api/job/address-add", { jobId, address: HOME })).toEqual({ addressId: home.id });
  expect((await result(office, "/api/party/read", { partyId })).addresses).toHaveLength(2);
  expect((await result(office, "/api/job/read", { jobId })).addressId).toBe(home.id);
  // Another one keeps the client's others as they were, with their second lines.
  await result(office, "/api/job/address-add", { jobId, address: { ...HOME, line1: "Rua Nova 1" } });
  const three = (await result(office, "/api/party/read", { partyId })).addresses;
  expect(three.slice(0, 2)).toEqual(party.addresses);
  expect(three).toHaveLength(3);
});

test("refuses a job that isn't there, an address that isn't one, and an account that can't change jobs", async () => {
  expect(await call(office, "/api/job/address-add", { jobId: MISSING, address: HOME })).toMatchObject({
    status: 409,
    body: { refused: "job-missing" },
  });
  const { partyId } = await result(office, "/api/party/create", { name: "Rui", kind: "person", roles: ["client"] });
  const { jobId } = await result(office, "/api/job/create", { clientPartyId: partyId, title: "Blinds" });
  expect(await call(office, "/api/job/address-add", { jobId, address: { ...HOME, postalCode: "nope" } })).toMatchObject(
    { status: 409, body: { refused: "address-invalid" } },
  );
  expect(await call(worker, "/api/job/address-add", { jobId, address: HOME })).toMatchObject({ status: 403 });
});
