import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { isRefusal } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal } from "@sharadox/platform-web-library/platform-words";
import type { EditablePanelWords } from "@sharadox/interface-web-library/editable-field/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Saves a change of the Configuration area through its operation, as an editing panel's `onSave` answers: null once
 * done, else the refusal in words (`authentication` asks to confirm it's you: changing the configuration and the
 * staff needs a fresh Authentication).
 *
 * @example
 * onSave={async (form) => saveConfiguration(perform, locale, "configuration-update", { taxRates })}
 */
export async function saveConfiguration(
  perform: PlatformPerform,
  locale: PlatformLocale,
  name: string,
  input: unknown,
): Promise<string | null> {
  const answer = await perform(name, input);
  return isRefusal(answer) ? explainPlatformRefusal(answer, locale) : null;
}

/**
 * The Configuration area's editing panels' words (Edit, Save, Cancel, Saving…, Saved.) in the locale.
 *
 * @example
 * <EditablePanel words={panelWords(locale)} … />
 */
export function panelWords(locale: PlatformLocale): EditablePanelWords {
  const { edit, save, cancel, saving, saved } = CONFIGURATION_WORDS.action;
  return {
    edit: edit[locale],
    save: save[locale],
    cancel: cancel[locale],
    saving: saving[locale],
    saved: saved[locale],
  };
}
