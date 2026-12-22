import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkParty } from "@sharadox/party-web-library/party-link";
import { createOperationContext } from "@sharadox/work-web-library/operation-context";
import { createCallerOperations } from "@sharadox/platform-web-library/caller-operation";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestAcceptedJob, createTestAddress } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let staff: TestPlatformCaller;
let worker: TestPlatformCaller;
let installer: TestPlatformCaller;
let client: TestPlatformCaller;
let stranger: TestPlatformCaller;
let job: TestAcceptedJob;
let other: TestAcceptedJob;
let installationId: string;
let appointmentId: string;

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
      pt: { ...EXAMPLE_PLATFORM_CONFIGURATION.words.pt, "platform.task_type.sewing": "Costura" },
    },
  });
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" } as const;
  staff = await test_.createCaller("ana", {
    roles: ["administration", "planner"],
    authenticatedAt: new Date(Date.now() + 60_000),
    ...agent,
  });
  worker = await test_.createCaller("rita", { roles: ["workshop"], ...agent });
  installer = await test_.createCaller("ivo", { roles: ["installer"], ...agent });
  client = await test_.createCaller("eva", agent);
  stranger = await test_.createCaller("rui", agent);
  const { database } = test_.server;
  job = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
  ]);
  other = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "cushion", quantity: 1, unitAmount: 5_000 },
  ]);
  await linkParty(database, { partyId: job.clientPartyId, accountId: client.accountId });
  await linkParty(database, {
    partyId: await createParty(database, { name: "Rui", kind: "person" }),
    accountId: stranger.accountId,
  });
  // Rita is a staff member linked to her Account, with a work type.
  const { staffMemberId } = await result(staff, "/api/staff/create", {
    name: "Rita Sousa",
    accountId: worker.accountId,
  });
  await result(staff, "/api/staff/work-type-set", { staffMemberId, workTypes: ["sewing"] });
  // The job's installation is a visit, booked at the client's address.
  const types = await result(staff, "/api/task-type/list");
  const installation = types.items.find((type: { identifier: string }) => type.identifier === "installation");
  ({ taskId: installationId } = await result(staff, "/api/task/create", {
    jobId: job.jobId,
    taskTypeId: installation.id,
  }));
  const addressId = await createTestAddress({ server: test_.server } as never);
  ({ id: appointmentId } = await result(staff, "/api/appointment/create", {
    addressId,
    startsAt: "2027-03-01T09:00:00+00:00",
    endsAt: "2027-03-01T11:00:00+00:00",
    outsideWorkingHours: true,
  }));
  await database
    .insertInto("task_appointment")
    .values({ task_id: installationId, appointment_id: appointmentId })
    .execute();
});
afterAll(() => test_.close());

test("answers the caller's own staff member, with their work types, or null for an account without one", async () => {
  const own = await result(worker, "/api/staff/own-read");
  expect(own).toEqual({
    staffMember: {
      id: expect.any(String),
      name: "Rita Sousa",
      accountId: worker.accountId,
      createdAt: expect.any(String),
      workTypes: ["sewing"],
    },
  });
  expect(await result(installer, "/api/staff/own-read")).toEqual({ staffMember: null });
  // A client is no staff.
  expect(await call(client, "/api/staff/own-read")).toMatchObject({ status: 403 });
  // A system job calls as nobody: no staff member.
  const operations = createCallerOperations(createPlatformOptions(test_.server), test_.server);
  expect(await operations["staff-own-read"].run(test_.server.database, {}, createOperationContext())).toEqual({
    staffMember: null,
  });
});

test("lists the task types with their words in the language asked for, the company's first otherwise", async () => {
  const english = await result(worker, "/api/task-type/list");
  expect(english.items).toEqual(
    expect.arrayContaining([{ id: expect.any(String), identifier: "sewing", name: expect.any(String) }]),
  );
  const portuguese = await result(client, "/api/task-type/list", { locale: "pt" });
  expect(portuguese.items.find((type: { identifier: string }) => type.identifier === "sewing").name).toBe("Costura");
  // A language without words names them by their identifiers.
  const french = await result(client, "/api/task-type/list", { locale: "fr" });
  expect(french.items.map((type: { name: string }) => type.name)).toContain("sewing");
  expect(portuguese.items.map((type: { identifier: string }) => type.identifier)).toEqual(
    [...portuguese.items.map((type: { identifier: string }) => type.identifier)].sort(),
  );
});

test("a client lists the tasks of their own job, by the job or one of its items, and of no one else's", async () => {
  expect((await result(client, "/api/task/list", { jobId: job.jobId })).items.length).toBeGreaterThan(0);
  expect((await result(client, "/api/task/list", { itemId: job.itemIds[0] })).items.length).toBeGreaterThan(0);
  expect(await call(client, "/api/task/list", { jobId: other.jobId })).toMatchObject({ status: 403 });
  expect(await call(client, "/api/task/list", { itemId: other.itemIds[0] })).toMatchObject({ status: 403 });
  expect(await call(client, "/api/task/list", { itemId: "0195f2a4-0000-7000-8000-000000000001" })).toMatchObject({
    status: 403,
  });
  expect(await call(stranger, "/api/task/list", { jobId: job.jobId })).toMatchObject({ status: 403 });
});

test("lists a client's visits across their jobs: staff any client's (or every one), a client only their own", async () => {
  const visit = {
    taskId: installationId,
    jobId: job.jobId,
    appointment: expect.objectContaining({ id: appointmentId }),
  };
  expect((await result(client, "/api/appointment/client-list")).items).toEqual([visit]);
  expect((await result(staff, "/api/appointment/client-list", { clientPartyId: job.clientPartyId })).items).toEqual([
    visit,
  ]);
  expect((await result(staff, "/api/appointment/client-list")).items).toEqual([visit]);
  expect((await result(staff, "/api/appointment/client-list", { clientPartyId: other.clientPartyId })).items).toEqual(
    [],
  );
  // Within a time: visits starting from, and before, the times given.
  const within = (from: string, to: string) =>
    result(client, "/api/appointment/client-list", { from, to }).then((answer) => answer.items.length);
  expect(await within("2027-03-01T00:00:00+00:00", "2027-03-02T00:00:00+00:00")).toBe(1);
  expect(await within("2027-03-02T00:00:00+00:00", "2027-03-03T00:00:00+00:00")).toBe(0);
  expect(await within("2027-02-01T00:00:00+00:00", "2027-03-01T09:00:00+00:00")).toBe(0);
  expect(await call(client, "/api/appointment/client-list", { clientPartyId: other.clientPartyId })).toMatchObject({
    status: 403,
  });
  expect((await result(stranger, "/api/appointment/client-list")).items).toEqual([]);
  // Every account may read its own work: staff without appointment:read and no Party of their own see none.
  expect((await result(worker, "/api/appointment/client-list")).items).toEqual([]);
});
