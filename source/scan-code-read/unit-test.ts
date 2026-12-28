import { expect, test } from "vitest";
import { readScanCode } from "@sharadox/platform-web-library/scan-code-read";

test("a label's address gives its code; a typed code is itself, trimmed", () => {
  expect(readScanCode("https://application.luispiresdecor.com/s/7K3MQXZ9")).toBe("7K3MQXZ9");
  expect(readScanCode("https://development.application.luispiresdecor.com/s/7k3m-qxz9?from=label")).toBe("7k3m-qxz9");
  expect(readScanCode("  7k3m qxz9 ")).toBe("7k3m qxz9");
});

test("nothing, an address that isn't a label's, or something far too long is no code", () => {
  expect(readScanCode("   ")).toBeNull();
  expect(readScanCode("https://example.com/about")).toBeNull();
  expect(readScanCode("https://example.com/s/")).toBeNull();
  expect(readScanCode("x".repeat(41))).toBeNull();
});
