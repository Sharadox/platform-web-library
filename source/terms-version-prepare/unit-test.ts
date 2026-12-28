import { afterAll, beforeAll, expect, test } from "vitest";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { hashPdf } from "@sharadox/pdf-web-library/pdf-hash";
import { readDocumentFile } from "@sharadox/platform-web-library/document-file-read";
import { prepareTermsVersions } from "@sharadox/platform-web-library/terms-version-prepare";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

test("records the configuration's terms in each language once, each with its PDF and that PDF's SHA-256", async () => {
  const { server } = platform;
  const ids = await prepareTermsVersions(server);
  expect(Object.keys(ids)).toEqual(["pt", "en"]);
  const rows = await server.database
    .selectFrom("terms_version")
    .select(["id", "identifier", "locale_identifier", "sha_256", "file_id"])
    .orderBy("locale_identifier")
    .execute();
  expect(rows.map((row) => [row.identifier, row.locale_identifier])).toEqual([
    ["2026-12-placeholder", "en"],
    ["2026-12-placeholder", "pt"],
  ]);
  const portuguese = rows.find((row) => row.locale_identifier === "pt")!;
  expect(ids.pt).toBe(portuguese.id);
  const pdf = (await readDocumentFile(server, portuguese.file_id))!;
  expect(hashPdf(pdf)).toBe(portuguese.sha_256);
  const [page] = await readPdfText(pdf);
  expect(page).toContain("Termos e Condições");
  expect(page).toContain("Ao aceitar o orçamento, concorda com os termos e condições.");
  expect(page).toContain("Versão 2026-12-placeholder");
  expect(await prepareTermsVersions(server)).toEqual(ids);
  expect(await server.database.selectFrom("terms_version").select("id").execute()).toHaveLength(2);
});
