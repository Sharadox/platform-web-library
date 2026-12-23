import type { PlatformCallMemory } from "@sharadox/platform-web-library/platform-call-memory/type";

/**
 * An empty memory for the calls of one request with one Access (`PlatformCall`'s `memory`): a screen makes one, so
 * its page asks the account system who calls, and each way, once instead of once per read. Never kept between
 * requests.
 *
 * @example
 * const memory = createPlatformCallMemory();
 * await runPlatformOperation({ server, registry, access, name: "job-read", input: { jobId }, memory });
 */
export function createPlatformCallMemory(): PlatformCallMemory {
  return { ways: new Map() };
}
