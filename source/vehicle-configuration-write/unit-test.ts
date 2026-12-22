import { afterAll, beforeAll, expect, test } from "vitest";
import { createAppointment } from "@sharadox/schedule-web-library/appointment-create";
import { listVehicles } from "@sharadox/schedule-web-library/vehicle-list";
import { writeVehicles } from "@sharadox/platform-web-library/vehicle-configuration-write";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformVehicle } from "@sharadox/platform-web-library/platform-configuration/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
const VEHICLES: PlatformVehicle[] = [
  { plate: "02-TU-81", name: "Ford Transit 340 L2 2.0 H2" },
  { plate: "24-zh-24", name: " Ford Ranger " },
];

/** The fleet, the retired vehicles included, as name, plate and whether retired. */
const read = async () =>
  (await listVehicles(platform.database, { includeRetired: true })).map(({ name, plate, retired }) => ({
    name,
    plate,
    retired,
  }));
const idOf = async (plate: string) =>
  (await platform.database.selectFrom("vehicle").select("id").where("plate", "=", plate).executeTakeFirstOrThrow()).id;
const updated = async () =>
  (await platform.database.selectFrom("vehicle").select("id").where("last_updated_at", "is not", null).execute())
    .length;

beforeAll(async () => {
  platform = await createTestPlatform();
});
afterAll(() => platform.close());

test("adds each vehicle, its name trimmed and its plate in capitals; again, it changes nothing", async () => {
  await writeVehicles(platform.database, VEHICLES);
  await writeVehicles(platform.database, VEHICLES);
  expect(await read()).toEqual([
    { name: "Ford Ranger", plate: "24-ZH-24", retired: false },
    { name: "Ford Transit 340 L2 2.0 H2", plate: "02-TU-81", retired: false },
  ]);
  expect(await updated()).toBe(0);
});

test("renames a vehicle by its plate, and deletes one left out that nothing booked", async () => {
  await writeVehicles(platform.database, [{ plate: "02-tu-81", name: "Transit" }]);
  expect(await read()).toEqual([{ name: "Transit", plate: "02-TU-81", retired: false }]);
  await writeVehicles(platform.database, VEHICLES);
});

test("retires a vehicle left out that an appointment booked, and brings it back once declared again", async () => {
  const { database } = platform;
  const { id: addressId } = await database
    .insertInto("address")
    .values({ line_1: "Rua das Flores 12", postal_code: "8135-100", locality: "Almancil", country_code: "PT" })
    .returning("id")
    .executeTakeFirstOrThrow();
  const ranger = await idOf("24-ZH-24");
  await createAppointment(
    database,
    {
      addressId,
      startsAt: new Date("2027-01-12T09:00:00Z"),
      endsAt: new Date("2027-01-12T11:00:00Z"),
      vehicleIds: [ranger],
    },
    {
      configuration: {
        timeZone: "Europe/Lisbon",
        workdays: ["tuesday"],
        hours: ["09:00", "18:00"],
        slotMinutes: 120,
        slotsOffered: 3,
      },
      now: () => new Date("2027-01-04T10:00:00Z"),
    },
  );
  await writeVehicles(database, [VEHICLES[0]!]);
  expect(await read()).toContainEqual({ name: "Ford Ranger", plate: "24-ZH-24", retired: true });
  await writeVehicles(database, VEHICLES);
  expect(await read()).toContainEqual({ name: "Ford Ranger", plate: "24-ZH-24", retired: false });
});

test("never changes, retires or deletes a vehicle staff edited", async () => {
  const { database } = platform;
  const transit = await idOf("02-TU-81");
  await database.insertInto("configuration_edited").values({ table_name: "vehicle", row_id: transit }).execute();
  await writeVehicles(database, [{ plate: "02-TU-81", name: "Van" }]);
  await writeVehicles(database, []);
  expect(await read()).toContainEqual({ name: "Ford Transit 340 L2 2.0 H2", plate: "02-TU-81", retired: false });
});
