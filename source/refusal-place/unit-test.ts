import { expect, test } from "vitest";
import { placeRefusal } from "@sharadox/platform-web-library/refusal-place";
import { explainPlatformRefusal } from "@sharadox/platform-web-library/platform-words";

const WRONG = { en: "That isn't right.", pt: "Isso não está certo." };

test("a refusal's words lead to the field it is about, by its reason or by the words the screen says itself", () => {
  const place = placeRefusal("pt", { percentage: ["tax-rate-invalid", "input"], identifier: [WRONG] });
  expect(place(explainPlatformRefusal({ reason: "tax-rate-invalid" }, "pt"))).toBe("percentage");
  expect(place(explainPlatformRefusal({ reason: "input" }, "pt"))).toBe("percentage");
  expect(place("Isso não está certo.")).toBe("identifier");
});

test("a refusal about no field (confirm it's you, an unknown one) shows under the form", () => {
  const place = placeRefusal("en", { percentage: ["tax-rate-invalid", "a-reason-without-words"] });
  expect(place(explainPlatformRefusal({ reason: "authentication" }, "en"))).toBeNull();
  // A reason without words of its own says the generic words, which are about no field.
  expect(place(explainPlatformRefusal({ reason: "a-reason-without-words" }, "en"))).toBeNull();
});
