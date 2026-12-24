import { afterAll, beforeAll, expect, test, vi } from "vitest";
import { createParty } from "@sharadox/party-web-library/party-create";
import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformOptions, PLATFORM_FILE_AREA } from "@sharadox/platform-web-library/platform-options";
import { createTestPlatform } from "@sharadox/platform-web-library/test-platform";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";
import type { TestPlatform } from "@sharadox/platform-web-library/test-platform/type";

let platform: TestPlatform;
let server: PlatformServer;

beforeAll(async () => {
  platform = await createTestPlatform();
  server = {
    database: platform.database,
    account: platform.server,
    configuration: EXAMPLE_PLATFORM_CONFIGURATION,
    files: { fileStorage: createMemoryFileStorage(), branch: "development" },
    invoicingProvider: createMemoryInvoicingProvider(),
    siteAddress: "https://platform.example.com",
  };
});
afterAll(() => platform.close());

test("gives every library the company's money, clock, numbering and windows", () => {
  const options = createPlatformOptions(server);
  expect(options.work).toEqual({
    currency: "EUR",
    pricesIncludeTax: true,
    timeZone: "Europe/Lisbon",
    numbering: {
      job: EXAMPLE_PLATFORM_CONFIGURATION.quotation.numbering.job,
      quotation: EXAMPLE_PLATFORM_CONFIGURATION.quotation.numbering.quotation,
    },
  });
  expect(options.workOperations).toMatchObject({
    workdays: EXAMPLE_PLATFORM_CONFIGURATION.scheduling.workdays,
    hours: ["09:00", "18:00"],
    deadlineWindowDays: 7,
    showUpcomingDays: 14,
  });
  expect(options.workOperations).not.toHaveProperty("onAccepted");
  expect(options.stock.labelAddress("7K3M9QXZ")).toBe("https://platform.example.com/s/7K3M9QXZ");
  expect(options.stock).not.toHaveProperty("supplierOrderNumberPrefix");
  expect(options.payment).toMatchObject({ currency: "EUR", timeZone: "Europe/Lisbon", branch: "development" });
  expect(options.payment).not.toHaveProperty("provider");
  expect(options.invoice.files).toEqual({ ...server.files, area: PLATFORM_FILE_AREA });
  expect(options.referral).toMatchObject({
    defaults: { ways: ["link", "coupon"], discount: { basisPoints: 500 }, earning: { basisPoints: 500 } },
    payoutKinds: ["cash", "credit"],
    withholdingBasisPoints: 2300,
  });
  expect(options.schedule.configuration).toEqual({
    timeZone: "Europe/Lisbon",
    ...EXAMPLE_PLATFORM_CONFIGURATION.scheduling,
  });
  expect(options.quietTime).toEqual({
    timeZone: "Europe/Lisbon",
    quietHours: ["21:00", "09:00"],
    quietWeekdays: ["sunday"],
  });
  expect(options.file).toMatchObject({ database: platform.database, branch: "development", area: "platform" });
});

test("passes the clock, the hooks and the Roles on, and reads customers from the parties", async () => {
  const now = () => new Date("2027-01-04T10:00:00Z");
  const onPaymentEvent = vi.fn();
  const options = createPlatformOptions(
    { ...server, now, configuration: { ...EXAMPLE_PLATFORM_CONFIGURATION, supplierOrderNumberPrefix: "SO-" } },
    { hooks: { onPaymentEvent }, roleIds: { workshop: "role" } },
  );
  expect(options.work.now).toBe(now);
  expect(options.stock.supplierOrderNumberPrefix).toBe("SO-");
  expect(options.payment.onEvent).toBe(onPaymentEvent);
  expect(options.workOperations.roleIds).toEqual({ workshop: "role" });
  expect(await options.workOperations.readWorkers(platform.database)).toEqual([]);
  const partyId = await createParty(platform.database, { name: "Eva", kind: "person" });
  expect(await options.invoice.readCustomer(partyId)).toEqual({ code: partyId, name: "Eva" });
});

test("numbers payment requests with the work's counters when the configuration gives their format, yearly in the company's time zone", async () => {
  const document = { prefix: "", yearly: true, digits: 1, separator: "/" };
  const configuration = {
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    quotation: {
      ...EXAMPLE_PLATFORM_CONFIGURATION.quotation,
      numbering: {
        ...EXAMPLE_PLATFORM_CONFIGURATION.quotation.numbering,
        paymentRequest: document,
        style: "name" as const,
      },
    },
  };
  const options = createPlatformOptions({ ...server, configuration });
  expect(options.work.numbering).toEqual({ job: configuration.quotation.numbering.job, quotation: document });
  const createNumber = options.payment.createNumber!;
  // 23:30 UTC on 31 December 2040 is still 2040 in Lisbon; half an hour later, 2041 starts again at 1.
  expect(await createNumber(platform.database, new Date("2040-12-31T23:30:00Z"))).toBe("2040/1");
  expect(await createNumber(platform.database, new Date("2040-12-31T23:40:00Z"))).toBe("2040/2");
  expect(await createNumber(platform.database, new Date("2041-01-01T00:30:00Z"))).toBe("2041/1");
  const { paymentRequest, ...unnumbered } = EXAMPLE_PLATFORM_CONFIGURATION.quotation.numbering;
  void paymentRequest;
  const left = { ...configuration, quotation: { ...configuration.quotation, numbering: unnumbered } };
  expect(createPlatformOptions({ ...server, configuration: left }).payment).not.toHaveProperty("createNumber");
});
