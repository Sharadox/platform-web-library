import { afterAll, beforeAll, expect, test } from "vitest";
import { writePlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration-write";
import { createTestPlatformServer } from "@sharadox/platform-web-library/test-platform-server";
import type { TestPlatformServer } from "@sharadox/platform-web-library/test-platform-server/type";

let subject: TestPlatformServer;
beforeAll(async () => {
  subject = await createTestPlatformServer();
});
afterAll(() => subject.close());

test("writes back what the configuration declares, a row it doesn't declare gone; again, it changes nothing", async () => {
  const { database } = subject.platform;
  const links = await database.selectFrom("role_link").select(["identifier", "role_id"]).execute();
  const roleIds = Object.fromEntries(links.map((link) => [link.identifier, link.role_id]));
  await database.insertInto("vehicle").values({ plate: "ZZ-99-ZZ", name: "Spare" }).execute();
  await database.updateTable("tax_rate").set({ basis_points: 1 }).where("identifier", "=", "reduced-6").execute();
  await writePlatformConfiguration(database, subject.server.configuration, roleIds);
  const read = async () => ({
    rates: await database.selectFrom("tax_rate").select(["id", "identifier", "basis_points"]).orderBy("id").execute(),
    vehicles: await database.selectFrom("vehicle").select(["id", "plate"]).orderBy("id").execute(),
    steps: await database.selectFrom("payment_schedule_step").select(["id", "key"]).orderBy("id").execute(),
  });
  const first = await read();
  expect(first.rates.find((rate) => rate.identifier === "reduced-6")!.basis_points).toBe(600);
  expect(first.vehicles.map((vehicle) => vehicle.plate)).toEqual(["AA-00-BB"]);
  await writePlatformConfiguration(database, subject.server.configuration, roleIds);
  expect(await read()).toEqual(first);
});
