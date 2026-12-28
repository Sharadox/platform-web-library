import { expect, test } from "vitest";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";

const KNOWN = { "payment-missing": { en: "Gone.", pt: "Já não existe." } };

test("done is null, as the domain libraries' screens take it", async () => {
  expect(await explainScreenAnswer(Promise.resolve({ result: { id: "1" } }), "en", KNOWN)).toBeNull();
});

test("a reason the domain library knows stays its key, for its own words", async () => {
  expect(await explainScreenAnswer(Promise.resolve({ reason: "payment-missing" }), "en", KNOWN)).toEqual({
    reason: "payment-missing",
  });
});

test("a reason only the platform knows comes already in words (a refund's fresh Authentication)", async () => {
  expect(await explainScreenAnswer(Promise.resolve({ reason: "authentication" }), "pt", KNOWN)).toEqual({
    reason: "Confirme primeiro que é você e tente novamente.",
  });
});

test("when to try again stays", async () => {
  expect(
    await explainScreenAnswer(Promise.resolve({ reason: "rate-limit", retryAfterSeconds: 30 }), "en", KNOWN),
  ).toEqual({ reason: "Too many tries. Please wait a moment.", retryAfterSeconds: 30 });
});
