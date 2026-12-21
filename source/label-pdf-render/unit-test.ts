import { afterAll, beforeAll, expect, test } from "vitest";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { writeWarehouses } from "@sharadox/platform-web-library/warehouse-configuration-write";
import { renderLabelPdf } from "@sharadox/platform-web-library/label-pdf-render";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
  await writeWarehouses(platform.server.database, platform.server.configuration.warehouses);
});
afterAll(() => platform.close());

test("renders the labels asked for, on sheets or for a label printer, in the company's language unless told", async () => {
  const { database } = platform.server;
  const locations = await database.selectFrom("storage_location").select("id").orderBy("code").execute();
  const storageLocationIds = locations.map((one) => one.id);
  const sheet = await renderLabelPdf(platform.server, { storageLocationIds }, { format: "sheet" });
  expect(sheet.name).toBe("Etiquetas.pdf");
  expect(sheet.locale).toBe("pt");
  const [page] = await readPdfText(sheet.bytes);
  expect(page).toMatch(/^A-01 A-02 F-01\nworkshop workshop workshop\n\S{4}-\S{4} /);
  const printer = await renderLabelPdf(platform.server, { storageLocationIds }, { format: "printer", locale: "en" });
  expect(printer.name).toBe("Labels.pdf");
  expect(await readPdfText(printer.bytes)).toHaveLength(3);
});
