import { expect, test } from "vitest";
import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformOpenApi } from "@sharadox/platform-web-library/platform-open-api";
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

type Document = {
  openapi: string;
  info: Record<string, unknown>;
  servers?: unknown[];
  paths: Record<
    string,
    Record<string, Record<string, unknown> & { parameters?: { name: string; required: boolean }[] }>
  >;
};

test("documents every operation of the registry at its path, once", () => {
  const document = createPlatformOpenApi(registry, {
    title: "Example Workshop Platform",
    version: "0.1.0",
    description: "Jobs, tasks and stock.",
    serverAddress: "https://platform.example.com",
  }) as Document;
  expect(document.openapi).toBe("3.1.0");
  expect(document.info).toEqual({
    title: "Example Workshop Platform",
    version: "0.1.0",
    description: "Jobs, tasks and stock.",
  });
  expect(document.servers).toEqual([{ url: "https://platform.example.com" }]);
  for (const operation of registry.operations) {
    const item = document.paths[operation.path]!;
    expect(item.post!.operationId, operation.name).toBe(operation.name);
    expect(Boolean(item.get), operation.name).toBe(operation.methods.includes("GET"));
  }
  const ids = Object.values(document.paths).flatMap((item) => Object.values(item).map((entry) => entry.operationId));
  expect(new Set(ids).size).toBe(ids.length);
  expect(JSON.stringify(document)).not.toMatch(/"\$schema"/);
});

test("says who may call, where prices hide, and a GET's query fields", () => {
  const document = createPlatformOpenApi(registry, { title: "Platform", version: "0.1.0" }) as Document;
  expect(document).not.toHaveProperty("servers");
  expect(document.info).not.toHaveProperty("description");
  const read = document.paths["/api/job/read"]!;
  expect(read.post!["x-platform-access"]).toEqual(["job:read", "own-work:read (own)", "open-job:read (open-job)"]);
  expect(read.post!["x-platform-prices"]).toBe(true);
  expect(read.post!.description).toMatch(/price:read/);
  expect(read.get!.parameters).toEqual([expect.objectContaining({ name: "jobId", in: "query", required: true })]);
  expect(JSON.stringify(read.post!.responses)).toMatch(/"createdAt":\{"type":"string","format":"date-time"\}/);
  expect(document.paths["/api/job/create"]!.post!.description).not.toMatch(/price:read/);
  const union = document.paths["/api/referral-code/read"]!.get!;
  expect(union.parameters).toEqual([]);
});
