import { afterAll, beforeAll, expect, test } from "vitest";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { renderPaymentRequestPdf } from "@sharadox/platform-web-library/payment-request-pdf-render";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2026-12-21T10:00:00Z") });
});
afterAll(() => platform.close());

test("renders a job's scheduled request in its payer's language", async () => {
  const job = await acceptTestJob(platform, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
  const { payment_request_id } = await platform.server.database
    .selectFrom("job_payment_request")
    .select("payment_request_id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const { number } = await platform.server.database
    .selectFrom("job")
    .select("number")
    .where("id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const rendered = (await renderPaymentRequestPdf(platform.server, payment_request_id))!;
  expect(rendered.locale).toBe("pt");
  expect(rendered.name).toMatch(/^Pedido de Pagamento 2026-\d+\.pdf$/);
  const [page] = (await readPdfText(rendered.bytes)).map((text) => text.replaceAll("\u00a0", " "));
  expect(page).toContain(`Trabalho ${number} · Sala · 50% · Na Aceitação 100,00 €`);
  expect(page).toContain("A Pagar 100,00 €");
});

test("renders a request outside any job", async () => {
  const { server } = platform;
  const payerPartyId = await createParty(server.database, { name: "Ann Lee", kind: "person", language: "en" });
  const { id } = await createPaymentRequest(
    server.database,
    { payerPartyId, amount: { amount: 2_500, currency: "EUR" }, dueDate: "2027-01-10" },
    platform.flow.options.payment,
  );
  const [page] = (await readPdfText((await renderPaymentRequestPdf(server, id))!.bytes)).map((text) =>
    text.replaceAll("\u00a0", " "),
  );
  expect(page).toMatch(/Payment Request \S+ €25\.00/);
});

test("renders nothing for a request that isn't there", async () => {
  expect(await renderPaymentRequestPdf(platform.server, "01900000-0000-7000-8000-000000000000")).toBeNull();
});
