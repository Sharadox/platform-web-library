import { readAccess } from "@sharadox/account-web-library/access-read";
import type { Access } from "@sharadox/account-web-library/access-read/type";
import { clientAddress } from "@sharadox/web-library/request/client-address";
import { onAccountPath } from "@sharadox/platform-web-library/account-path";
import { runPlatformOperation } from "@sharadox/platform-web-library/platform-operation-run";
import type { PlatformApiOptions } from "@sharadox/platform-web-library/platform-api-answer/type";
import type { PlatformOperation } from "@sharadox/platform-web-library/platform-operation/type";

/** The largest request body read unless told: 1 MiB. */
export const MAXIMUM_REQUEST_BYTES = 1024 * 1024;

/** An answer as JSON, never cached. */
const answer = (status: number, body: unknown, headers: Record<string, string> = {}) =>
  Response.json(body, { status, headers: { "cache-control": "no-store", ...headers } });

/** A cookie's value from the request's `Cookie` header. */
function cookie(request: Request, name: string): string | undefined {
  for (const part of (request.headers.get("cookie") ?? "").split(";")) {
    const [key, ...value] = part.trim().split("=");
    if (key === name) return decodeURIComponent(value.join("="));
  }
  return undefined;
}

/**
 * The caller's Access: a Bearer token of the platform's own Application (an agent's or a program's), else the
 * session cookie's sign-in of the parent Application (the account chosen in `current`, else the newest signed in).
 */
async function readCallerAccess(request: Request, options: PlatformApiOptions) {
  const { server } = options;
  const read = (token: string, applicationIdentifier: string) =>
    onAccountPath(server.database, (database) => readAccess(database, { token, applicationIdentifier }));
  const bearer = /^Bearer (\S+)$/.exec(request.headers.get("authorization") ?? "")?.[1];
  if (bearer)
    return { access: (await read(bearer, server.configuration.application.identifier)) ?? null, cookie: false };
  if (!options.cookieNames) return { access: null, cookie: false };
  const tokens = (cookie(request, options.cookieNames.access) ?? "").split(".").filter(Boolean).reverse();
  const current = cookie(request, options.cookieNames.current);
  let chosen: Access | null = null;
  for (const token of tokens) {
    const access = await read(token, server.account.application.identifier);
    if (!access) continue;
    if (access.id === current) return { access, cookie: true };
    chosen ??= access;
  }
  return { access: chosen, cookie: tokens.length > 0 };
}

/** The input of a GET: its query, each name once (or repeated, as a list), as text, else as JSON where it parses. */
function queryInput(operation: PlatformOperation, query: URLSearchParams): unknown {
  const asText: Record<string, string | string[]> = {};
  for (const name of new Set(query.keys())) {
    const values = query.getAll(name);
    asText[name] = values.length === 1 ? values[0]! : values;
  }
  if (operation.input.safeParse(asText).success) return asText;
  const parse = (value: string) => {
    try {
      return JSON.parse(value) as unknown;
    } catch {
      return value;
    }
  };
  return Object.fromEntries(
    Object.entries(asText).map(([name, value]) => [name, Array.isArray(value) ? value.map(parse) : parse(value)]),
  );
}

/** The input of a POST: its JSON body (nothing: `{}`), or undefined when it is too big or isn't JSON. */
async function bodyInput(request: Request, maximumBytes: number): Promise<unknown> {
  const body = await request.arrayBuffer();
  if (body.byteLength > maximumBytes) return undefined;
  if (body.byteLength === 0) return {};
  try {
    return JSON.parse(new TextDecoder().decode(body)) as unknown;
  } catch {
    return undefined;
  }
}

/**
 * Answers a request to the platform's API, `/api/<object>/<verb>` (every operation of the registry; `GET` with the
 * input in the query for reads and lists, `POST` with JSON for all): the caller's Access from
 * `Authorization: Bearer <token>` (an artificial-intelligence or Application Access of the platform) or the session
 * cookie (a browser's sign-in on the account site, whose changes must come from the platform's own origin or one of
 * `origins`), the rate limit, then `runPlatformOperation`. It answers `{ "result": … }` (200) or
 * `{ "refused": "<identifier>", "detail"?: … }` with 400, 401, 403, 404, 405 (`method`, with `allow`), 409 or 429
 * (`limit`, with `retry-after`); never cached.
 *
 * @example
 * export const POST = (request: Request) => answerPlatformApi(request, { server, registry, cookieNames });
 */
export async function answerPlatformApi(request: Request, options: PlatformApiOptions): Promise<Response> {
  const { server, registry } = options;
  const address = new URL(request.url);
  const operation = registry.byPath.get(address.pathname.replace(/\/$/, ""));
  if (!operation) return answer(404, { refused: "operation" });
  const method = request.method as "GET" | "POST";
  if (!operation.methods.includes(method))
    return answer(405, { refused: "method" }, { allow: operation.methods.join(", ") });
  const { access, cookie: fromCookie } = await readCallerAccess(request, options);
  if (!access && !operation.link) return answer(401, { refused: "access" });
  if (fromCookie && method !== "GET") {
    const origin = request.headers.get("origin");
    if (origin !== address.origin && !(origin !== null && options.origins?.includes(origin)))
      return answer(403, { refused: "origin" });
  }
  const ipAddress = clientAddress(request.headers);
  const wait = await options.limit?.({
    operation: operation.name,
    accountId: access?.accountId ?? null,
    accessId: access?.id ?? null,
    clientAddress: ipAddress,
  });
  if (typeof wait === "number") return answer(429, { refused: "limit" }, { "retry-after": String(Math.ceil(wait)) });
  const input =
    method === "GET"
      ? queryInput(operation, address.searchParams)
      : await bodyInput(request, options.maximumBytes ?? MAXIMUM_REQUEST_BYTES);
  if (input === undefined) return answer(400, { refused: "input" });
  const result = await runPlatformOperation({
    server,
    registry,
    access,
    name: operation.name,
    input,
    ipAddress,
    userAgent: request.headers.get("user-agent"),
  });
  const { status, ...body } = result;
  return answer(status, body);
}
