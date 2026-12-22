import { expect, test } from "vitest";
import { operationMethods, operationPath, PLATFORM_OBJECTS } from "@sharadox/platform-web-library/operation-path";

test("serves an operation at /api/<object>/<verb>, the longest object first", () => {
  expect(operationPath("job-create")).toBe("/api/job/create");
  expect(operationPath("payment-request-checkout-create")).toBe("/api/payment-request/checkout-create");
  expect(operationPath("payment-list")).toBe("/api/payment/list");
  expect(operationPath("commission-payout-create")).toBe("/api/commission/payout-create");
  expect(operationPath("time-entry-running-read")).toBe("/api/time-entry/running-read");
  expect(operationPath("item-type-material-list")).toBe("/api/item-type/material-list");
  expect(operationPath("task-type-list")).toBe("/api/task-type/list");
  expect(PLATFORM_OBJECTS).toContain("storage-location");
});

test("refuses a name of no known object, or without a verb", () => {
  expect(() => operationPath("spaceship-launch")).toThrow("spaceship-launch");
  expect(() => operationPath("job")).toThrow("job");
});

test("reads and lists answer GET and POST, the others POST alone", () => {
  expect(operationMethods("job-list")).toEqual(["GET", "POST"]);
  expect(operationMethods("feed-estimate-read")).toEqual(["GET", "POST"]);
  expect(operationMethods("job-create")).toEqual(["POST"]);
});
