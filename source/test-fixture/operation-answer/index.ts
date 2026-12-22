import { createMemoryFileStorage } from "@sharadox/file-web-library/memory-file-storage";
import { createMemoryInvoicingProvider } from "@sharadox/invoice-web-library/memory-provider";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** The platform's registry, for its operations' schemas only (nothing runs, so no database). */
const REGISTRY = createPlatformRegistry({
  database: {},
  account: {},
  configuration: EXAMPLE_PLATFORM_CONFIGURATION,
  files: { fileStorage: createMemoryFileStorage(), branch: "development" },
  invoicingProvider: createMemoryInvoicingProvider(),
  siteAddress: "https://platform.example.com",
} as unknown as PlatformServer);

/**
 * A fixture's answer for an operation, checked against what the registry really answers (the operation's `output`
 * schema, lists paged as `{ items, nextCursor }`): a fixture of another shape throws, so a screen is never tested
 * on data the server never sends. Answers the value as given.
 *
 * @example
 * const results = { "job-invoice-list": answerOf("job-invoice-list", { items: INVOICES, nextCursor: null }) };
 */
export function answerOf<Value>(name: string, value: Value): Value {
  const operation = REGISTRY.byName.get(name);
  if (!operation) throw new Error(`${name}: no such operation`);
  const checked = operation.output.safeParse(value);
  if (!checked.success)
    throw new Error(`${name}: the fixture isn't what the operation answers: ${checked.error.message.slice(0, 600)}`);
  return value;
}

/**
 * A list's page as the registry answers it (`{ items, nextCursor: null }`), for fixtures whose items aren't complete
 * records: throws unless the operation really answers a page, so a screen reading a bare array fails its test.
 *
 * @example
 * const results = { "task-material-list": pageOf("task-material-list", [material]) };
 */
export function pageOf<Item>(name: string, items: readonly Item[]) {
  const operation = REGISTRY.byName.get(name);
  if (!operation) throw new Error(`${name}: no such operation`);
  const shape = (operation.output as { shape?: Record<string, unknown> }).shape;
  if (!shape?.items || !shape.nextCursor) throw new Error(`${name}: the operation doesn't answer a page`);
  return { items, nextCursor: null };
}
