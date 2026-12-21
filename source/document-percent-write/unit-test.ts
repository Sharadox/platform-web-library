import { expect, test } from "vitest";
import { writeDocumentPercent } from "@sharadox/platform-web-library/document-percent-write";

test("writes basis points as a percentage in each language", () => {
  expect(writeDocumentPercent(2300, "pt-PT")).toBe("23%");
  expect(writeDocumentPercent(5000, "en-GB")).toBe("50%");
  expect(writeDocumentPercent(1250, "pt-PT")).toBe("12,5%");
  expect(writeDocumentPercent(1250, "en-GB")).toBe("12.5%");
});
