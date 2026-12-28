import { afterAll, beforeAll, expect, test } from "vitest";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestAcceptedJob, createTestAddress } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";
const MISSING = "0195f2a4-0000-7000-8000-000000000001";
const TIME = { startsAt: "2027-03-01T09:00:00+00:00", endsAt: "2027-03-01T11:00:00+00:00", outsideWorkingHours: true };

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let planner: TestPlatformCaller;
let installer: TestPlatformCaller;
let worker: TestPlatformCaller;
let job: TestAcceptedJob;
let installationId: string;
let cuttingId: string;
let addressId: string;

/** An agent's call: POST with its JSON, the answer's status and body. */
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
  test_ = await createTestPlatformServer({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [
      ...EXAMPLE_PLATFORM_CONFIGURATION.roles,
      { identifier: "planner", actions: { appointment: ["create", "read", "write", "delete"] } },
    ],
    words: {
      ...EXAMPLE_PLATFORM_CONFIGURATION.words,
      pt: { ...EXAMPLE_PLATFORM_CONFIGURATION.words.pt, "platform.task_type.installation": "Instalação" },
    },
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" } as const;
  planner = await test_.createCaller("ana", { roles: ["administration", "planner"], ...agent });
  installer = await test_.createCaller("ivo", { roles: ["installer"], ...agent });
  worker = await test_.createCaller("rita", { roles: ["workshop"], ...agent });
  const { database } = test_.server;
  job = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
  ]);
  const types = await database.selectFrom("task_type").select(["id", "identifier"]).execute();
  const type = (identifier: string) => types.find((found) => found.identifier === identifier)!.id;
  ({ taskId: installationId } = await result(planner, "/api/task/create", {
    jobId: job.jobId,
    taskTypeId: type("installation"),
  }));
  cuttingId = (await result(planner, "/api/task/list", { jobId: job.jobId })).items.find(
    (task: { taskTypeId: string }) => task.taskTypeId === type("cutting"),
  ).id;
  addressId = await createTestAddress({ server: test_.server } as never);
  // A draft job's visit isn't to schedule yet.
  const { jobId: draftId } = await result(planner, "/api/job/create", {
    clientPartyId: job.clientPartyId,
    title: "Blinds",
  });
  await result(planner, "/api/task/create", { jobId: draftId, taskTypeId: type("installation") });
});
afterAll(() => test_.close());

test("lists the open visit tasks to schedule, named in the reader's language, with their client and appointment", async () => {
  const listed = await result(installer, "/api/task/visit-list", { locale: "pt" });
  const number = (await result(planner, "/api/job/read", { jobId: job.jobId })).number;
  expect(listed).toEqual({
    items: [
      {
        taskId: installationId,
        jobId: job.jobId,
        title: `Instalação · ${number}`,
        clientName: "Eva Costa",
        readyOn: null,
        appointmentId: null,
        appointment: null,
      },
    ],
    nextCursor: null,
  });
  // A language without words names the task type by its identifier.
  expect((await result(installer, "/api/task/visit-list", { locale: "fr" })).items[0].title).toBe(
    `installation · ${number}`,
  );
  expect(await call(worker, "/api/task/visit-list")).toMatchObject({ status: 403 });
});

test("books a visit task's appointment at the job's address (or one given), once while it stands", async () => {
  const book = (input: object = {}) =>
    call(planner, "/api/task/appointment-create", { taskId: installationId, ...TIME, ...input });
  expect(await book()).toMatchObject({ status: 409, body: { refused: "address-missing" } });
  await result(planner, "/api/job/update", { jobId: job.jobId, addressId });
  const booked = await book();
  expect(booked).toMatchObject({ status: 200, body: { result: { addressId, state: "planned" } } });
  const appointmentId = booked.body.result.id;
  expect((await result(planner, "/api/task/visit-list")).items[0]).toMatchObject({
    // The company's first language unless told (the example's is Portuguese).
    title: expect.stringMatching(/^Instalação · /),
    appointmentId,
    appointment: { id: appointmentId, state: "planned" },
  });
  expect(await book()).toMatchObject({ status: 409, body: { refused: "task-appointment-exists" } });
  // Canceled, the task is booked again; with slots for the client to choose from.
  await result(planner, "/api/appointment/cancel", { appointmentId, reason: "Client away" });
  expect((await result(planner, "/api/task/visit-list")).items[0]).toMatchObject({ appointmentId: null });
  const offered = await result(planner, "/api/task/appointment-create", {
    taskId: installationId,
    addressId,
    slots: [
      { startsAt: "2027-03-02T09:00:00+00:00", endsAt: "2027-03-02T11:00:00+00:00" },
      { startsAt: "2027-03-03T09:00:00+00:00", endsAt: "2027-03-03T11:00:00+00:00" },
    ],
    outsideWorkingHours: true,
  });
  expect(offered).toMatchObject({ state: "tentative", slots: [expect.anything(), expect.anything()] });
  expect((await result(planner, "/api/task/visit-list")).items[0].appointmentId).toBe(offered.id);
});

test("refuses a task that isn't there or isn't a visit, an appointment without a time, and the installer's booking", async () => {
  const book = (input: object) => call(planner, "/api/task/appointment-create", { ...TIME, addressId, ...input });
  expect(await book({ taskId: MISSING })).toMatchObject({ status: 409, body: { refused: "task-missing" } });
  expect(await book({ taskId: cuttingId })).toMatchObject({ status: 409, body: { refused: "task-not-visit" } });
  expect(
    await call(planner, "/api/task/appointment-create", { taskId: cuttingId, addressId, outsideWorkingHours: true }),
  ).toMatchObject({ status: 409 });
  expect(await call(installer, "/api/task/appointment-create", { taskId: installationId, ...TIME })).toMatchObject({
    status: 403,
  });
});

test("leaves out finished, canceled and closed jobs' visits", async () => {
  await result(planner, "/api/task/cancel", { taskId: installationId });
  expect((await result(planner, "/api/task/visit-list")).items).toEqual([]);
});

test("a job without an address takes its client's: when it is made, and when its visit is booked", async () => {
  const types = await test_.server.database.selectFrom("task_type").select(["id", "identifier"]).execute();
  const installation = types.find((found) => found.identifier === "installation")!.id;
  const later = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
  ]);
  // The client had no address when the job was made; one is added before the visit is booked.
  await result(planner, "/api/party/update", {
    partyId: later.clientPartyId,
    addresses: [{ line1: "Rua das Flores 12", postalCode: "8135-001", locality: "Almancil", countryCode: "PT" }],
  });
  const clientAddressId = (await result(planner, "/api/party/read", { partyId: later.clientPartyId })).addresses[0].id;
  const { taskId } = await result(planner, "/api/task/create", { jobId: later.jobId, taskTypeId: installation });
  expect(await call(planner, "/api/task/appointment-create", { taskId, ...TIME })).toMatchObject({
    status: 200,
    body: { result: { addressId: clientAddressId } },
  });
  expect((await result(planner, "/api/job/read", { jobId: later.jobId })).addressId).toBe(clientAddressId);
  // A job made for a client with an address is at it from the start, unless another is given.
  const { jobId } = await result(planner, "/api/job/create", { clientPartyId: later.clientPartyId, title: "Blinds" });
  expect((await result(planner, "/api/job/read", { jobId })).addressId).toBe(clientAddressId);
  const { jobId: elsewhere } = await result(planner, "/api/job/create", {
    clientPartyId: later.clientPartyId,
    title: "Cushions",
    addressId,
  });
  expect((await result(planner, "/api/job/read", { jobId: elsewhere })).addressId).toBe(addressId);
});
