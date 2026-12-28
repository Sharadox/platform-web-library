import { describeAccess } from "@sharadox/platform-web-library/access-describe";
import { jsonSchemaOf } from "@sharadox/platform-web-library/json-schema";
import type { JsonSchema } from "@sharadox/platform-web-library/json-schema/type";
import type { PlatformRegistry } from "@sharadox/platform-web-library/platform-operation/type";
import type { PlatformOpenApiOptions } from "@sharadox/platform-web-library/platform-open-api/type";

const REFUSED = { $ref: "#/components/responses/refused" };

/**
 * The platform's OpenAPI 3.1 document, generated from the registry (`/openapi.json`): every operation at its path,
 * `POST` with its JSON input and, for reads and lists, `GET` with the input's fields in the query; its answer
 * `{ result }` with the output's schema, and the refusals; the access alternatives that allow it
 * (`x-platform-access`, any one is enough) and whether prices are hidden without `price:read` (`x-platform-prices`).
 * Callers authenticate with a Bearer Access of the platform or the session cookie.
 *
 * @example
 * const document = createPlatformOpenApi(registry, { title: "Example Workshop Platform", version: "0.1.0" });
 */
export function createPlatformOpenApi(registry: PlatformRegistry, options: PlatformOpenApiOptions): JsonSchema {
  const paths: Record<string, Record<string, unknown>> = {};
  for (const operation of registry.operations) {
    const input = jsonSchemaOf(operation.input, "input");
    const object = operation.path.split("/")[2]!;
    const prices = operation.prices ? " Prices are null without `price:read` (unless the work is the caller's)." : "";
    const common = {
      tags: [object],
      summary: operation.name,
      description: `${operation.description}${prices}`,
      "x-platform-access": operation.link ? ["link"] : operation.access.map(describeAccess),
      // The link in the input is its authority: no Access.
      ...(operation.link ? { security: [] } : {}),
      "x-platform-prices": operation.prices,
      responses: {
        200: {
          description: "Done.",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { result: jsonSchemaOf(operation.output, "output") },
                required: ["result"],
              },
            },
          },
        },
        400: REFUSED,
        401: REFUSED,
        403: REFUSED,
        404: REFUSED,
        409: REFUSED,
        429: REFUSED,
      },
    };
    const item: Record<string, unknown> = {
      post: {
        ...common,
        operationId: operation.name,
        requestBody: { required: false, content: { "application/json": { schema: input } } },
      },
    };
    if (operation.methods.includes("GET")) {
      const properties = (input.properties ?? {}) as Record<string, JsonSchema>;
      const required = new Set((input.required ?? []) as string[]);
      item.get = {
        ...common,
        operationId: `${operation.name}-query`,
        parameters: Object.entries(properties).map(([name, schema]) => ({
          name,
          in: "query",
          required: required.has(name),
          schema,
        })),
      };
    }
    paths[operation.path] = item;
  }
  return {
    openapi: "3.1.0",
    info: {
      title: options.title,
      version: options.version,
      ...(options.description ? { description: options.description } : {}),
    },
    ...(options.serverAddress ? { servers: [{ url: options.serverAddress }] } : {}),
    security: [{ bearer: [] }, { session: [] }],
    paths,
    components: {
      securitySchemes: {
        bearer: {
          type: "http",
          scheme: "bearer",
          description: "An artificial-intelligence or Application Access of the platform, made in Account Settings.",
        },
        session: {
          type: "apiKey",
          in: "cookie",
          name: "access",
          description: "A browser's sign-in on the account site (changes only from the platform's own origin).",
        },
      },
      responses: {
        refused: {
          description:
            "Refused: `operation` (404), `access` (401), `input`, `limit` or `cursor` (400), `action`, " +
            "`authorization`, `prohibition`, `authentication`, `scope` or `origin` (403), the library's own reason " +
            "(409), or `limit` with `retry-after` (429).",
          content: {
            "application/json": {
              schema: {
                type: "object",
                properties: { refused: { type: "string" }, detail: {} },
                required: ["refused"],
              },
            },
          },
        },
      },
    },
  };
}
