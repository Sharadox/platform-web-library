import { expect, test } from "vitest";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";

test("makes the configuration's Roles and work, keeps the flow's messages and passes them on", async () => {
  const passed: string[] = [];
  const test_ = await createTestPlatformFlow({
    flow: {
      send: async (message) => {
        passed.push(message.identifier);
      },
    },
  });
  expect(Object.keys(test_.roleIds).sort()).toEqual(["administration", "installer", "workshop"]);
  expect(test_.server.now).toBeUndefined();
  const job = await createTestAcceptedJob(test_, [{ itemType: "curtain", quantity: 2, unitAmount: 10_000 }]);
  expect(job.taskIds).toHaveLength(2);
  await test_.flow.send(
    { identifier: "job-ready", audience: "client", subjectId: job.jobId, jobId: job.jobId },
    test_.server.database,
  );
  expect(test_.messages.map((message) => message.identifier)).toEqual(["job-ready"]);
  expect(passed).toEqual(["job-ready"]);
  await test_.close();
  // A configuration without work types has none.
  const quiet = await createTestPlatformFlow({
    configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, workTypes: undefined, previewStaff: undefined },
  });
  expect(await quiet.server.database.selectFrom("work_type").select("id").execute()).toEqual([]);
  await quiet.flow.send(
    { identifier: "job-ready", audience: "client", subjectId: job.jobId, jobId: null },
    quiet.server.database,
  );
  expect(quiet.messages).toHaveLength(1);
  await quiet.close();
});
