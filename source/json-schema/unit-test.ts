import { expect, test } from "vitest";
import { z } from "zod";
import { jsonSchemaOf } from "@sharadox/platform-web-library/json-schema";

test("writes a date as ISO 8601 text, and what is sent apart from what is answered", () => {
  const schema = z.object({ at: z.date(), limit: z.number().default(20) });
  expect(jsonSchemaOf(schema, "output")).toEqual({
    type: "object",
    properties: { at: { type: "string", format: "date-time" }, limit: { type: "number", default: 20 } },
    required: ["at", "limit"],
    additionalProperties: false,
  });
  expect(jsonSchemaOf(schema, "input")).toMatchObject({ required: ["at"] });
  expect(jsonSchemaOf(schema, "input")).not.toHaveProperty("$schema");
});
