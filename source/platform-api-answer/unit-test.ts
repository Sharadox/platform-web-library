import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { answerPlatformApi, MAXIMUM_REQUEST_BYTES } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const COOKIES = { access: "__Secure-development-access", current: "__Secure-development-access-current" };

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let ana: TestPlatformCaller;
let rita: TestPlatformCaller;
let agent: TestPlatformCaller;
let clientPartyId: string;

const request = (path: string, init: RequestInit & { headers?: Record<string, string> } = {}) =>
  answerPlatformApi(new Request(`${ORIGIN}${path}`, init), options);
const bearer = (caller: TestPlatformCaller) => ({ authorization: `Bearer ${caller.token}` });
const session = (tokens: string[], current?: string) => ({
  cookie: [
    `other=1`,
    `${COOKIES.access}=${tokens.join(".")}`,
    ...(current ? [`${COOKIES.current}=${current}`] : []),
  ].join("; "),
});
const body = async (response: Response) => ({ status: response.status, body: await response.json() });

beforeAll(async () => {
  test_ = await createTestPlatformServer();
  options = {
    server: test_.server,
    registry: createPlatformRegistry(test_.server),
    cookieNames: COOKIES,
    origins: ["https://account.example.com"],
  };
  const fresh = new Date(Date.now() + 60_000);
  ana = await test_.createCaller("ana", { roles: ["administration"], authenticatedAt: fresh });
  rita = await test_.createCaller("rita", { roles: ["workshop"] });
  agent = await test_.createCaller("agent", { roles: ["administration"], type: "artificial-intelligence" });
  const created = await request("/api/party/create", {
    method: "POST",
    headers: { ...bearer(agent) },
    body: JSON.stringify({ name: "Eva", kind: "person", roles: ["client"] }),
  });
  clientPartyId = (await created.json()).result.partyId;
});
afterAll(() => test_.close());

test("answers an agent's Bearer call with the result, never cached", async () => {
  const response = await request("/api/job/create", {
    method: "POST",
    headers: bearer(agent),
    body: JSON.stringify({ clientPartyId, title: "Sofa" }),
  });
  expect(response.status).toBe(200);
  expect(response.headers.get("cache-control")).toBe("no-store");
  expect((await response.json()).result).toMatchObject({ jobId: expect.any(String) });
});

test("answers 404 for an unknown path and 405 for a GET of a change", async () => {
  expect(await body(await request("/api/spaceship/launch"))).toEqual({ status: 404, body: { refused: "operation" } });
  const response = await request("/api/job/create", { headers: bearer(agent) });
  expect(response.status).toBe(405);
  expect(response.headers.get("allow")).toBe("POST");
});

test("answers 401 without an Access, or with a token of no Access", async () => {
  expect(await body(await request("/api/job/list"))).toEqual({ status: 401, body: { refused: "access" } });
  expect((await request("/api/job/list", { headers: { authorization: "Bearer nothing" } })).status).toBe(401);
  // A sign-in's token is no Bearer token of the platform: it belongs to the account site.
  expect((await request("/api/job/list", { headers: bearer(ana) })).status).toBe(401);
  expect((await request("/api/job/list", { headers: session(["nothing"]) })).status).toBe(401);
  const bearerOnly = { ...options, cookieNames: undefined };
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}/api/job/list`, { headers: session([ana.token]) }),
    bearerOnly,
  );
  expect(response.status).toBe(401);
});

test("reads a browser's session: the account in use, else the newest signed in", async () => {
  const list = (headers: Record<string, string>) => request("/api/staff/list", { headers }).then(body);
  expect(await list(session([ana.token, rita.token], ana.accessId))).toMatchObject({ status: 200 });
  expect(await list(session([ana.token, rita.token]))).toMatchObject({ status: 403 });
  expect(await list(session([rita.token, "nothing", ana.token], "elsewhere"))).toMatchObject({ status: 200 });
});

test("takes a browser's change only from the platform's own origin or a trusted one", async () => {
  const change = (origin?: string) =>
    request("/api/job/create", {
      method: "POST",
      headers: { ...session([ana.token]), ...(origin ? { origin } : {}) },
      body: JSON.stringify({ clientPartyId, title: "Chair" }),
    }).then(body);
  expect(await change()).toEqual({ status: 403, body: { refused: "origin" } });
  expect(await change("https://elsewhere.example.com")).toEqual({ status: 403, body: { refused: "origin" } });
  expect(await change(ORIGIN)).toMatchObject({ status: 200 });
  expect(await change("https://account.example.com")).toMatchObject({ status: 200 });
  const withoutTrusted = await answerPlatformApi(
    new Request(`${ORIGIN}/api/job/create`, {
      method: "POST",
      headers: { ...session([ana.token]), origin: "https://account.example.com" },
      body: "{}",
    }),
    { ...options, origins: undefined },
  );
  expect(withoutTrusted.status).toBe(403);
});

test("reads a GET's input from its query, as text or as JSON, a repeated name as a list", async () => {
  const get = (query: string) => request(`/api/job/list${query}`, { headers: bearer(agent) }).then(body);
  expect(await get("?search=Sofa")).toMatchObject({ status: 200, body: { result: { items: [expect.anything()] } } });
  expect(await get("?limit=1")).toMatchObject({ status: 200, body: { result: { items: [expect.anything()] } } });
  expect(await get("?search=123")).toMatchObject({ status: 200 });
  expect(await get("?limit=nothing")).toMatchObject({ status: 400, body: { refused: "input" } });
  const orders = await request("/api/supplier-order/list?states=draft&states=placed", { headers: bearer(agent) });
  expect(orders.status).not.toBe(400);
  const listed = await request("/api/supplier-order/list?states=draft&states=placed&limit=2", {
    headers: bearer(agent),
  });
  expect(listed.status).not.toBe(400);
  expect((await request("/api/job/list/", { headers: bearer(agent) })).status).toBe(200);
});

test("reads a POST's JSON body, nothing as {}, and refuses one too big or not JSON", async () => {
  const post = (content: string) =>
    request("/api/staff/list", { method: "POST", headers: bearer(agent), body: content }).then(body);
  expect(await post("")).toMatchObject({ status: 200 });
  expect(await post("{not json")).toEqual({ status: 400, body: { refused: "input" } });
  expect(await post(" ".repeat(MAXIMUM_REQUEST_BYTES + 1))).toEqual({ status: 400, body: { refused: "input" } });
  const small = await answerPlatformApi(
    new Request(`${ORIGIN}/api/staff/list`, { method: "POST", headers: bearer(agent), body: "{}   " }),
    { ...options, maximumBytes: 2 },
  );
  expect(small.status).toBe(400);
});

test("answers 429 with retry-after when the rate limit says to wait", async () => {
  const limit = vi.fn(async () => 1.5);
  const response = await answerPlatformApi(
    new Request(`${ORIGIN}/api/job/list`, { headers: { ...bearer(agent), "x-forwarded-for": "203.0.113.7" } }),
    { ...options, limit },
  );
  expect(await body(response)).toEqual({ status: 429, body: { refused: "limit" } });
  expect(response.headers.get("retry-after")).toBe("2");
  expect(limit).toHaveBeenCalledWith({
    operation: "job-list",
    accountId: agent.accountId,
    accessId: agent.accessId,
    clientAddress: "203.0.113.7",
  });
  const free = await answerPlatformApi(new Request(`${ORIGIN}/api/job/list`, { headers: bearer(agent) }), {
    ...options,
    limit: async () => null,
  });
  expect(free.status).toBe(200);
});
