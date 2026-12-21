import { afterAll, beforeAll, expect, test } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { writeWarehouses } from "@sharadox/platform-web-library/warehouse-configuration-write";
import { readLabels } from "@sharadox/platform-web-library/label-list-read";
import { createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({
    configuration: {
      ...(await import("@sharadox/platform-web-library/platform-configuration-example")).EXAMPLE_PLATFORM_CONFIGURATION,
      words: { en: { "platform.warehouse.workshop": "Workshop" } },
    },
  });
  await writeWarehouses(platform.server.database, platform.server.configuration.warehouses);
});
afterAll(() => platform.close());

test("labels items with their job's number, the client's surname or company, and their description", async () => {
  const { database } = platform.server;
  const person = await createParty(database, { name: "Ana Maria Silva", kind: "person" });
  const company = await createParty(database, { name: "Hotel Mar", kind: "company" });
  const first = await createTestQuotationJob(database, {
    clientPartyId: person,
    items: [{ description: "Sofa", quantity: 1, unitAmount: 1 }],
  });
  const second = await createTestQuotationJob(database, {
    clientPartyId: company,
    items: [{ description: "Cushion", quantity: 1, unitAmount: 1 }],
  });
  await database
    .insertInto("item_label")
    .values([
      { item_id: first.itemIds[0]!, code: "7K3QD9XA" },
      { item_id: second.itemIds[0]!, code: "7K3QD9XB" },
    ])
    .execute();
  const jobs = await database.selectFrom("job").select(["id", "number"]).execute();
  const numberOf = (id: string) => jobs.find((job) => job.id === id)!.number;
  const labels = await readLabels(platform.server, { itemIds: [second.itemIds[0]!, first.itemIds[0]!] }, "en");
  expect(labels.map(({ title, lines }) => ({ title, lines }))).toEqual([
    { title: numberOf(second.jobId), lines: ["Hotel Mar", "Cushion"] },
    { title: numberOf(first.jobId), lines: ["Silva", "Sofa"] },
  ]);
  expect(labels[0]).toMatchObject({ code: "7K3Q-D9XB", address: "https://platform.example.com/s/7K3QD9XB" });
});

test("labels storage locations with their code and their warehouse's words", async () => {
  const { database } = platform.server;
  const locations = await database.selectFrom("storage_location").select(["id", "code"]).orderBy("code").execute();
  const labels = await readLabels(platform.server, { storageLocationIds: locations.map((one) => one.id) }, "en");
  expect(labels.map(({ title, lines }) => ({ title, lines }))).toEqual([
    { title: "A-01", lines: ["Workshop"] },
    { title: "A-02", lines: ["Workshop"] },
    { title: "F-01", lines: ["Workshop"] },
  ]);
  const portuguese = await readLabels(platform.server, { storageLocationIds: [locations[0]!.id] }, "pt");
  expect(portuguese[0]!.lines).toEqual(["workshop"]);
  expect(await readLabels(platform.server, {}, "en")).toEqual([]);
});
