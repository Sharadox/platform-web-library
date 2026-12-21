import { afterAll, beforeAll, expect, test } from "vitest";
import { createUpload } from "@sharadox/file-web-library/upload-create";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createTestQuotation } from "@sharadox/work-web-library/test-quotation";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { runPlatformMaintenance } from "@sharadox/platform-web-library/platform-maintenance";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { MemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage/type";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

const DAY = 86_400_000;
let subject: TestPlatformServer;
const later = new Date(Date.now() + 100 * DAY);

beforeAll(async () => {
  subject = await createTestPlatformServer();
  subject.server = { ...subject.server, now: () => later };
});
afterAll(() => subject.close());

test("deletes what is no longer needed, each library's way, and counts it", async () => {
  const { database } = subject.platform;
  const platformServer = subject.server;
  const options = createPlatformOptions(platformServer);
  await database
    .insertInto("address")
    .values({ line_1: "Rua Velha 1", postal_code: "8135-000", locality: "Almancil", country_code: "PT" })
    .execute();
  await database.insertInto("provider_event").values({ provider_identifier: "stripe", event_id: "evt_1" }).execute();
  const upload = await createUpload(options.file, { declaredType: "image/png", fileName: "Sofa.png", byteSize: 10 });
  expect(upload.created).toBe(true);
  await (platformServer.files.fileStorage as MemoryFileStorage).put(
    "development/platform/photo/0193f0a0-0000-7000-8000-0000000000aa.png",
    new Uint8Array([1]),
    "image/png",
  );
  const clientPartyId = await createParty(database, { name: "Ana Silva", kind: "person" });
  const { jobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Sofa", quantity: 1, unitAmount: 85_000 }],
  });
  const { quotationId } = await createTestQuotation(database, options.work, { jobId, terms: false, file: false });
  for (const [hash, days] of [
    ["a", 1],
    ["b", 400],
  ] as const) {
    await database.transaction().execute(async (transaction) => {
      const link = await transaction
        .insertInto("document_link")
        .values({ token_hash: hash.repeat(64), expires_at: new Date(Date.now() + days * DAY) })
        .returning("id")
        .executeTakeFirstOrThrow();
      await transaction
        .insertInto("document_link_quotation")
        .values({ document_link_id: link.id, quotation_id: quotationId })
        .execute();
    });
  }

  expect(await runPlatformMaintenance(platformServer)).toEqual({
    addresses: 1,
    providerEvents: 1,
    uploads: 1,
    orphanFiles: 1,
    documentLinks: 1,
  });
  expect(await database.selectFrom("document_link").select("token_hash").execute()).toEqual([
    { token_hash: "b".repeat(64) },
  ]);
  expect(await runPlatformMaintenance(platformServer)).toEqual({
    addresses: 0,
    providerEvents: 0,
    uploads: 0,
    orphanFiles: 0,
    documentLinks: 0,
  });
});

test("uses the real clock unless told", async () => {
  const fresh = await createTestPlatformServer();
  expect(await runPlatformMaintenance(fresh.server)).toMatchObject({ documentLinks: 0 });
  await fresh.close();
});
