import { afterAll, beforeAll, expect, test } from "vitest";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { readJobEmail } from "@sharadox/platform-web-library/job-email-read";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow();
});
afterAll(() => platform.close());

const message = (identifier: "job-ready" | "job-delivered" | "review-request", subjectId: string) => ({
  identifier,
  audience: "client" as const,
  subjectId,
  jobId: subjectId,
});

test("tells the client their work is ready and delivered, leading to it, then asks for a review", async () => {
  const { server } = platform;
  const { database } = server;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const { number, title } = await database
    .selectFrom("job")
    .select(["number", "title"])
    .where("id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  expect(await readJobEmail(server, database, message("job-ready", job.jobId))).toEqual({
    identifier: "job-ready",
    partyId: job.clientPartyId,
    locale: "pt",
    values: { number, title },
    page: { path: `work/${number}` },
    optional: false,
  });
  expect(await readJobEmail(server, database, message("job-delivered", job.jobId))).toMatchObject({
    identifier: "job-delivered",
  });
  const reviewAddress = "https://g.page/r/example/review";
  const reviewing = {
    ...server,
    configuration: {
      ...EXAMPLE_PLATFORM_CONFIGURATION,
      reminders: { ...EXAMPLE_PLATFORM_CONFIGURATION.reminders, reviewAddress },
    },
  };
  expect(await readJobEmail(reviewing, database, message("review-request", job.jobId))).toMatchObject({
    page: { address: reviewAddress },
    optional: true,
  });
});

test("asks for no review without a review address, and writes nothing for an unknown job", async () => {
  const { server } = platform;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const { reviewAddress, ...reminders } = EXAMPLE_PLATFORM_CONFIGURATION.reminders;
  void reviewAddress;
  const quiet = { ...server, configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, reminders } };
  expect(await readJobEmail(quiet, server.database, message("review-request", job.jobId))).toBeNull();
  expect(
    await readJobEmail(server, server.database, message("job-ready", "01900000-0000-7000-8000-000000000000")),
  ).toBeNull();
});
