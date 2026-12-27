import { afterAll, beforeAll, expect, test } from "vitest";
import { decryptAccountName } from "@sharadox/account-web-library/account-name-field";
import { createStaffMember } from "@sharadox/work-web-library/staff-member-create";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const ORIGIN = "https://platform.example.com";

let test_: TestPlatformServer;
let options: PlatformApiOptions;
let staff: TestPlatformCaller;
let worker: TestPlatformCaller;
let client: TestPlatformCaller;
let office: TestPlatformCaller;
let job: TestAcceptedJob;
let taskId: string;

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
  test_ = await createTestPlatformServer();
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" } as const;
  staff = await test_.createCaller("ana", { roles: ["administration"], ...agent });
  worker = await test_.createCaller("rita", { roles: ["workshop"], ...agent });
  client = await test_.createCaller("eva", agent);
  office = await test_.createCaller("rui", { roles: ["administration"], ...agent });
  job = await createTestAcceptedJob({ server: test_.server } as never, [
    { itemType: "cushion", quantity: 1, unitAmount: 5_000 },
  ]);
  taskId = (await result(staff, "/api/task/list", { jobId: job.jobId })).items[0].id;
  // Ana is a staff member by the name the company knows her by; Rui is only his Account's Name.
  await createStaffMember(test_.server.database, { name: "Ana Teixeira", accountId: staff.accountId });
});
afterAll(() => test_.close());

test("a job's notes and its tasks' notes, each with its author: the staff member's name, else the Account's Name", async () => {
  await result(staff, "/api/job/note-add", { jobId: job.jobId, text: "Client prefers mornings." });
  await result(staff, "/api/task/update", { taskId, note: "Use the blue thread." });
  await result(office, "/api/job/note-add", { jobId: job.jobId, text: "Called the client." });
  const rui = await onAccountPath(test_.server.database, (account) =>
    account
      .selectFrom("account")
      .select("name_ciphertext")
      .where("id", "=", office.accountId)
      .executeTakeFirstOrThrow(),
  );
  const ruiName = await decryptAccountName(test_.server.account.keyring, rui.name_ciphertext);
  await test_.server.database.insertInto("task_note").values({ task_id: taskId, text: "Seam checked." }).execute();
  const jobNotes = await result(staff, "/api/job/note-list", { jobId: job.jobId });
  expect(jobNotes.items).toEqual([
    { id: expect.any(String), text: "Client prefers mornings.", createdAt: expect.any(String), author: "Ana Teixeira" },
    { id: expect.any(String), text: "Called the client.", createdAt: expect.any(String), author: ruiName },
  ]);
  const ofJob = await result(staff, "/api/task/note-list", { jobId: job.jobId });
  const ofItem = await result(staff, "/api/task/note-list", { itemId: job.itemIds[0] });
  const ofTask = await result(staff, "/api/task/note-list", { taskId });
  expect(ofJob.items).toEqual([
    {
      id: expect.any(String),
      taskId,
      text: "Use the blue thread.",
      createdAt: expect.any(String),
      author: "Ana Teixeira",
    },
    // Written by a system job: no author.
    { id: expect.any(String), taskId, text: "Seam checked.", createdAt: expect.any(String), author: null },
  ]);
  expect(ofItem.items).toEqual(ofJob.items);
  expect(ofTask.items).toEqual(ofJob.items);
  // The workshop reads the notes of the jobs it sees; a client reads neither.
  expect(await call(worker, "/api/job/note-list", { jobId: job.jobId })).toMatchObject({ status: 200 });
  expect(await call(client, "/api/job/note-list", { jobId: job.jobId })).toMatchObject({ status: 403 });
  expect(await call(client, "/api/task/note-list", { jobId: job.jobId })).toMatchObject({ status: 403 });
  expect(await call(staff, "/api/task/note-list", {})).toMatchObject({ status: 400, body: { refused: "input" } });
});

test("a job or an item without notes or tasks lists none", async () => {
  const nowhere = "01890000-0000-7000-8000-000000000000";
  expect((await result(staff, "/api/job/note-list", { jobId: nowhere })).items).toEqual([]);
  expect((await result(staff, "/api/task/note-list", { itemId: nowhere })).items).toEqual([]);
});
