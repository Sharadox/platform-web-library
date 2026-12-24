import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { attachQuotationFile } from "@sharadox/work-web-library/quotation-file-attach";
import { freezeQuotation } from "@sharadox/work-web-library/quotation-freeze";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { storeDocumentFile } from "@sharadox/platform-web-library/document-file-store";
import { readQuotationEmail } from "@sharadox/platform-web-library/quotation-email-read";
import { renderQuotationPdf } from "@sharadox/platform-web-library/quotation-pdf-render";
import { prepareTermsVersions } from "@sharadox/platform-web-library/terms-version-prepare";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
let termsVersionIds: Record<string, string>;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2026-12-21T10:00:00Z") });
  termsVersionIds = await prepareTermsVersions(platform.server);
});
afterAll(() => platform.close());

/** A quotation of a client speaking Portuguese, frozen under the Portuguese terms, with its PDF attached or not. */
async function createQuotation({ file = true, terms = true } = {}) {
  const { server } = platform;
  const { database } = server;
  const clientPartyId = await createParty(database, {
    name: "Ana Silva",
    kind: "person",
    emails: ["ana@example.com"],
    language: "pt",
  });
  const { jobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Cortinados", quantity: 1, unitAmount: 45_125 }],
  });
  const { quotationId } = await freezeQuotation(
    database,
    { jobId, validityDays: 30, ...(terms ? { termsVersionId: termsVersionIds.pt! } : {}) },
    platform.flow.options.work,
  );
  if (file) {
    const rendered = (await renderQuotationPdf(server, quotationId))!;
    const stored = await storeDocumentFile(server, database, { thing: "quotation", ...rendered });
    await attachQuotationFile(database, { quotationId, ...stored });
  }
  return { quotationId, jobId, clientPartyId };
}

const message = (identifier: "quotation-sent" | "quotation-accepted" | "quotation-expiring", subjectId: string) => ({
  identifier,
  audience: "client" as const,
  subjectId,
  jobId: null,
});

test("sends the quotation's PDF with a link to accept it online, in the client's language", async () => {
  const { server } = platform;
  const { quotationId, clientPartyId } = await createQuotation();
  const email = (await readQuotationEmail(server, server.database, message("quotation-sent", quotationId)))!;
  const number = email.values.number!;
  expect(number).toMatch(/^2026\/\d+$/);
  expect(email).toMatchObject({
    identifier: "quotation-sent",
    partyId: clientPartyId,
    locale: "pt",
    values: { amount: "451,25\u00a0€", date: "20/01/2027" },
    page: { path: `quotation/${quotationId}`, link: { type: "quotation", subjectId: quotationId } },
    optional: false,
  });
  expect(email.attachments!.map((file) => [file.filename, file.contentType])).toEqual([
    [`Orçamento ${number.replace("/", "-")}.pdf`, "application/pdf"],
  ]);
  expect(new TextDecoder().decode(email.attachments![0]!.content.slice(0, 5))).toBe("%PDF-");
  const expiring = (await readQuotationEmail(server, server.database, message("quotation-expiring", quotationId)))!;
  expect(expiring).toMatchObject({ optional: true, attachments: [] });
});

test("sends the accepted quotation and its terms to keep, leading to the client's work", async () => {
  const { server } = platform;
  const { quotationId } = await createQuotation();
  const email = (await readQuotationEmail(server, server.database, message("quotation-accepted", quotationId)))!;
  const number = email.values.number!;
  const { job_number } = await server.database
    .selectFrom("quotation")
    .innerJoin("job", "job.id", "quotation.job_id")
    .select("job.number as job_number")
    .where("quotation.id", "=", quotationId)
    .executeTakeFirstOrThrow();
  expect(email.page).toEqual({ path: `work/${job_number}` });
  expect(email.attachments!.map((file) => file.filename)).toEqual([
    `Orçamento ${number.replace("/", "-")}.pdf`,
    "Termos e Condições 2026-12-placeholder.pdf",
  ]);
});

test("sends without attachments when the quotation has no PDF or terms, and nothing for an unknown quotation", async () => {
  const { server } = platform;
  const { quotationId } = await createQuotation({ file: false, terms: false });
  const email = (await readQuotationEmail(server, server.database, message("quotation-accepted", quotationId)))!;
  expect(email.attachments).toEqual([]);
  expect(
    await readQuotationEmail(
      server,
      server.database,
      message("quotation-sent", "01900000-0000-7000-8000-000000000000"),
    ),
  ).toBeNull();
});
