import { afterAll, beforeAll, expect, test } from "vitest";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { createJobTasks } from "@sharadox/work-web-library/job-task-create";
import { freezeQuotation } from "@sharadox/work-web-library/quotation-freeze";
import { createTestQuotation } from "@sharadox/work-web-library/test-quotation";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { renderQuotationPdf } from "@sharadox/platform-web-library/quotation-pdf-render";
import { prepareTermsVersions } from "@sharadox/platform-web-library/terms-version-prepare";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
let termsVersionIds: Record<string, string>;
beforeAll(async () => {
  platform = await createTestPlatformFlow({
    configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, words: { en: { "platform.item_type.curtain": "Curtain" } } },
    now: () => new Date("2026-12-21T10:00:00Z"),
  });
  termsVersionIds = await prepareTermsVersions(platform.server);
});
afterAll(() => platform.close());

/** A draft quotation of a job of a client speaking `language`, carrying the terms in `termsLocale`. */
async function draftQuotation(language: string, termsLocale: string) {
  const { database } = platform.server;
  const clientPartyId = await createParty(database, {
    name: "Ann Lee",
    kind: "person",
    emails: ["ann@example.com"],
    language,
  });
  const { id: itemTypeId } = await database
    .selectFrom("item_type")
    .select("id")
    .where("identifier", "=", "curtain")
    .executeTakeFirstOrThrow();
  const { jobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Living room curtains", quantity: 3, unitAmount: 12_000, itemTypeId }],
  });
  const { quotationId } = await freezeQuotation(
    database,
    { jobId, validityDays: 30, termsVersionId: termsVersionIds[termsLocale]! },
    platform.flow.options.work,
  );
  return quotationId;
}

test("renders a quotation in the language of the terms it carries, with its lines, materials and terms", async () => {
  const quotationId = await draftQuotation("en", "en");
  const { database } = platform.server;
  const { job_id } = await database
    .selectFrom("quotation")
    .select("job_id")
    .where("id", "=", quotationId)
    .executeTakeFirstOrThrow();
  const [cutting, sewing] = await createJobTasks(database, job_id);
  const stock = platform.flow.options.stock;
  const linen = await createStockItem(database, { name: "Linen", sku: "LIN", unit: "meter" }, stock);
  const lining = await createStockItem(database, { name: "Lining", sku: "LNG", unit: "meter" }, stock);
  await database
    .insertInto("task_material")
    .values([
      { task_id: cutting!, stock_item_id: linen.id, quantity: "3" },
      { task_id: sewing!, stock_item_id: linen.id, quantity: "1" },
      { task_id: sewing!, stock_item_id: lining.id, quantity: "3" },
    ])
    .execute();
  const rendered = (await renderQuotationPdf(platform.server, quotationId))!;
  expect(rendered.locale).toBe("en");
  expect(rendered.name).toMatch(/^Quotation Q-2026-\d{4}\.pdf$/);
  const [first, second] = (await readPdfText(rendered.bytes)).map((page) => page.replaceAll("\u00a0", " "));
  expect(first).toContain("Living room curtains 3 m €120.00 €360.00");
  expect(first).toContain("Curtain · Linen · Lining");
  expect(first).toContain(`https://platform.example.com/en/quotation/${quotationId}`);
  expect(second).toContain("The quotation is valid for a period of 30 days after its issue date.");
  const terms = await platform.server.database
    .selectFrom("terms_version")
    .select("sha_256")
    .where("id", "=", termsVersionIds.en!)
    .executeTakeFirstOrThrow();
  expect(second).toContain(`Version 2026-12-placeholder · SHA-256 ${terms.sha_256}`);
});

test("renders a quotation without recorded terms in its client's language, with the current terms", async () => {
  const { database } = platform.server;
  const clientPartyId = await createParty(database, { name: "Rui Sá", kind: "person", language: "pt" });
  const { jobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Almofada", quantity: 1, unitAmount: 5_000 }],
  });
  const { quotationId } = await createTestQuotation(database, platform.flow.options.work, {
    jobId,
    terms: false,
    file: false,
  });
  const rendered = (await renderQuotationPdf(platform.server, quotationId))!;
  expect(rendered.locale).toBe("pt");
  const [, second] = await readPdfText(rendered.bytes);
  expect(second).toContain("Versão 2026-12-placeholder");
  expect(second).not.toContain("SHA-256");
});

test("renders nothing for a quotation that isn't there", async () => {
  expect(await renderQuotationPdf(platform.server, "01900000-0000-7000-8000-000000000000")).toBeNull();
});

test("refuses terms the configuration no longer has", async () => {
  const quotationId = await draftQuotation("pt", "pt");
  const { server } = platform;
  const configuration = server.configuration;
  await expect(
    renderQuotationPdf(
      {
        ...server,
        configuration: {
          ...configuration,
          documents: { ...configuration.documents, terms: { ...configuration.documents.terms, version: "2027-01" } },
        },
      },
      quotationId,
    ),
  ).rejects.toThrow('The terms "2026-12-placeholder" in "pt" are not in the configuration');
});
