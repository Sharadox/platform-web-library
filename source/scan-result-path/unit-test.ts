import { expect, test } from "vitest";
import { scanResultPath } from "@sharadox/platform-web-library/scan-result-path";

test("what a code opens: its own page in the scanner's area", () => {
  expect(scanResultPath("en", "7K3MQXZ9")).toBe("/en/s/7K3MQXZ9");
  expect(scanResultPath("pt", "7k3m qxz9")).toBe("/pt/s/7k3m%20qxz9");
});
