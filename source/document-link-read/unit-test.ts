import { afterAll, beforeAll, expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { createPaymentRequest } from "@sharadox/payment-web-library/payment-request-create";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { createApproval } from "@sharadox/work-web-library/approval-create";
import { createDocumentLink } from "@sharadox/platform-web-library/document-link-create";
import { readDocumentLink } from "@sharadox/platform-web-library/document-link-read";
import {
  createTestAcceptedJob,
  createTestAddress,
  createTestPlatformFlow,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({ now: () => new Date("2027-01-01T10:00:00Z") });
});
afterAll(() => platform.close());

test("opens the thing of each type until the link expires, and nothing for an unknown token", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const request = await createPaymentRequest(
    database,
    { payerPartyId: job.clientPartyId, dueDate: "2027-01-10", amount: createMoney(100, "EUR") },
    flow.options.payment,
  );
  const approvalId = await createApproval(database, { jobId: job.jobId, title: "Fabric", kind: "material" });
  const appointment = await createAppointment(
    database,
    {
      addressId: await createTestAddress(platform),
      startsAt: new Date("2027-01-12T10:00:00Z"),
      endsAt: new Date("2027-01-12T12:00:00Z"),
    },
    flow.options.schedule,
  );
  const expiresAt = new Date("2027-01-02T10:00:00Z");
  for (const [type, subjectId] of [
    ["quotation", job.quotationId],
    ["payment-request", request.id],
    ["approval", approvalId],
    ["appointment", appointment.id],
  ] as const) {
    const token = await createDocumentLink(database, { type, subjectId, expiresAt });
    expect(await readDocumentLink(database, token, new Date("2027-01-02T09:59:59Z"))).toEqual({
      type,
      subjectId,
      expiresAt,
    });
    expect(await readDocumentLink(database, token, expiresAt)).toBeNull();
  }
  expect(await readDocumentLink(database, "unknown")).toBeNull();
});
