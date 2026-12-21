import { z } from "zod";

import type { JsonSchema } from "@sharadox/platform-web-library/json-schema/type";

/**
 * A zod schema as JSON Schema (draft 2020-12, which OpenAPI 3.1 uses), for what is sent (`input`) or answered
 * (`output`): a date is an ISO 8601 text, as JSON carries it.
 *
 * @example
 * jsonSchemaOf(z.object({ at: z.date() }), "output"); // { type: "object", properties: { at: { type: "string", format: "date-time" } }, … }
 */
export function jsonSchemaOf(schema: z.ZodType, io: "input" | "output"): JsonSchema {
  const json: JsonSchema = z.toJSONSchema(schema, {
    io,
    unrepresentable: "any",
    override: ({ zodSchema, jsonSchema }) => {
      if ((zodSchema._zod.def as { type: string }).type === "date") {
        jsonSchema.type = "string";
        jsonSchema.format = "date-time";
      }
    },
  });
  delete json.$schema;
  return json;
}
