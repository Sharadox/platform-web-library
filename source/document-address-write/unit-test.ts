import { expect, test } from "vitest";
import { writeDocumentAddress } from "@sharadox/platform-web-library/document-address-write";

test("writes an address on one line, its country only when it is abroad", () => {
  const address = { line1: "Rua Nova 2", postalCode: "8135-100", locality: "Almancil", countryCode: "PT" };
  expect(writeDocumentAddress(address, "PT")).toBe("Rua Nova 2, 8135-100 Almancil");
  expect(writeDocumentAddress({ ...address, line2: "1.º Esq." }, "ES")).toBe(
    "Rua Nova 2, 1.º Esq., 8135-100 Almancil, PT",
  );
});
