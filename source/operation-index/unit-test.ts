import { expect, test } from "vitest";
import { z } from "zod";
import { indexPlatformOperations } from "@sharadox/platform-web-library/operation-index";
import type { PlatformOperation } from "@sharadox/platform-web-library/platform-operation/type";

const operation = (name: string, path = `/api/job/${name}`): PlatformOperation => ({
  name,
  path,
  methods: ["POST"],
  description: name,
  input: z.object({}),
  output: z.null(),
  access: [{ action: "job", way: "read" }],
  prices: false,
  run: async () => null,
});

test("finds every operation by its name and its path, in order", () => {
  const registry = indexPlatformOperations([operation("job-read"), operation("job-list")]);
  expect(registry.operations.map(({ name }) => name)).toEqual(["job-read", "job-list"]);
  expect(registry.byName.get("job-list")?.path).toBe("/api/job/job-list");
  expect(registry.byPath.get("/api/job/job-read")?.name).toBe("job-read");
});

test("refuses two operations of one name or one path", () => {
  expect(() => indexPlatformOperations([operation("job-read"), operation("job-read", "/api/other")])).toThrow(
    "job-read",
  );
  expect(() => indexPlatformOperations([operation("job-read", "/api/x"), operation("job-list", "/api/x")])).toThrow(
    "/api/x",
  );
});
