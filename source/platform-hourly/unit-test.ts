import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { planReminder } from "@sharadox/reminder-web-library/reminder-plan";
import { createJob } from "@sharadox/work-web-library/job-create";
import { createTestQuotation } from "@sharadox/work-web-library/test-quotation";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import { runPlatformHourly } from "@sharadox/platform-web-library/platform-hourly";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
/** A Wednesday at 11:00 in Lisbon: outside the example's quiet time. */
const NOON = new Date("2027-03-10T11:00:00Z");
/** A Sunday, a quiet day. */
const SUNDAY = new Date("2027-03-14T11:00:00Z");
let clock = NOON;

beforeAll(async () => {
  subject = await createTestPlatformServer();
  subject.server = { ...subject.server, now: () => clock };
});
afterAll(() => subject.close());

test("expires quotations past their last day, retries draft invoices and sends the due reminders", async () => {
  const { database } = subject.platform;
  const platformServer = subject.server;
  const options = createPlatformOptions(platformServer);
  const clientPartyId = await createParty(database, { name: "Ana Silva", kind: "person" });
  const { jobId: quotedJobId } = await createTestQuotationJob(database, {
    clientPartyId,
    items: [{ description: "Sofa", quantity: 1, unitAmount: 85_000 }],
  });
  const { quotationId } = await createTestQuotation(
    database,
    { ...options.work, now: () => new Date("2027-01-04T10:00:00Z") },
    { jobId: quotedJobId, terms: false, file: false, sent: true, validityDays: 30 },
  );
  const { jobId } = await createJob(database, { clientPartyId, title: "Curtains" }, options.work);
  await database.insertInto("job_delivered").values({ job_id: jobId }).execute();
  const due = await planReminder(database, {
    identifier: "review-request",
    subjectId: jobId,
    dueAt: new Date("2027-03-09T10:00:00Z"),
  });
  const stale = await planReminder(database, {
    identifier: "quotation-follow-up",
    subjectId: quotationId,
    dueAt: new Date("2027-03-09T10:00:00Z"),
  });
  const send = vi.fn(async () => undefined);

  clock = SUNDAY;
  const quiet = await runPlatformHourly(platformServer, { send });
  expect(quiet.reminders.quiet).toBe(true);
  expect(quiet.expiredQuotations).toEqual([quotationId]);

  clock = NOON;
  const run = await runPlatformHourly(platformServer, { send });
  expect(run.expiredQuotations).toEqual([]);
  expect(run.invoices).toEqual({ issued: 0, failed: 0 });
  expect(run.reminders).toMatchObject({ quiet: false, sent: [due.id], canceled: [stale.id] });
  expect(send).toHaveBeenCalledTimes(1);
});

test("uses the real clock unless told", async () => {
  const fresh = await createTestPlatformServer();
  const run = await runPlatformHourly(fresh.server, { send: async () => undefined });
  expect(run.expiredQuotations).toEqual([]);
  await fresh.close();
});
