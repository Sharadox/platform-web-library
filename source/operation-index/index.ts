import type { PlatformOperation, PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";

/**
 * A registry of operations, each found by its name and by its path; throws when two share a name or a path, so no
 * operation ever hides another.
 *
 * @example
 * const registry = indexPlatformOperations([...workOperations, ...stockOperations]);
 * registry.byPath.get("/api/job/read");
 */
export function indexPlatformOperations(operations: readonly PlatformOperation[]): PlatformRegistry {
  const byName = new Map<string, PlatformOperation>();
  const byPath = new Map<string, PlatformOperation>();
  for (const operation of operations) {
    if (byName.has(operation.name)) throw new Error(`Two operations are named ${operation.name}`);
    if (byPath.has(operation.path)) throw new Error(`Two operations are served at ${operation.path}`);
    byName.set(operation.name, operation);
    byPath.set(operation.path, operation);
  }
  return { operations, byName, byPath };
}
