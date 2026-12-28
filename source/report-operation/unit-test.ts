import { afterAll, beforeAll, expect, test } from "vitest";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { PLATFORM_ACTIONS } from "@sharadox/platform-web-library/platform-action";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { acceptTestJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { createReportOperations } from "@sharadox/platform-web-library/report-operation";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformRole } from "@sharadox/platform-web-library/platform-configuration/type";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestAcceptedJob, TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const COOKIES = { access: "__Secure-development-access", current: "__Secure-development-access-current" };
const BOM = "\uFEFF";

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
let bare: TestAcceptedJob;
let paymentId: string;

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

beforeAll(async () => {
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [
      ...EXAMPLE_PLATFORM_CONFIGURATION.roles,
      MANAGER,
      MANUFACTURER,
      // Reports without prices.
      { identifier: "reporter", actions: { report: ["read"] } },
    ],
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server), cookieNames: COOKIES };
  agent = await test_.createCaller("agent", {
    roles: ["manager"],
    type: "artificial-intelligence",
    authenticatedAt: new Date(Date.now() + 60_000),
  });
  maker = await test_.createCaller("nilson", { roles: ["manufacturer"] });
  eva = await test_.createCaller("eva");
  const flowTest = {
    server: test_.server,
    flow: createPlatformFlow(test_.server, { roleIds: test_.roleIds }),
  } as unknown as TestPlatformFlow;
  // Two curtains at €100 (net €162.60 at 23% VAT when prices include tax).
  job = await acceptTestJob(flowTest, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
  bare = await acceptTestJob(flowTest, [{ itemType: "cushion", quantity: 1, unitAmount: 5_000 }]);
  await result(agent, "/api/party/link", { partyId: job.clientPartyId, accountId: eva.accountId });
  const [first] = (await result(agent, "/api/payment-request/list", { payerPartyId: job.clientPartyId })).items;
  ({ id: paymentId } = await result(agent, "/api/payment/record", {
    payerPartyId: job.clientPartyId,
    amount: first.owed,
    method: "cash",
    reference: "=SUM(A1)",
    receivedAt: "2026-12-03T10:00:00.000Z",
    paymentRequestIds: [first.id],
  }));
  // Labor: two hours at €15 an hour, and half an hour of someone without an hourly cost.
  const { staffMemberId } = await result(agent, "/api/staff/create", { name: "Nilson Tavares" });
  const { staffMemberId: newcomer } = await result(agent, "/api/staff/create", { name: "Gelson Tavares" });
  await result(agent, "/api/staff/hourly-cost-set", { staffMemberId, amount: 1_500, effectiveFrom: "2020-01-01" });
  const laborTask = job.taskIds[0]!;
  await result(agent, "/api/task/start", { taskId: laborTask });
  await result(agent, "/api/time-entry/create", {
    taskId: laborTask,
    staffMemberId,
    startedAt: "2026-12-02T09:00:00.000Z",
    minutes: 120,
  });
  await result(agent, "/api/time-entry/create", {
    taskId: laborTask,
    staffMemberId: newcomer,
    startedAt: "2026-12-02T11:00:00.000Z",
    minutes: 30,
  });
  // Materials: 3 m of fabric at its cheapest supplier's €8, 1 m bought on a supplier order line at €9.50, and a
  // thread with no known cost.
  const { partyId: supplierPartyId } = await result(agent, "/api/party/create", {
    name: "Tecidos Lda",
    kind: "company",
    roles: ["supplier"],
  });
  const { partyId: dearer } = await result(agent, "/api/party/create", {
    name: "Linhos SA",
    kind: "company",
    roles: ["supplier"],
  });
  const fabric = await result(agent, "/api/stock-item/create", {
    name: "Linen",
    sku: "LIN-1",
    unit: "meter",
    suppliers: [
      { supplierPartyId: dearer, reference: "L1", unitCostAmount: 900 },
      { supplierPartyId, reference: "L2", unitCostAmount: 800 },
    ],
  });
  const thread = await result(agent, "/api/stock-item/create", { name: "Thread", sku: "THR-1", unit: "piece" });
  const database = test_.platform.database;
  await database
    .insertInto("task_material")
    .values([
      { task_id: laborTask, stock_item_id: fabric.id, quantity: "3" },
      { task_id: laborTask, stock_item_id: thread.id, quantity: "2" },
    ])
    .execute();
  const order = await result(agent, "/api/supplier-order/create", {
    supplierPartyId,
    lines: [{ stockItemId: fabric.id, quantity: 1, unitCostAmount: 950 }],
  });
  const { id: bought } = await database
    .insertInto("task_material")
    .values({ task_id: laborTask, stock_item_id: fabric.id, quantity: "1" })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("task_material_line")
    .values({ task_material_id: bought, supplier_order_line_id: order.lines[0].id })
    .execute();
});
afterAll(() => test_.close());

test("reads a job's profit: its net against labor at hourly cost and materials at cost", async () => {
  const profit = await result(agent, "/api/report/profit-read", { jobId: job.jobId });
  expect(profit).toEqual({
    jobId: job.jobId,
    number: expect.any(String),
    title: expect.any(String),
    net: expect.objectContaining({ currency: "EUR" }),
    labor: { minutes: 150, cost: { amount: 3_000, currency: "EUR" }, uncostedMinutes: 30 },
    materials: { cost: { amount: 3_350, currency: "EUR" }, uncostedLines: 1 },
    cost: { amount: 6_350, currency: "EUR" },
    profit: { amount: profit.net.amount - 6_350, currency: "EUR" },
    marginBasisPoints: Math.round(((profit.net.amount - 6_350) * 10_000) / profit.net.amount),
  });
  const nothing = await result(agent, "/api/report/profit-read", { jobId: bare.jobId });
  expect(nothing.cost).toEqual({ amount: 0, currency: "EUR" });
  // A job without items has no net, so no margin.
  const { jobId: empty } = await result(agent, "/api/job/create", {
    clientPartyId: bare.clientPartyId,
    title: "Ideas",
  });
  expect((await result(agent, "/api/report/profit-read", { jobId: empty })).marginBasisPoints).toBeNull();
  const exported = await result(agent, "/api/report/profit-export", { jobIds: [empty], locale: "en" });
  expect(exported.text.split("\r\n")[1]).toMatch(/,0\.00,0\.00,,0,0,EUR$/);
});

test("a caller without price:read gets no amount and no margin, as a ratio of prices tells them", async () => {
  const reader = await test_.createCaller("reader", { roles: ["reporter"] });
  const profit = await result(reader, "/api/report/profit-read", { jobId: job.jobId });
  expect(profit).toMatchObject({ net: null, profit: null, marginBasisPoints: null });
});

test("reads a job's history, newest first, with who did each thing", async () => {
  const history = await result(agent, "/api/job/history-read", { jobId: job.jobId });
  const events = history.map(({ event }: { event: string }) => event);
  for (const event of [
    "job-created",
    "item-created",
    "quotation-created",
    "quotation-sent",
    "quotation-accepted",
    "task-created",
    "task-started",
    "payment-request-created",
    "payment-received",
    "time-entry-created",
  ])
    expect(events, event).toContain(event);
  const times = history.map(({ at }: { at: string }) => at);
  expect([...times].sort().reverse()).toEqual(times);
  expect(history.find(({ event }: { event: string }) => event === "payment-received")).toMatchObject({
    subjectId: paymentId,
  });
  expect(history.find(({ event }: { event: string }) => event === "task-started").by).toEqual(expect.any(String));
  // Who did it, by name (the staff member's, else the Account's), for the job's History tab; none for the system.
  expect(history.find(({ event }: { event: string }) => event === "task-started").byName).toEqual(expect.any(String));
  for (const entry of history as { by: string | null; byName: string | null }[])
    expect(entry.byName === null).toBe(entry.by === null);
  expect(await result(agent, "/api/job/history-read", { jobId: bare.jobId, limit: 1 })).toHaveLength(1);
});

test("exports the Time per Person, profit and ledger reports as CSV in the language asked for", async () => {
  const time = await result(agent, "/api/report/time-export", { from: "2026-12-01", to: "2026-12-31" });
  expect(time.fileName).toBe("time-2026-12-01-2026-12-31.csv");
  expect(time.contentType).toBe("text/csv; charset=utf-8");
  expect(time.text).toBe(
    // The company's first language unless asked.
    `${BOM}Funcionário,Minutos,Minutos de Mão de Obra,Custo,Custo da Mão de Obra,Minutos sem Custo,Moeda\r\n` +
      "Gelson Tavares,30,30,0.00,0.00,30,EUR\r\nNilson Tavares,120,120,30.00,30.00,0,EUR\r\n",
  );
  const profit = await result(agent, "/api/report/profit-export", { jobIds: [job.jobId, bare.jobId], locale: "pt" });
  expect(profit.fileName).toBe("profit.csv");
  const lines = profit.text.slice(1).split("\r\n");
  expect(lines[0]).toBe(
    "Trabalho,Título,Líquido,Mão de Obra,Materiais,Custo,Lucro,Margem,Minutos sem Custo,Materiais sem Custo,Moeda",
  );
  const { number } = await result(agent, "/api/report/profit-read", { jobId: job.jobId });
  expect(lines[1]).toMatch(new RegExp(`^${number},[^,]*,\\d+\\.\\d\\d,30\\.00,33\\.50,63\\.50,-?\\d+\\.\\d\\d,`));
  const ledger = await result(agent, "/api/report/ledger-export", {
    from: "2026-12-01",
    to: "2026-12-31",
    locale: "en",
  });
  expect(ledger.fileName).toBe("payments-2026-12-01-2026-12-31.csv");
  expect(ledger.text).toMatch(
    /^\uFEFFDate,Payer,Method,Amount,Refunded,Reference,Currency\r\n2026-12-03,Eva Costa,Cash,/,
  );
  // A reference that would run as a formula stays text.
  expect(ledger.text).toContain(",'=SUM(A1),EUR\r\n");
  expect(
    (await result(agent, "/api/report/ledger-export", { from: "2026-11-01", to: "2026-11-30", locale: "en" })).text,
  ).toBe(`${BOM}Date,Payer,Method,Amount,Refunded,Reference,Currency\r\n`);
});

test("writes in English for a company whose languages have no report words", async () => {
  const operations = createReportOperations(createPlatformOptions(test_.server), ["fr"], test_.server.account.keyring);
  const { text } = await operations["report-time-export"].run(test_.platform.database, {
    from: "2026-11-01",
    to: "2026-11-30",
  });
  expect(text).toBe(`${BOM}Staff Member,Minutes,Labor Minutes,Cost,Labor Cost,Uncosted Minutes,Currency\r\n`);
});

test("refuses reports to a client and a manufacturer, and a span the wrong way round", async () => {
  for (const [path, input] of [
    ["/api/report/profit-read", { jobId: job.jobId }],
    ["/api/job/history-read", { jobId: job.jobId }],
    ["/api/report/time-export", { from: "2026-12-01", to: "2026-12-31" }],
    ["/api/report/profit-export", { jobIds: [job.jobId] }],
    ["/api/report/ledger-export", { from: "2026-12-01", to: "2026-12-31" }],
  ] as const) {
    expect((await request(eva, path, input)).status, path).toBe(403);
    expect((await request(maker, path, input)).status, path).toBe(403);
  }
  expect(await request(agent, "/api/report/ledger-export", { from: "2026-12-31", to: "2026-12-01" })).toMatchObject({
    status: 409,
    body: { refused: "date-range-invalid" },
  });
  expect(
    await request(agent, "/api/report/profit-read", { jobId: "0195f2a4-0000-7000-8000-000000000001" }),
  ).toMatchObject({ status: 409, body: { refused: "job-missing" } });
});

test("exports the documents dated in a span as CSV, newest first, as Finance's export, formulas kept as text", async () => {
  await result(agent, "/api/party/update", { partyId: bare.clientPartyId, name: "=Bare" });
  // An invoice issued (with its number and ATCUD), beside the drafts the payments planned.
  await result(agent, "/api/invoice/issue", {
    kind: "invoice",
    customerPartyId: bare.clientPartyId,
    lines: [
      { description: "Almofada", quantity: 1, unitAmount: { amount: 5000, currency: "EUR" }, taxRateBasisPoints: 2300 },
    ],
    issuedOn: "2026-12-05",
  });
  const span = { from: "2000-01-01", to: "2999-12-31" };
  const { items } = await result(agent, "/api/invoice/list", { ...span, limit: 100 });
  expect(items.length).toBeGreaterThan(1);
  const exported = await result(agent, "/api/report/invoice-export", { ...span, locale: "en" });
  expect(exported.fileName).toBe("documents-2000-01-01-2999-12-31.csv");
  expect(exported.contentType).toBe("text/csv; charset=utf-8");
  const lines = exported.text.split("\r\n");
  expect(lines[0]).toBe(`${BOM}Number,ATCUD,Type,State,Date,Client,Total,VAT,Currency`);
  expect(lines).toHaveLength(items.length + 2);
  expect(lines.slice(1, -1).map((line: string) => line.split(",")[4])).toEqual(
    items.map((invoice: { issuedOn: string }) => invoice.issuedOn),
  );
  expect(exported.text).toMatch(/\r\n[^,]+,[^,]+,Invoice,Issued,2026-12-05,'=Bare,50\.00,9\.35,EUR\r\n/);
  expect(exported.text).toMatch(/,Eva Costa,\d+\.\d\d,\d+\.\d\d,EUR\r\n/);
  const portuguese = await result(agent, "/api/report/invoice-export", { from: "2000-01-01", to: "2000-01-31" });
  expect(portuguese.text).toBe(`${BOM}Número,ATCUD,Tipo,Estado,Data,Cliente,Total,IVA,Moeda\r\n`);
  expect(await request(agent, "/api/report/invoice-export", { from: "2026-12-31", to: "2026-12-01" })).toMatchObject({
    status: 409,
    body: { refused: "date-range-invalid" },
  });
  expect((await request(eva, "/api/report/invoice-export", span)).status).toBe(403);
  expect((await request(maker, "/api/report/invoice-export", span)).status).toBe(403);
});
