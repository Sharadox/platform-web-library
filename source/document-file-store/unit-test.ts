import { afterAll, beforeAll, expect, test } from "vitest";
import { hashPdf } from "@sharadox/pdf-web-library/pdf-hash";
import { readFiles } from "@sharadox/file-web-library/file-record";
import { storeDocumentFile } from "@sharadox/platform-web-library/document-file-store";
import { readDocumentFile } from "@sharadox/platform-web-library/document-file-read";
import { PLATFORM_FILE_AREA } from "@sharadox/platform-web-library/platform-options";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("keeps a document: its row, then its object, under the platform's area, with its SHA-256", async () => {
  const { server } = platform;
  const bytes = new TextEncoder().encode("%PDF-1.3 a document");
  const stored = await storeDocumentFile(server, server.database, { thing: "terms", bytes, name: "Terms 2027-01.pdf" });
  expect(stored.sha256).toBe(hashPdf(bytes));
  const [file] = await readFiles(
    { ...server.files, database: server.database, area: PLATFORM_FILE_AREA },
    { fileIds: [stored.fileId] },
  );
  expect(file).toMatchObject({
    thing: "terms",
    contentType: "application/pdf",
    originalName: "Terms 2027-01.pdf",
    key: `development/platform/terms/${stored.fileId}.pdf`,
  });
  expect(await readDocumentFile(server, stored.fileId)).toEqual(bytes);
});

test("reads nothing of a file it doesn't have, nor of one whose object is gone", async () => {
  const { server } = platform;
  expect(await readDocumentFile(server, "01900000-0000-7000-8000-000000000000")).toBeNull();
  const bytes = new TextEncoder().encode("%PDF-1.3 gone");
  const { fileId } = await storeDocumentFile(server, server.database, { thing: "terms", bytes, name: "Gone.pdf" });
  await server.files.fileStorage.remove(`development/platform/terms/${fileId}.pdf`);
  expect(await readDocumentFile(server, fileId)).toBeNull();
});
