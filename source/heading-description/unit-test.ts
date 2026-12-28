import { expect, test } from "vitest";
import { checkHeadingDescriptions } from "@sharadox/interface-web-library/heading-description-check";

test("every titled section and card of the platform says what it is (the owner's rule for applications)", () => {
  expect(checkHeadingDescriptions("source", { components: ["Card", "PlatformSection"] })).toEqual([]);
});
