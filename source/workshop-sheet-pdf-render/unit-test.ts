import { afterAll, beforeAll, expect, test } from "vitest";
import { readPdfText } from "@sharadox/pdf-web-library/pdf-text-read";
import { createStockItem } from "@sharadox/stock-web-library/stock-item-create";
import { createJobTasks } from "@sharadox/work-web-library/job-task-create";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createTestQuotationJob } from "@sharadox/work-web-library/test-quotation-job";
import { finishTask } from "@sharadox/work-web-library/task-finish";
import { writeWarehouses } from "@sharadox/platform-web-library/warehouse-configuration-write";
import { renderWorkshopSheetPdf } from "@sharadox/platform-web-library/workshop-sheet-pdf-render";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createTestAcceptedJob, createTestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow";
import type { TestPlatformFlow } from "@sharadox/platform-web-library/test-platform-flow/type";

let platform: TestPlatformFlow;
beforeAll(async () => {
  platform = await createTestPlatformFlow({
    configuration: {
      ...EXAMPLE_PLATFORM_CONFIGURATION,
      words: {
        ...EXAMPLE_PLATFORM_CONFIGURATION.words,
        pt: { ...EXAMPLE_PLATFORM_CONFIGURATION.words.pt, "platform.item_type.curtain": "Cortinado" },
      },
    },
    now: () => new Date("2026-12-21T10:00:00Z"),
  });
  await writeWarehouses(platform.server.database, platform.server.configuration.warehouses);
});
afterAll(() => platform.close());

test("prints each item with its place, then its tasks in order with their materials and whether they are done", async () => {
  const { server, flow } = platform;
  const { database } = server;
  const job = await createTestAcceptedJob(platform, [
    { itemType: "curtain", quantity: 2, unitAmount: 10_000 },
    { itemType: "cushion", quantity: 1, unitAmount: 5_000 },
  ]);
  const stockItem = await createStockItem(
    database,
    { name: "Linen, Natural", sku: "LIN-NAT", unit: "meter" },
    flow.options.stock,
  );
  const tasks = await database
    .selectFrom("task_item")
    .innerJoin("task", "task.id", "task_item.task_id")
    .innerJoin("task_type", "task_type.id", "task.task_type_id")
    .select(["task.id", "task_item.item_id", "task_type.identifier"])
    .execute();
  const cutting = tasks.find((task) => task.item_id === job.itemIds[0] && task.identifier === "cutting")!;
  await finishTask(database, { taskId: cutting.id }, flow.options.workOperations);
  await database
    .insertInto("task_material")
    .values({ task_id: cutting.id, stock_item_id: stockItem.id, quantity: "2.5" })
    .execute();
  const lining = await createStockItem(database, { name: "Lining", sku: "LNG", unit: "meter" }, flow.options.stock);
  await database
    .insertInto("task_material")
    .values({ task_id: cutting.id, stock_item_id: lining.id, quantity: "2" })
    .execute();
  await createJobTasks(database, job.jobId, { optionalKeys: ["installation"] });
  await database.insertInto("job_start").values({ job_id: job.jobId, starts_on: "2027-01-04" }).execute();
  await database.insertInto("job_deadline").values({ job_id: job.jobId, due_on: "2027-01-29" }).execute();
  const { id: locationId } = await database
    .selectFrom("storage_location")
    .select("id")
    .where("code", "=", "F-01")
    .executeTakeFirstOrThrow();
  await database
    .insertInto("item_location")
    .values({ item_id: job.itemIds[0]!, storage_location_id: locationId })
    .execute();
  const rendered = (await renderWorkshopSheetPdf(server, job.jobId))!;
  expect(rendered.locale).toBe("pt");
  const [page] = await readPdfText(rendered.bytes);
  expect(page).toContain("Ficha de Oficina · ");
  expect(page).toContain("Nome · Eva Costa");
  expect(page).toContain("curtain · Cortinado 2 F-01");
  expect(page).toContain("Corte Linen, Natural 2,5 Feito");
  expect(page).toContain("Lining 2");
  expect(page).toContain("Costura");
  expect(page).toContain("Início · 04/01/2027");
  expect(page).toContain("Prazo · 29/01/2027");
  expect(page).toMatch(/Trabalho\ninstallation/);
  expect(page).toContain("cushion 1");
  expect(page).not.toMatch(/100,00|200,00|50,00/);
});

test("prints a job without tasks or dates, in a language the company has no words in, dated today", async () => {
  const { server } = platform;
  const { now, ...clockless } = server;
  void now;
  const { jobId } = await createTestQuotationJob(server.database, {
    clientPartyId: await createParty(server.database, { name: "Rui Sá", kind: "person" }),
    items: [{ description: "Pouf", quantity: 1, unitAmount: 1 }],
  });
  const rendered = (await renderWorkshopSheetPdf(clockless, jobId, { locale: "de", database: server.database }))!;
  expect(rendered.locale).toBe("de");
  const [page] = await readPdfText(rendered.bytes);
  expect(page).toContain("Workshop Sheet · ");
  expect(page).toContain("Pouf 1");
  expect(page).not.toContain("Start ·");
});

test("renders nothing for a job that isn't there", async () => {
  expect(await renderWorkshopSheetPdf(platform.server, "01900000-0000-7000-8000-000000000000")).toBeNull();
});
