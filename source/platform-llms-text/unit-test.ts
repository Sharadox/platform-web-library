import { expect, test } from "vitest";
import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformLlmsText } from "@sharadox/platform-web-library/platform-llms-text";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

const registry = createPlatformRegistry({
  database: {},
  account: {},
  configuration: EXAMPLE_PLATFORM_CONFIGURATION,
  files: { fileStorage: createMemoryFileStorage(), branch: "development" },
  invoicingProvider: createMemoryInvoicingProvider(),
  siteAddress: "https://platform.example.com",
} as unknown as PlatformServer);

test("lists every operation with its path, who may call and what it does, under its object", () => {
  const text = createPlatformLlmsText(registry, {
    title: "Example Workshop Platform",
    summary: "Jobs, tasks and stock.",
    serverAddress: "https://platform.example.com",
  });
  expect(text.startsWith("# Example Workshop Platform\n\n> Jobs, tasks and stock.\n")).toBe(true);
  expect(text).toContain("https://platform.example.com/openapi.json");
  for (const operation of registry.operations) expect(text, operation.name).toContain(`\`${operation.name}\`:`);
  expect(text).toContain("## payment-request\n");
  expect(text).toContain(
    "- `job-read`: GET/POST `/api/job/read` (job:read or own-work:read (own) or open-job:read (open-job)). Reads one job",
  );
  expect(text).toMatch(/`job-read`.*Prices are null without price:read\./);
  expect(createPlatformLlmsText(registry, { title: "Platform", summary: "Work." })).toContain(
    "- The OpenAPI document: /openapi.json",
  );
});
