import { afterAll, beforeAll, expect, test } from "vitest";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { cancelAppointment } from "@sharadox/schedule-web-library/appointment-cancel";
import { readOutsideDates } from "@sharadox/platform-web-library/outside-date-read";
import {
  createTestAcceptedJob,
  createTestAddress,
  createTestPlatformFlow,
} from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let test_: TestPlatformFlow;
beforeAll(async () => {
  test_ = await createTestPlatformFlow({ now: () => new Date("2027-01-04T10:00:00Z") });
});
afterAll(() => test_.close());

test("reads each task's appointment day in the company's time zone, canceled ones left out", async () => {
  const { database } = test_.server;
  const { options } = test_.flow;
  const job = await createTestAcceptedJob(test_, [{ itemType: "curtain", quantity: 1, unitAmount: 10_000 }]);
  const addressId = await createTestAddress(test_);
  const late = await createAppointment(
    database,
    {
      addressId,
      startsAt: new Date("2027-07-12T23:30:00Z"),
      endsAt: new Date("2027-07-13T01:00:00Z"),
      outsideWorkingHours: true,
    },
    options.schedule,
  );
  const canceled = await createAppointment(
    database,
    { addressId, startsAt: new Date("2027-01-14T10:00:00Z"), endsAt: new Date("2027-01-14T12:00:00Z") },
    options.schedule,
  );
  await cancelAppointment(database, { appointmentId: canceled.id, reason: "Adiado." }, options.schedule);
  const [cutting, sewing] = job.taskIds;
  await database
    .insertInto("task_appointment")
    .values([
      { task_id: cutting!, appointment_id: late.id },
      { task_id: sewing!, appointment_id: canceled.id },
    ])
    .execute();
  expect(await readOutsideDates(database, job.taskIds, test_.server)).toEqual(new Map([[cutting, "2027-07-13"]]));
  expect(await readOutsideDates(database, [], test_.server)).toEqual(new Map());
});
