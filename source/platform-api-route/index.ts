import { answerPlatformApi } from "@sharadox/platform-web-library/platform-api-answer";
import { createPlatformRegistry } from "@sharadox/platform-web-library/platform-registry";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformServer } from "@sharadox/platform-web-library/platform-server/type";

/** What `createPlatformApiRoute` is given besides the server: the API's options, and a registry if not the default. */
export type PlatformApiRouteOptions = Omit<PlatformApiOptions, "server" | "registry"> & { registry?: PlatformRegistry };

/**
 * The site's `src/app/api/[...path]/route.ts` handlers for every operation (`answerPlatformApi`), with the registry
 * made once (`createPlatformRegistry(server)` unless given).
 *
 * @example
 * export const { GET, POST } = createPlatformApiRoute(server, { cookieNames: accessCookieNames(), limit });
 */
export function createPlatformApiRoute(
  server: PlatformServer,
  { registry = createPlatformRegistry(server), ...options }: PlatformApiRouteOptions = {},
): { GET: (request: Request) => Promise<Response>; POST: (request: Request) => Promise<Response> } {
  const handle = (request: Request) => answerPlatformApi(request, { ...options, server, registry });
  return { GET: handle, POST: handle };
}
