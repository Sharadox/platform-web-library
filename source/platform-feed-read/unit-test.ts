import { afterAll, beforeAll, expect, test } from "vitest";
import { recordPayment } from "@sharadox/payment-web-library/payment-record";
import { createOperationContext } from "@sharadox/work-web-library/operation-context";
import { listJobPaymentRequests } from "@sharadox/platform-web-library/job-payment-request-list";
import { readPlatformFeed } from "@sharadox/platform-web-library/platform-feed-read";
import { acceptTestJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({
    now: () => new Date("2027-01-04T10:00:00Z"),
    flow: { readOptionalTaskKeys: async () => ["installation"] },
  });
});
afterAll(() => test_.close());

test("reads a person's feed with the platform's blockers and names its task types and items", async () => {
  const { database } = test_.server;
  const job = await acceptTestJob(test_, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
  const context = {
    accountId: test_.ownerAccountId,
    roleIds: [test_.roleIds.workshop!],
    person: null,
    ipAddress: null,
    userAgent: null,
  };
  const before = await readPlatformFeed(test_.server, context, { locale: "en" });
  expect(before.feed.now).toEqual([]);
  expect(before.feed.next.map((entry) => entry.blockers.map((blocker) => blocker.kind))).toEqual(
    [["payment"], ["payment", "dependency"]].map((kinds) => expect.arrayContaining(kinds)),
  );
  const [deposit] = await listJobPaymentRequests(database, job.jobId, test_.flow.options.payment);
  await recordPayment(
    database,
    {
      payerPartyId: job.clientPartyId,
      amount: { amount: 5000, currency: "EUR" },
      method: "cash",
      reference: "R-1",
      paymentRequestIds: [deposit!.request.id],
    },
    test_.flow.options.payment,
  );
  const { feed, names } = await readPlatformFeed(test_.server, context, { filter: { jobIds: [job.jobId] } });
  expect(feed.now.map((entry) => names.taskTypes[entry.task.taskTypeId])).toEqual(["Corte"]);
  expect(names.items).toEqual({ [job.itemIds[0]!]: "curtain" });
  expect(Object.values(names.taskTypes)).toEqual(expect.arrayContaining(["Corte", "Costura", "installation"]));
  const installer = await readPlatformFeed(test_.server, { ...context, roleIds: [test_.roleIds.installer!] });
  expect(installer.feed.next.map((entry) => [names.taskTypes[entry.task.taskTypeId], entry.task.itemId])).toEqual([
    ["installation", null],
  ]);
  expect(installer.names.items).toEqual({});
  const nobody = await readPlatformFeed(test_.server, { ...context, roleIds: [] }, { locale: "fr" });
  expect(nobody.names.items).toEqual({});
  expect(nobody.names.taskTypes[feed.now[0]!.task.taskTypeId]).toBe("cutting");
  await expect(readPlatformFeed(test_.server, createOperationContext())).rejects.toMatchObject({
    reason: "caller-missing",
  });
});
