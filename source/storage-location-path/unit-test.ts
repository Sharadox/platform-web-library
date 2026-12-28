import { expect, test } from "vitest";
import { storageLocationPath } from "@sharadox/platform-web-library/storage-location-path";

test("a storage location's page, by the code on its label", () => {
  expect(storageLocationPath("en", "7K3MQXZ9")).toBe("/en/stock/location/7K3MQXZ9");
  expect(storageLocationPath("pt", "a b")).toBe("/pt/stock/location/a%20b");
});
