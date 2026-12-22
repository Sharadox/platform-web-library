import { afterAll, beforeAll, expect, test } from "vitest";
import { createTestImage } from "@sharadox/file-web-library/test-image";
import { createTestPdf } from "@sharadox/file-web-library/test-pdf";
import { insertFile } from "@sharadox/file-web-library/file-record";
import { createParty } from "@sharadox/party-web-library/party-create";
import { linkAccountParty } from "@sharadox/platform-web-library/account-party-link";
import { createFileOperations, PLATFORM_UPLOAD_LIMITS } from "@sharadox/platform-web-library/file-operation";
import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import { createTestAcceptedJob } from "@sharadox/platform-web-library/test-platform-flow";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import { OWNER_ROLE_CONFIGURATION } from "@sharadox/platform-web-library/test-owner-role-configuration";
import type { MemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage/type";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";
import type { TestPlatformCaller, TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const MISSING = "0195f2a4-0000-7000-8000-000000000001";
let test_: TestPlatformServer;
let options: PlatformApiOptions;
let manager: TestPlatformCaller;
let manufacturer: TestPlatformCaller;
let client: TestPlatformCaller;
let stranger: TestPlatformCaller;
let jobId: string;
let itemId: string;
let taskId: string;
let otherJobId: string;

type Answer = { status: number; body: { result?: never; refused?: string; detail?: unknown } };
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
const storage = () => test_.server.files.fileStorage as MemoryFileStorage;

/** Uploads bytes as an agent does: start, PUT them to the address (the memory storage's key), complete. */
async function upload(
  caller: TestPlatformCaller,
  where: { thing: string; thingId?: string; staffOnly?: boolean },
  bytes: Uint8Array,
  { fileName = "sofa.png", contentType = "image/png" } = {},
) {
  const { staffOnly, ...thing } = where;
  const started = await call(caller, "/api/file/upload-create", {
    ...thing,
    fileName,
    contentType,
    byteSize: bytes.length,
  });
  if (started.status !== 200) return started;
  const { uploadId, address } = started.body.result! as { uploadId: string; address: { url: string } };
  const key = new URL(address.url).pathname.slice(1);
  await storage().put(key, bytes, contentType);
  return call(caller, "/api/file/upload-complete", { uploadId, ...thing, ...(staffOnly ? { staffOnly } : {}) });
}

beforeAll(async () => {
  test_ = await createTestPlatformServer(OWNER_ROLE_CONFIGURATION);
  options = { server: test_.server, registry: createPlatformRegistry(test_.server) };
  const agent = { type: "artificial-intelligence" as const, authenticatedAt: new Date(Date.now() + 60_000) };
  manager = await test_.createCaller("vera", { ...agent, roles: ["manager"] });
  manufacturer = await test_.createCaller("nilson", { ...agent, roles: ["manufacturer"] });
  client = await test_.createCaller("eva", agent);
  stranger = await test_.createCaller("rui", agent);
  const job = await createTestAcceptedJob({ server: test_.server } as TestPlatformFlow, [
    { itemType: "curtain", quantity: 1, unitAmount: 10_000 },
  ]);
  ({ jobId } = job);
  [itemId] = job.itemIds as [string];
  [taskId] = job.taskIds as [string];
  await linkAccountParty(test_.server, client.accountId);
  await call(manager, "/api/task/assign", { taskId, accountId: manufacturer.accountId });
  const other = await createParty(test_.platform.database, { name: "Rita", kind: "person", roles: ["client"] });
  otherJobId = (
    (await call(manager, "/api/job/create", { clientPartyId: other, title: "Chair" })).body.result! as {
      jobId: string;
    }
  ).jobId;
});
afterAll(() => test_.close());

test("uploads an item's photo straight to the storage, lists it, reads it and keeps it from the client", async () => {
  const photo = await createTestImage("png");
  const done = await upload(manager, { thing: "item", thingId: itemId }, photo);
  expect(done).toEqual({
    status: 200,
    body: {
      result: {
        fileId: expect.any(String),
        contentType: "image/png",
        byteSize: photo.length,
        originalName: "sofa.png",
        staffOnly: false,
        createdAt: expect.any(String),
      },
    },
  });
  const { fileId } = done.body.result! as { fileId: string };
  expect([...storage().objects.keys()]).toContain(`development/platform/item-photo/${fileId}.png`);
  const listed = await call(manager, "/api/file/list", { thing: "item", thingId: itemId });
  expect(listed.body.result).toEqual({ items: [done.body.result], nextCursor: null });
  const read = await call(manager, "/api/file/read", { fileId, download: true });
  expect((read.body.result! as { address: string }).address).toContain(`item-photo/${fileId}.png`);
  // The client of the job sees it, until staff keep it from them.
  expect((await call(client, "/api/file/list", { thing: "item", thingId: itemId })).body.result).toMatchObject({
    items: [{ fileId }],
  });
  expect((await call(client, "/api/file/read", { fileId })).status).toBe(200);
  expect(await call(manager, "/api/file/visibility-set", { fileId, staffOnly: true })).toEqual({
    status: 200,
    body: { result: null },
  });
  await call(manager, "/api/file/visibility-set", { fileId, staffOnly: true });
  expect((await call(client, "/api/file/list", { thing: "item", thingId: itemId })).body.result).toMatchObject({
    items: [],
  });
  expect((await call(client, "/api/file/read", { fileId })).status).toBe(403);
  await call(manager, "/api/file/visibility-set", { fileId, staffOnly: false });
  expect((await call(client, "/api/file/read", { fileId })).status).toBe(200);
});

test("lets the workshop see an open job's photos and add photos of its own tasks, nothing more", async () => {
  const photo = await createTestImage("jpeg");
  const done = await upload(manufacturer, { thing: "task", thingId: taskId, staffOnly: true }, photo, {
    fileName: "seam.jpg",
    contentType: "image/jpeg",
  });
  expect(done.body.result).toMatchObject({ contentType: "image/jpeg", staffOnly: true });
  expect((await call(manufacturer, "/api/file/list", { thing: "item", thingId: itemId })).status).toBe(200);
  expect((await call(manufacturer, "/api/file/list", { thing: "job", thingId: jobId })).status).toBe(200);
  // Not an item's photo, not a job that isn't open, not the visibility.
  expect((await upload(manufacturer, { thing: "item", thingId: itemId }, photo)).status).toBe(403);
  expect((await call(manufacturer, "/api/file/list", { thing: "job", thingId: otherJobId })).status).toBe(403);
  const { fileId } = done.body.result! as { fileId: string };
  expect((await call(manufacturer, "/api/file/visibility-set", { fileId, staffOnly: false })).status).toBe(403);
  // The client never sees what staff keep, and a stranger nothing.
  expect((await call(client, "/api/file/list", { thing: "task", thingId: taskId })).body.result).toMatchObject({
    items: [],
  });
  expect((await call(stranger, "/api/file/list", { thing: "job", thingId: jobId })).status).toBe(403);
  expect((await call(client, "/api/file/list", { thing: "job", thingId: otherJobId })).status).toBe(403);
  // A task's photo the manufacturer took is theirs to delete.
  expect(await call(manufacturer, "/api/file/delete", { fileId })).toEqual({ status: 200, body: { result: null } });
});

test("takes a recorded invoice's PDF by upload, and keeps it while the invoice holds it", async () => {
  const pdf = createTestPdf();
  const done = await upload(manager, { thing: "invoice" }, pdf, {
    fileName: "FT-1.pdf",
    contentType: "application/pdf",
  });
  const { fileId } = done.body.result! as { fileId: string };
  const customerPartyId = await createParty(test_.platform.database, {
    name: "Lia",
    kind: "person",
    roles: ["client"],
  });
  const recorded = await call(manager, "/api/invoice/record", {
    kind: "invoice",
    customerPartyId,
    number: "FT 2027/1",
    atcud: "ABCD1234-1",
    issuedOn: "2027-01-04",
    total: { amount: 12_300, currency: "EUR" },
    tax: { amount: 2300, currency: "EUR" },
    fileId,
  });
  expect(recorded.status).toBe(200);
  expect((await call(manager, "/api/file/read", { fileId })).status).toBe(200);
  expect((await call(manufacturer, "/api/file/read", { fileId })).status).toBe(403);
  expect(await call(manager, "/api/file/delete", { fileId })).toEqual({
    status: 409,
    body: { refused: "file-kept", detail: { fileId } },
  });
  // A payout's document is uploaded the same way, without a thing's id.
  const payout = await upload(manager, { thing: "commission-payout" }, pdf, {
    fileName: "recibo.pdf",
    contentType: "application/pdf",
  });
  expect(payout.status).toBe(200);
});

test("refuses what can't be uploaded, and files that aren't there", async () => {
  const start = (input: object) =>
    call(manager, "/api/file/upload-create", { fileName: "a.png", contentType: "image/png", byteSize: 10, ...input });
  expect(
    (await start({ thing: "item", thingId: itemId, fileName: "a.pdf", contentType: "application/pdf" })).body,
  ).toEqual({
    refused: "upload-type",
  });
  expect((await start({ thing: "item", thingId: MISSING })).body).toEqual({
    refused: "thing-missing",
    detail: { thing: "item", thingId: MISSING },
  });
  expect((await start({ thing: "item" })).body).toEqual({ refused: "thing-id-missing", detail: { thing: "item" } });
  expect((await start({ thing: "invoice", thingId: MISSING })).body).toEqual({
    refused: "thing-id-unexpected",
    detail: { thing: "invoice" },
  });
  const started = (await start({ thing: "job", thingId: jobId })).body.result! as { uploadId: string };
  expect(
    (await call(manager, "/api/file/upload-complete", { uploadId: started.uploadId, thing: "job", thingId: jobId }))
      .body,
  ).toEqual({ refused: "upload-object" });
  expect((await call(manager, "/api/file/read", { fileId: MISSING })).body).toEqual({
    refused: "file-missing",
    detail: { fileId: MISSING },
  });
  for (const path of ["delete", "visibility-set"])
    expect((await call(manager, `/api/file/${path}`, { fileId: MISSING, staffOnly: true })).status).toBe(409);
  expect((await call(client, "/api/file/read", { fileId: MISSING })).status).toBe(403);
  expect((await call(manager, "/api/file/list", { thing: "party", thingId: MISSING })).body.result).toEqual({
    items: [],
    nextCursor: null,
  });
});

test("keeps the row when the storage won't let the object go", async () => {
  const done = await upload(manager, { thing: "job", thingId: jobId }, await createTestImage("png"));
  const { fileId } = done.body.result! as { fileId: string };
  const stubborn = { ...storage(), remove: async () => undefined };
  const operations = createFileOperations({ files: { ...test_.server.files, fileStorage: stubborn } });
  await expect(operations["file-delete"].run(test_.platform.database, { fileId })).rejects.toMatchObject({
    reason: "file-storage",
  });
  expect((await call(manager, "/api/file/read", { fileId })).status).toBe(200);
});

test("lists a file the platform wrote itself, which has no original name", async () => {
  const { fileId } = await insertFile(
    { database: test_.platform.database, ...test_.server.files, area: "platform" },
    {
      thing: "job-file",
      contentType: "application/pdf",
      byteSize: 4,
    },
  );
  await test_.platform.database.insertInto("file_job").values({ file_id: fileId, job_id: jobId }).execute();
  const listed = await call(manager, "/api/file/list", { thing: "job", thingId: jobId });
  expect(
    (listed.body.result as unknown as { items: { fileId: string; originalName: unknown }[] }).items,
  ).toContainEqual(expect.objectContaining({ fileId, originalName: null }));
});

test("shows the client the photos of their approvals and tasks, the job's own tasks too", async () => {
  const { approvalId } = (
    await call(manager, "/api/approval/create", { jobId, title: "Fabric", kind: "material", itemIds: [itemId] })
  ).body.result! as { approvalId: string };
  const taskTypeId = (await test_.platform.database.selectFrom("task_type").select("id").executeTakeFirstOrThrow()).id;
  const { taskId: jobTaskId } = (await call(manager, "/api/task/create", { jobId, taskTypeId })).body.result! as {
    taskId: string;
  };
  // The workshop adds photos only to the tasks it works on.
  expect((await upload(manufacturer, { thing: "task", thingId: jobTaskId }, await createTestImage("png"))).status).toBe(
    403,
  );
  for (const [thing, thingId] of [
    ["approval", approvalId],
    ["task", taskId],
    ["task", jobTaskId],
  ] as const) {
    const done = await upload(manager, { thing, thingId }, await createTestImage("png"));
    const { fileId } = done.body.result! as { fileId: string };
    expect((await call(client, "/api/file/read", { fileId })).status).toBe(200);
    expect((await call(stranger, "/api/file/read", { fileId })).status).toBe(403);
  }
});

test("lets a client upload to their own job, its items and approvals, checked for real, never kept from them", async () => {
  const { approvalId } = (
    await call(manager, "/api/approval/create", { jobId, title: "Colour", kind: "material", itemIds: [itemId] })
  ).body.result! as { approvalId: string };
  const photo = await createTestImage("jpeg");
  for (const [thing, thingId] of [
    ["job", jobId],
    ["item", itemId],
    ["approval", approvalId],
  ] as const) {
    // Asking to keep it from staff's client view is ignored: a client's own upload is always theirs to see.
    const done = await upload(client, { thing, thingId, staffOnly: true }, photo, {
      fileName: "window.jpg",
      contentType: "image/jpeg",
    });
    expect(done, thing).toMatchObject({
      status: 200,
      body: { result: { contentType: "image/jpeg", staffOnly: false } },
    });
    const { fileId } = done.body.result! as { fileId: string };
    expect([...storage().objects.keys()].some((key) => key.endsWith(`/${fileId}.jpg`))).toBe(true);
    expect((await call(client, "/api/file/list", { thing, thingId })).body.result).toMatchObject({
      items: expect.arrayContaining([expect.objectContaining({ fileId })]),
    });
    expect((await call(manager, "/api/file/read", { fileId })).status).toBe(200);
    expect((await call(stranger, "/api/file/read", { fileId })).status).toBe(403);
  }
  // The type comes from the bytes: a PDF named and declared as a photo is refused, and so is a PDF on an item (photos
  // only), whatever it is called.
  const pdf = await createTestPdf();
  expect(
    await upload(client, { thing: "job", thingId: jobId }, pdf, { fileName: "window.jpg", contentType: "image/jpeg" }),
  ).toMatchObject({ status: 409, body: { refused: "upload-mismatch" } });
  expect(
    await upload(client, { thing: "item", thingId: itemId }, pdf, {
      fileName: "window.jpg",
      contentType: "image/jpeg",
    }),
  ).toMatchObject({ status: 409, body: { refused: "upload-type" } });
  // Never another client's job, nor a task (the workshop's), nor anything without its id or that isn't there.
  for (const where of [
    { thing: "job", thingId: otherJobId },
    { thing: "task", thingId: taskId },
    { thing: "party", thingId: MISSING },
    { thing: "item", thingId: MISSING },
    { thing: "approval", thingId: MISSING },
    { thing: "job" },
  ])
    expect((await upload(client, where, photo)).status, JSON.stringify(where)).toBe(403);
  expect((await upload(stranger, { thing: "job", thingId: jobId }, photo)).status).toBe(403);
  // Completing names the thing again: another client's job is refused there too.
  const started = (
    await call(client, "/api/file/upload-create", {
      thing: "job",
      thingId: jobId,
      fileName: "a.png",
      contentType: "image/png",
      byteSize: 10,
    })
  ).body.result! as { uploadId: string };
  expect(
    (await call(client, "/api/file/upload-complete", { uploadId: started.uploadId, thing: "job", thingId: otherJobId }))
      .status,
  ).toBe(403);
});

test("refuses SVG on every thing, by its declared type and by its bytes", async () => {
  const svg = await createTestImage("svg");
  for (const [thing, thingId] of [
    ["item", itemId],
    ["task", taskId],
    ["job", jobId],
  ] as const)
    expect(
      await upload(manager, { thing, thingId }, svg, { fileName: "logo.svg", contentType: "image/svg+xml" }),
      thing,
    ).toMatchObject({ status: 409, body: { refused: "upload-type" } });
  // An SVG named and declared as a photo is refused by what its bytes are.
  expect(
    (await upload(manager, { thing: "item", thingId: itemId }, svg, { fileName: "logo.png", contentType: "image/png" }))
      .body.refused,
  ).toMatch(/^upload-(type|mismatch)$/);
});

test("takes the Files section's limits: images 25 MiB and 12,000 px a side, PDFs 20 MiB", async () => {
  expect(PLATFORM_UPLOAD_LIMITS).toEqual({
    maximumBytes: 25 * 1024 * 1024,
    maximumPdfBytes: 20 * 1024 * 1024,
    maximumWidth: 12_000,
    maximumHeight: 12_000,
    maximumPixels: 12_000 * 12_000,
    maximumFilesPerThing: 50,
  });
  const start = (input: object) => call(manager, "/api/file/upload-create", { thing: "job", thingId: jobId, ...input });
  const photo = { fileName: "wall.jpg", contentType: "image/jpeg" };
  const pdf = { fileName: "plan.pdf", contentType: "application/pdf" };
  expect((await start({ ...photo, byteSize: 25 * 1024 * 1024 })).status).toBe(200);
  expect((await start({ ...photo, byteSize: 25 * 1024 * 1024 + 1 })).body).toEqual({ refused: "upload-size" });
  expect((await start({ ...pdf, byteSize: 20 * 1024 * 1024 })).status).toBe(200);
  expect((await start({ ...pdf, byteSize: 20 * 1024 * 1024 + 1 })).body).toEqual({ refused: "upload-size" });
  // Completing checks with the same limits: wider than file-web-library's 4096 px and larger than its 5 MiB pass.
  const wide = await upload(
    manager,
    { thing: "item", thingId: itemId },
    await createTestImage("png", { width: 5000, height: 1 }),
  );
  expect(wide.status).toBe(200);
  const tall = await upload(
    manager,
    { thing: "item", thingId: itemId },
    await createTestImage("heic", { width: 12_000, height: 12_000 }),
    {
      fileName: "wall.heic",
      contentType: "image/heic",
    },
  );
  expect(tall.status).toBe(200);
  const tooTall = await upload(
    manager,
    { thing: "item", thingId: itemId },
    await createTestImage("heic", { width: 1, height: 12_001 }),
    {
      fileName: "wall.heic",
      contentType: "image/heic",
    },
  );
  expect(tooTall.body).toEqual({ refused: "upload-dimensions" });
  const big = createTestPdf({ objects: [`(${"a".repeat(6 * 1024 * 1024)})`] });
  expect((await upload(manager, { thing: "job", thingId: jobId }, big, pdf)).status).toBe(200);
});

test("keeps at most 50 files per thing, at the start and again at the end of an upload", async () => {
  const { approvalId } = (
    await call(manager, "/api/approval/create", { jobId, title: "Legs", kind: "material", itemIds: [itemId] })
  ).body.result! as { approvalId: string };
  const fileServer = { database: test_.platform.database, ...test_.server.files, area: "platform" };
  const add = async () => {
    const { fileId } = await insertFile(fileServer, { thing: "approval-file", contentType: "image/png", byteSize: 4 });
    await test_.platform.database
      .insertInto("file_approval")
      .values({ file_id: fileId, approval_id: approvalId })
      .execute();
  };
  for (let count = 0; count < 49; count += 1) await add();
  const photo = await createTestImage("png");
  const started = (
    await call(manager, "/api/file/upload-create", {
      thing: "approval",
      thingId: approvalId,
      fileName: "sofa.png",
      contentType: "image/png",
      byteSize: photo.length,
    })
  ).body.result! as { uploadId: string; address: { url: string } };
  // Another file arrives in between: the 50th is the one already there, so this one is refused at completion.
  await add();
  await storage().put(new URL(started.address.url).pathname.slice(1), photo, "image/png");
  expect(
    await call(manager, "/api/file/upload-complete", {
      uploadId: started.uploadId,
      thing: "approval",
      thingId: approvalId,
    }),
  ).toEqual({ status: 409, body: { refused: "file-limit", detail: { thing: "approval", maximum: 50 } } });
  expect((await call(manager, "/api/file/list", { thing: "approval", thingId: approvalId })).body.result).toMatchObject(
    {
      items: { length: 50 },
    },
  );
  expect((await upload(manager, { thing: "approval", thingId: approvalId }, photo)).body).toEqual({
    refused: "file-limit",
    detail: { thing: "approval", maximum: 50 },
  });
});

test("two uploads completing at once at 49 files: one is linked, the other refused, never 51", async () => {
  const { approvalId } = (
    await call(manager, "/api/approval/create", { jobId, title: "Arms", kind: "material", itemIds: [itemId] })
  ).body.result! as { approvalId: string };
  const fileServer = { database: test_.platform.database, ...test_.server.files, area: "platform" };
  for (let count = 0; count < 49; count += 1) {
    const { fileId } = await insertFile(fileServer, { thing: "approval-file", contentType: "image/png", byteSize: 4 });
    await test_.platform.database
      .insertInto("file_approval")
      .values({ file_id: fileId, approval_id: approvalId })
      .execute();
  }
  const photo = await createTestImage("png");
  const start = async () => {
    const started = (
      await call(manager, "/api/file/upload-create", {
        thing: "approval",
        thingId: approvalId,
        fileName: "sofa.png",
        contentType: "image/png",
        byteSize: photo.length,
      })
    ).body.result! as { uploadId: string; address: { url: string } };
    await storage().put(new URL(started.address.url).pathname.slice(1), photo, "image/png");
    return started.uploadId;
  };
  const uploads = [await start(), await start()];
  // Each completion in its own transaction on the server's database, as two requests are.
  const complete = createFileOperations(test_.server)["file-upload-complete"];
  const answers = await Promise.allSettled(
    uploads.map((uploadId) =>
      complete.run(test_.platform.database, { uploadId, thing: "approval", thingId: approvalId }),
    ),
  );
  expect(answers.map((answer) => answer.status).sort()).toEqual(["fulfilled", "rejected"]);
  expect((answers.find((answer) => answer.status === "rejected") as PromiseRejectedResult).reason).toMatchObject({
    reason: "file-limit",
  });
  const linked = await test_.platform.database
    .selectFrom("file_approval")
    .select("file_id")
    .where("approval_id", "=", approvalId)
    .execute();
  expect(linked).toHaveLength(50);
});
