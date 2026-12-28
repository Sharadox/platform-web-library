import { expect, test, vi } from "vitest";
import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { panelWords, saveConfiguration } from "@sharadox/platform-web-library/configuration-save";

test("a change goes through its operation: null once done, else the refusal's words", async () => {
  const perform = vi.fn(async (name: string) =>
    name === "configuration-update" ? { result: { kept: [] } } : { reason: "authentication" },
  );
  expect(await saveConfiguration(perform, "en", "configuration-update", { taxRates: [] })).toBeNull();
  expect(perform).toHaveBeenCalledWith("configuration-update", { taxRates: [] });
  expect(await saveConfiguration(perform, "pt", "staff-create", { name: "Graça" })).toBe(
    "Confirme primeiro que é você e tente novamente.",
  );
});

test("the editing panels' words in the locale", () => {
  expect(panelWords("pt")).toEqual({
    edit: CONFIGURATION_WORDS.action.edit.pt,
    save: CONFIGURATION_WORDS.action.save.pt,
    cancel: CONFIGURATION_WORDS.action.cancel.pt,
    saving: CONFIGURATION_WORDS.action.saving.pt,
    saved: CONFIGURATION_WORDS.action.saved.pt,
  });
});
