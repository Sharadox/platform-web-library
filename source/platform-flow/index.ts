import { createFlowHooks } from "@sharadox/platform-web-library/flow-hooks";
import { createPlatformOptions } from "@sharadox/platform-web-library/platform-options";
import type { PlatformFlow, PlatformFlowInput } from "@sharadox/platform-web-library/platform-flow/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/**
 * The platform's flow on a server: its hooks (`createFlowHooks`) and every library's options with those hooks plugged
 * in (`createPlatformOptions`), so each change a step makes tells the flow in turn (a request sent by acceptance
 * plans its reminders), with where messages go and which optional tasks to make.
 *
 * @example
 * const flow = createPlatformFlow(server, { send: sendPlatformMessage, roleIds });
 * await acceptQuotation(server.database, input, flow.options.workOperations);
 */
export function createPlatformFlow(server: PlatformServer, input: PlatformFlowInput = {}): PlatformFlow {
  const flow = {
    server,
    send: input.send ?? (async () => undefined),
    readOptionalTaskKeys: input.readOptionalTaskKeys ?? (async () => []),
  } as PlatformFlow;
  flow.hooks = createFlowHooks(flow);
  flow.options = createPlatformOptions(server, {
    hooks: flow.hooks,
    ...(input.roleIds ? { roleIds: input.roleIds } : {}),
  });
  return flow;
}
