import { afterAll, beforeAll, expect, test } from "vitest";
import { confirmAppointment } from "@sharadox/schedule-web-library/appointment-confirm";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { readAppointmentEmail } from "@sharadox/platform-web-library/appointment-email-read";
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

const message = (
  identifier: "appointment-offered" | "appointment-confirmed" | "appointment-reminder",
  subjectId: string,
) => ({ identifier, audience: "client" as const, subjectId, jobId: null });

test("offers the slots, confirms the visit with its calendar file, and reminds of it", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const job = await createTestAcceptedJob(platform, [{ itemType: "curtain", quantity: 1, unitAmount: 100 }]);
  const { number } = await database
    .selectFrom("job")
    .select("number")
    .where("id", "=", job.jobId)
    .executeTakeFirstOrThrow();
  const schedule = { ...flow.options.schedule, onEvent: undefined };
  const offered = await createAppointment(
    database,
    {
      addressId: await createTestAddress(platform),
      slots: [
        { startsAt: new Date("2027-01-12T10:00:00Z"), endsAt: new Date("2027-01-12T12:00:00Z") },
        { startsAt: new Date("2027-01-13T14:30:00Z"), endsAt: new Date("2027-01-13T16:30:00Z") },
      ],
    },
    schedule,
  );
  await database
    .insertInto("task_appointment")
    .values({ task_id: job.taskIds[0]!, appointment_id: offered.id })
    .execute();
  const offer = (await readAppointmentEmail(server, database, message("appointment-offered", offered.id)))!;
  expect(offer).toEqual({
    identifier: "appointment-offered",
    partyId: job.clientPartyId,
    locale: "pt",
    values: { number, date: "12/01/2027", time: "10:00" },
    rows: [
      { label: "Hora", value: ["12/01/2027 10:00", "13/01/2027 14:30"] },
      { label: "Morada", value: "Rua Nova 2, 8135-100 Almancil" },
    ],
    page: { path: `appointment/${offered.id}`, link: { type: "appointment", subjectId: offered.id } },
    attachments: [],
    optional: false,
  });

  const planned = await createAppointment(
    database,
    {
      addressId: await createTestAddress(platform),
      startsAt: new Date("2027-07-12T09:00:00Z"),
      endsAt: new Date("2027-07-12T10:00:00Z"),
    },
    schedule,
  );
  await database
    .insertInto("task_appointment")
    .values({ task_id: job.taskIds[1]!, appointment_id: planned.id })
    .execute();
  await confirmAppointment(database, planned.id, schedule);
  const confirmed = (await readAppointmentEmail(server, database, message("appointment-confirmed", planned.id)))!;
  expect(confirmed.values).toEqual({ number, date: "12/07/2027", time: "10:00" });
  expect(confirmed.rows).toEqual([
    { label: "Data", value: "12/07/2027" },
    { label: "Hora", value: "10:00" },
    { label: "Morada", value: "Rua Nova 2, 8135-100 Almancil" },
  ]);
  const [calendar] = confirmed.attachments!;
  expect(calendar).toMatchObject({ filename: "Visita.ics", contentType: "text/calendar; method=REQUEST" });
  const ics = new TextDecoder().decode(calendar!.content);
  expect(ics).toContain(`UID:${planned.id}@platform.example.com`);
  expect(ics).toContain("METHOD:REQUEST");
  expect(ics).toContain("STATUS:CONFIRMED");
  expect(ics).toContain(`SUMMARY:Example Workshop · ${number}`);
  expect(ics).toContain("LOCATION:Rua Nova 2\\, 8135-100 Almancil");
  const reminder = (await readAppointmentEmail(server, database, message("appointment-reminder", planned.id)))!;
  expect(reminder).toMatchObject({ identifier: "appointment-reminder", attachments: [], optional: true });

  // In English, at an address with a second line, by a server on the real clock.
  await database.insertInto("address_line_2").values({ address_id: planned.addressId, value: "3.º Esq." }).execute();
  await database
    .insertInto("party_language")
    .values({ party_id: job.clientPartyId, language_identifier: "en" })
    .onConflict((conflict) => conflict.column("party_id").doUpdateSet({ language_identifier: "en" }))
    .execute();
  const { now, ...clockless } = server;
  void now;
  const english = (await readAppointmentEmail(clockless, database, message("appointment-confirmed", planned.id)))!;
  expect(english.attachments![0]!.filename).toBe("Visit.ics");
  expect(english.rows!.at(-1)).toEqual({ label: "Address", value: "Rua Nova 2, 3.º Esq., 8135-100 Almancil" });
});

test("writes nothing for an appointment of no job, or an unknown one", async () => {
  const { server, flow } = platform;
  const alone = await createAppointment(
    server.database,
    {
      addressId: await createTestAddress(platform),
      startsAt: new Date("2027-01-20T10:00:00Z"),
      endsAt: new Date("2027-01-20T11:00:00Z"),
    },
    { ...flow.options.schedule, onEvent: undefined },
  );
  expect(await readAppointmentEmail(server, server.database, message("appointment-confirmed", alone.id))).toBeNull();
  expect(
    await readAppointmentEmail(
      server,
      server.database,
      message("appointment-reminder", "01900000-0000-7000-8000-000000000000"),
    ),
  ).toBeNull();
});
