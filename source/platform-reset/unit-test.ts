import { afterAll, beforeAll, expect, test } from "vitest";
import { createUpload } from "@sharadox/file-web-library/upload-create";
import { uploadKey } from "@sharadox/file-web-library/file-key";
import { sql } from "kysely";
import { insertFile } from "@sharadox/file-web-library/file-record";
import { createTermsVersion } from "@sharadox/work-web-library/terms-version-create";
import { createMoney } from "@sharadox/money-web-library/money";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { preparePlatform } from "@sharadox/platform-web-library/platform-prepare";
import { resetPlatform } from "@sharadox/platform-web-library/platform-reset";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { MemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;

/** A stored PDF of the platform, its object in the memory storage, linked by `link` when given. */
async function storeFile(thing: string) {
  const options = createPlatformOptions(subject.server);
  const file = await insertFile(options.file, { thing, contentType: "application/pdf", byteSize: 4 });
  await (subject.server.files.fileStorage as MemoryFileStorage).put(
    file.key,
    new Uint8Array([37, 80, 68, 70]),
    "application/pdf",
  );
  return file;
}
const count = async (
  table:
    | "party"
    | "job"
    | "file"
    | "task_type"
    | "storage_location"
    | "payment_schedule_step"
    | "configuration_retired"
    | "vehicle",
) => (await subject.platform.database.selectFrom(table).select("id").execute()).length;

beforeAll(async () => {
  subject = await createTestPlatformServer();
  await preparePlatform(subject.server);
});
afterAll(() => subject.close());

test("refuses on production and changes nothing", async () => {
  const platformServer = subject.server;
  const production = {
    ...platformServer,
    account: { ...platformServer.account, application: { identifier: "example", branch: "index" } },
  };
  expect(await resetPlatform(production)).toEqual({ reset: false, reason: "branch-protected" });
  expect(await resetPlatform({ ...platformServer, files: { ...platformServer.files, branch: "index" } })).toEqual({
    reset: false,
    reason: "branch-protected",
  });
  expect(await count("party")).toBe(3);
});

test("deletes every file but the configuration's, objects first, then every row but the configuration, then seeds again", async () => {
  const { database } = subject.platform;
  const platformServer = subject.server;
  const terms = await storeFile("terms");
  await createTermsVersion(database, {
    identifier: "2027-01",
    localeIdentifier: "pt",
    sha256: "a".repeat(64),
    fileId: terms.fileId,
  });
  const [party] = await database.selectFrom("party").select("id").execute();
  const request = await createPaymentRequest(
    database,
    { payerPartyId: party!.id, dueDate: "2027-01-10", amount: createMoney(100, "EUR") },
    createPlatformOptions(platformServer).payment,
  );
  const document = await storeFile("payment-request");
  await database
    .insertInto("payment_request_file")
    .values({ payment_request_id: request.id, file_id: document.fileId })
    .execute();
  await database
    .insertInto("job_payment_request")
    .values({
      job_id: (await database.selectFrom("job").select("id").executeTakeFirstOrThrow()).id,
      payment_request_id: request.id,
    })
    .execute();
  const photo = await storeFile("photo");
  const [job] = await database.selectFrom("job").select("id").execute();
  await database.insertInto("file_job").values({ file_id: photo.fileId, job_id: job!.id }).execute();
  await database.insertInto("configuration_retired").values({ table_name: "warehouse", row_id: job!.id }).execute();
  const configuration = [
    await count("task_type"),
    await count("storage_location"),
    await count("payment_schedule_step"),
    await count("vehicle"),
  ];

  expect(await resetPlatform(platformServer)).toEqual({ reset: true, files: 2 });
  // The terms' files stay: the configuration's (preparePlatform's, one per language) and the one recorded here.
  const kept = await database.selectFrom("terms_version").select("file_id").execute();
  expect(kept).toHaveLength(3);
  const keys = [...(platformServer.files.fileStorage as MemoryFileStorage).objects.keys()];
  expect(keys).toHaveLength(3);
  expect(keys).toContain(terms.key);
  expect((await database.selectFrom("file").select("id").orderBy("id").execute()).map((file) => file.id)).toEqual(
    kept.map((row) => row.file_id).sort(),
  );
  expect(await database.selectFrom("payment_request").select("id").execute()).toEqual([]);
  expect([
    await count("task_type"),
    await count("storage_location"),
    await count("payment_schedule_step"),
    await count("vehicle"),
  ]).toEqual(configuration);
  expect(configuration[3]).toBe(1);
  // The configuration written again: nothing the data used is left to retire.
  expect(await count("configuration_retired")).toBe(0);
  expect(await count("party")).toBe(3);
  expect(await database.selectFrom("job").select("id").where("id", "=", job!.id).execute()).toEqual([]);
  expect(await count("job")).toBe(1);
});

test("stops before deleting files when an object won't go, and says so", async () => {
  const platformServer = subject.server;
  const kept = await storeFile("photo");
  const storage = platformServer.files.fileStorage as MemoryFileStorage;
  const stubborn = {
    ...platformServer,
    files: {
      ...platformServer.files,
      fileStorage: Object.assign(Object.create(storage) as typeof storage, { remove: async () => undefined }),
    },
  };
  expect(await resetPlatform(stubborn)).toEqual({ reset: false, reason: "file-storage" });
  expect(
    await subject.platform.database.selectFrom("file").select("id").where("id", "=", kept.fileId).execute(),
  ).toHaveLength(1);
  expect(await resetPlatform(platformServer)).toEqual({ reset: true, files: 1 });
});

test("deletes the unfinished uploads, each object first", async () => {
  const platformServer = subject.server;
  const options = createPlatformOptions(platformServer);
  const storage = platformServer.files.fileStorage as MemoryFileStorage;
  const upload = async () => {
    const created = await createUpload(options.file, {
      declaredType: "application/pdf",
      fileName: "Plan.pdf",
      byteSize: 4,
      types: ["pdf"],
    });
    if (!created.created) throw new Error(created.reason);
    const key = uploadKey({ branch: "development", area: "platform", uploadId: created.uploadId });
    await storage.put(key, new Uint8Array([37, 80, 68, 70]), "application/pdf");
    return key;
  };
  const key = await upload();
  const stubborn = {
    ...platformServer,
    files: {
      ...platformServer.files,
      fileStorage: Object.assign(Object.create(storage) as typeof storage, { remove: async () => undefined }),
    },
  };
  expect(await resetPlatform(stubborn)).toEqual({ reset: false, reason: "file-storage" });
  expect(storage.objects.has(key)).toBe(true);
  expect(await resetPlatform(platformServer)).toEqual({ reset: true, files: 0 });
  expect(storage.objects.has(key)).toBe(false);
  expect(await subject.platform.database.selectFrom("upload").select("id").execute()).toEqual([]);
});

test("says which tables keep each other's rows, and deletes nothing", async () => {
  const { database } = subject.platform;
  const platformServer = subject.server;
  await sql`create table cycle_first (id uuid primary key, second_id uuid);
    create table cycle_second (id uuid primary key, first_id uuid references cycle_first (id));
    alter table cycle_first add foreign key (second_id) references cycle_second (id);
    insert into cycle_first values ('0193f0a0-0000-7000-8000-000000000001', null);
    insert into cycle_second values ('0193f0a0-0000-7000-8000-000000000002', '0193f0a0-0000-7000-8000-000000000001');
    update cycle_first set second_id = '0193f0a0-0000-7000-8000-000000000002'`.execute(database);
  await expect(resetPlatform(platformServer)).rejects.toThrow(
    "the tables cycle_first, cycle_second keep each other's rows",
  );
  expect(await count("party")).toBe(3);
  await sql`drop table cycle_first, cycle_second cascade`.execute(database);
});

test("puts the configuration back to the company's: a row staff added since is gone, a row staff changed is the configuration's again", async () => {
  const { database } = subject.platform;
  const added = await database
    .insertInto("tax_rate")
    .values({ identifier: "standard", basis_points: 2300 })
    .returning("id")
    .executeTakeFirstOrThrow();
  const reduced = await database
    .updateTable("tax_rate")
    .set({ basis_points: 1300 })
    .where("identifier", "=", "reduced-6")
    .returning("id")
    .executeTakeFirstOrThrow();
  const warehouse = await database
    .insertInto("warehouse")
    .values({ identifier: "garage" })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("configuration_edited")
    .values([
      { table_name: "tax_rate", row_id: added.id },
      { table_name: "tax_rate", row_id: reduced.id },
      { table_name: "warehouse", row_id: warehouse.id },
    ])
    .execute();

  expect(await resetPlatform(subject.server)).toMatchObject({ reset: true });
  const rates = await database
    .selectFrom("tax_rate")
    .select(["identifier", "basis_points"])
    .orderBy("identifier")
    .execute();
  expect(rates).toEqual([
    { identifier: "reduced-6", basis_points: 600 },
    { identifier: "standard-23", basis_points: 2300 },
  ]);
  expect((await database.selectFrom("warehouse").select("identifier").execute()).map((row) => row.identifier)).toEqual([
    "workshop",
  ]);
  expect(await database.selectFrom("configuration_edited").select("id").execute()).toEqual([]);
});

test("restarts every document counter: after a reset, the first payment request of the year is 1 again", async () => {
  const { database } = subject.platform;
  const options = createPlatformOptions(subject.server).payment;
  const [party] = await database.selectFrom("party").select("id").execute();
  const ask = async () =>
    (
      await createPaymentRequest(
        database,
        { payerPartyId: party!.id, dueDate: "2027-01-10", amount: createMoney(100, "EUR") },
        options,
      )
    ).number;
  const first = await ask();
  expect(first).toMatch(/^\d{4}\/\d+$/);
  const year = first.split("/")[0];
  expect(await ask()).toBe(`${year}/${Number(first.split("/")[1]) + 1}`);
  expect(await resetPlatform(subject.server)).toMatchObject({ reset: true });
  // Only what the seed numbers again is counted after it (its jobs); the payment requests' counter is gone.
  expect(
    await database
      .selectFrom("sequence")
      .select("identifier")
      .where("identifier", "like", "payment-request%")
      .execute(),
  ).toEqual([]);
  const [again] = await database.selectFrom("party").select("id").execute();
  const restarted = await createPaymentRequest(
    database,
    { payerPartyId: again!.id, dueDate: "2027-01-10", amount: createMoney(100, "EUR") },
    options,
  );
  expect(restarted.number).toBe(`${year}/1`);
});
