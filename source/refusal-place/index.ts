import { explainPlatformRefusal, PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import type { PlatformLocale, PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/**
 * An editing panel's `refusalField`: the field (its `name`) a refusal's words are about, from the refusals each field
 * takes (a reason the operation answers, or words the screen says itself before asking), or null for one about no
 * field (confirm it's you, sign in again, anything else), which shows under the form. Either way a notification says
 * it too.
 *
 * @example
 * <EditablePanel refusalField={placeRefusal(locale, { percentage: ["tax-rate-invalid", "input"] })} … />
 */
export function placeRefusal(
  locale: PlatformLocale,
  fields: Readonly<Record<string, readonly (string | PlatformText)[]>>,
): (refusal: string) => string | null {
  const failed = PLATFORM_WORDS.common.failed[locale];
  const places = new Map<string, string>();
  for (const [field, refusals] of Object.entries(fields)) {
    for (const refusal of refusals) {
      const words = typeof refusal === "string" ? explainPlatformRefusal({ reason: refusal }, locale) : refusal[locale];
      // The generic words ("That didn't work") are about no field.
      if (words !== failed) places.set(words, field);
    }
  }
  return (refusal) => places.get(refusal) ?? null;
}
