import { afterAll, beforeAll, expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { readPaymentRequestEmail } from "@sharadox/platform-web-library/payment-request-email-read";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2026-12-21T10:00:00Z") });
});
afterAll(() => platform.close());

const message = (identifier: "payment-requested" | "payment-reminder", subjectId: string) => ({
  identifier,
  audience: "client" as const,
  subjectId,
  jobId: null,
});

test("attaches the request's PDF, rendered and kept the first time, with a link to pay online", async () => {
  const { server } = platform;
  const { database } = server;
  const job = await acceptTestJob(platform, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
  const { payment_request_id: id } = await database
    .selectFrom("job_payment_request")
    .select("payment_request_id")
    .where("job_id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const email = (await readPaymentRequestEmail(server, database, message("payment-requested", id)))!;
  expect(email).toMatchObject({
    identifier: "payment-requested",
    partyId: job.clientPartyId,
    locale: "pt",
    values: { amount: "100,00\u00a0€", date: "21/12/2026" },
    page: { path: `payment-request/${id}`, link: { type: "payment-request", subjectId: id } },
    optional: false,
  });
  expect(email.attachments).toHaveLength(1);
  expect(email.values.number).toMatch(/^2026\/\d+$/);
  expect(email.attachments![0]!.filename).toBe(`Pedido de Pagamento ${email.values.number!.replace("/", "-")}.pdf`);
  const kept = await database
    .selectFrom("payment_request_file")
    .select("file_id")
    .where("payment_request_id", "=", id)
    .execute();
  expect(kept).toHaveLength(1);
  const again = (await readPaymentRequestEmail(server, database, message("payment-requested", id)))!;
  expect(again.attachments![0]!.content).toEqual(email.attachments![0]!.content);
  expect(
    await database.selectFrom("payment_request_file").select("file_id").where("payment_request_id", "=", id).execute(),
  ).toEqual(kept);
});

test("reminds of what is still owed, without attachments; nothing for an unknown request", async () => {
  const { server, flow } = platform;
  const job = await acceptTestJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const request = await createPaymentRequest(
    server.database,
    { payerPartyId: job.clientPartyId, dueDate: "2027-01-10", amount: createMoney(5_000, "EUR") },
    flow.options.payment,
  );
  const email = (await readPaymentRequestEmail(server, server.database, message("payment-reminder", request.id)))!;
  expect(email).toMatchObject({
    values: { amount: "50,00\u00a0€", date: "10/01/2027" },
    attachments: [],
    optional: true,
  });
  expect(
    await readPaymentRequestEmail(
      server,
      server.database,
      message("payment-reminder", "01900000-0000-7000-8000-000000000000"),
    ),
  ).toBeNull();
});
