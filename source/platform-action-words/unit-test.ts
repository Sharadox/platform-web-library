import { expect, test } from "vitest";
import { platformActionWords } from "@sharadox/platform-web-library/platform-action-words";

test("an action's notifications in the reader's language, refusals explained by the platform and its libraries", () => {
  const words = platformActionWords("pt");
  expect(words.done).toBe("Feito.");
  expect(words.failed).toBe("Não resultou. Tente novamente.");
  expect(words.explain({ reason: "action" })).toBe("A sua conta não pode fazer isto.");
  expect(platformActionWords("en").explain({ reason: "stock-short" })).not.toBe("That didn't work. Please try again.");
});
