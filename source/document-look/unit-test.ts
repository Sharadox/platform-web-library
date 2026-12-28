import { expect, test } from "vitest";
import { readDocumentLook } from "@sharadox/platform-web-library/document-look";

test("draws in Helvetica with black bars and light gray stripes unless the branding says otherwise", () => {
  expect(readDocumentLook({})).toEqual({
    fontFamily: "Helvetica",
    barColor: "#000000",
    barTextColor: "#FFFFFF",
    stripeColor: "#F2F2F2",
  });
  expect(
    readDocumentLook({
      fonts: [{ family: "Serif Test", faces: [{ source: "serif.ttf" }] }],
      fontFamily: "Serif Test",
      barColor: "#1A1A1A",
      stripeColor: "#EEEEEE",
    }),
  ).toEqual({ fontFamily: "Serif Test", barColor: "#1A1A1A", barTextColor: "#FFFFFF", stripeColor: "#EEEEEE" });
});
