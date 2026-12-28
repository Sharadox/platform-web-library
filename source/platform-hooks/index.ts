import { createPlatformFlow } from "@sharadox/platform-web-library/platform-flow";
import type { PlatformFlowInput } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformHooks } from "@sharadox/platform-web-library/platform-options/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The platform's state machine, as the hooks `createPlatformOptions` plugs into the libraries: what accepting a
 * quotation and applying a change order also do, what payments, invoices, referrals, the stock and the schedule
 * cause, what blocks tasks and when they can start, who works, and the platform's own `onWorkChanged` and
 * `onJobCanceled`. Each runs in the change's own transaction, so a throw undoes the change.
 *
 * @example
 * const options = createPlatformOptions(server, { hooks: createPlatformHooks(server, { send }), roleIds });
 */
export function createPlatformHooks(server: PlatformServer, input: PlatformFlowInput = {}): PlatformHooks {
  return createPlatformFlow(server, input).hooks;
}
