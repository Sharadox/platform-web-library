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

test("narrows the feed to the person's work types by default, and by work type, assignee, priority and urgency", async () => {
  const { database } = test_.server;
  const job = await acceptTestJob(test_, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
  const context = {
    accountId: test_.ownerAccountId,
    roleIds: [test_.roleIds.workshop!, test_.roleIds.installer!],
    person: null,
    ipAddress: null,
    userAgent: null,
  };
  const workTypes = Object.fromEntries(
    (await database.selectFrom("work_type").select(["identifier", "id"]).execute()).map((row) => [
      row.identifier,
      row.id,
    ]),
  );
  const filter = { jobIds: [job.jobId] };
  const typesOf = (feed: Awaited<ReturnType<typeof readPlatformFeed>>) =>
    [...feed.feed.now, ...feed.feed.next, ...feed.feed.onHold]
      .map((entry) => feed.names.taskTypes[entry.task.taskTypeId])
      .sort();
  // No work types of their own: every task their Roles perform.
  // (A language without words: the identifiers.)
  const everything = await readPlatformFeed(test_.server, context, { filter, locale: "fr" });
  expect(everything.workTypeIds).toBeNull();
  expect(typesOf(everything)).toEqual(["cutting", "installation", "sewing"]);
  expect(everything.names.workTypes![workTypes.sewing!]).toBe("sewing");
  // A sewist: their own work types by default, every one when asked.
  const { id: staffMemberId } = await database
    .insertInto("staff_member")
    .values({ name: "Graça" })
    .returning("id")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("staff_member_account")
    .values({ staff_member_id: staffMemberId, account_id: test_.ownerAccountId })
    .execute();
  await database
    .insertInto("work_type_staff_member")
    .values({ staff_member_id: staffMemberId, work_type_id: workTypes.sewing! })
    .execute();
  const own = await readPlatformFeed(test_.server, context, { filter, locale: "fr" });
  expect(own.workTypeIds).toEqual([workTypes.sewing]);
  expect(typesOf(own)).toEqual(["cutting", "sewing"]);
  expect(typesOf(await readPlatformFeed(test_.server, context, { filter, locale: "fr", everyWorkType: true }))).toEqual(
    ["cutting", "installation", "sewing"],
  );
  const installation = await readPlatformFeed(test_.server, context, {
    filter,
    locale: "fr",
    workTypeIds: [workTypes.installation!],
  });
  expect(typesOf(installation)).toEqual(["installation"]);
  // A task assigned to them stays in their own view, whatever its work type; not when other work types are asked for.
  const installationTask = installation.feed.next[0]!.task;
  await database
    .insertInto("task_assignee")
    .values({ task_id: installationTask.id, account_id: test_.ownerAccountId })
    .execute();
  expect(typesOf(await readPlatformFeed(test_.server, context, { filter, locale: "fr" }))).toEqual([
    "cutting",
    "installation",
    "sewing",
  ]);
  expect(
    typesOf(await readPlatformFeed(test_.server, context, { filter, locale: "fr", workTypeIds: [workTypes.sewing!] })),
  ).toEqual(["cutting", "sewing"]);
  // By assignee, priority and urgency.
  const every = { filter, locale: "fr", everyWorkType: true };
  expect(
    typesOf(await readPlatformFeed(test_.server, context, { ...every, assigneeIds: [test_.ownerAccountId] })),
  ).toEqual(["installation"]);
  expect(typesOf(await readPlatformFeed(test_.server, context, { ...every, minimumPriority: 1_000_000 }))).toEqual([]);
  expect(typesOf(await readPlatformFeed(test_.server, context, { ...every, minimumPriority: 0 }))).toHaveLength(3);
  expect(typesOf(await readPlatformFeed(test_.server, context, { ...every, urgent: true }))).toEqual([]);
  expect(typesOf(await readPlatformFeed(test_.server, context, { ...every, urgent: false }))).toHaveLength(3);
});
