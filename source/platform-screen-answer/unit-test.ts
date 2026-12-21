import { expect, test } from "vitest";
import { isRefusal, resultOf, toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";

test("a result is done, a refusal stays a refusal", async () => {
  expect(await toScreenAnswer(Promise.resolve({ result: { jobId: "x" } }))).toBeNull();
  expect(await toScreenAnswer(Promise.resolve({ reason: "scope" }))).toEqual({ reason: "scope" });
  expect(await toScreenAnswer(Promise.resolve({ reason: "limit", retryAfterSeconds: 4 }))).toEqual({
    reason: "limit",
    retryAfterSeconds: 4,
  });
});

test("tells a refusal from a result, and reads the result", () => {
  expect(isRefusal({ reason: "scope" })).toBe(true);
  expect(isRefusal({ result: null })).toBe(false);
  expect(resultOf<{ jobId: string }>({ result: { jobId: "x" } })).toEqual({ jobId: "x" });
  expect(resultOf({ reason: "scope" })).toBeUndefined();
});
