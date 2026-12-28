import type { ScreenActionWords } from "@sharadox/interface-web-library/screen-action/type";
import { explainPlatformRefusal, PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * What the platform's screens say about an action's result (`useScreenAction`'s words): "Done.", "That didn't
 * work.", or the refusal explained by the platform or the domain library that knows it.
 *
 * @example
 * const run = useScreenAction(useMemo(() => platformActionWords(locale), [locale]));
 */
export function platformActionWords(locale: PlatformLocale): ScreenActionWords {
  return {
    done: say(PLATFORM_WORDS.common.done, locale),
    failed: say(PLATFORM_WORDS.common.failed, locale),
    explain: (refusal) => explainPlatformRefusal(refusal, locale),
  };
}
