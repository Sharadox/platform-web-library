import { expect, test } from "vitest";
import { documentFilePath } from "@sharadox/platform-web-library/document-file-path";

test("a stored document's PDF, at the site's file route", () => {
  expect(documentFilePath("0195f3c2-7d1a-7000-8000-000000000001")).toBe(
    "/file/0195f3c2-7d1a-7000-8000-000000000001.pdf",
  );
});
