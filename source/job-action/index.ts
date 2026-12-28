"use client";
import { useCallback, useMemo } from "react";
import { useRouter } from "next/navigation";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { isRefusal, toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal, PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { explainScreenAnswer } from "@sharadox/platform-web-library/screen-answer-explain";
import type { ScreenAnswer } from "@sharadox/interface-web-library/screen-action/type";
import type { PlatformPerform, PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Runs one of the Jobs area's changes through the site's action: a notification with its words (or Done) once done,
 * the refusal explained (`explainPlatformRefusal`) otherwise, then the page's data read again in place
 * (`router.refresh()`, no full reload). True when done, so a screen keeps its instant change, or takes it back.
 *
 * @example
 * const run = useJobAction("en");
 * await run(() => perform("job-priority-set", { jobId, priority: 2 }), "Saved.");
 */
export function useJobAction(locale: PlatformLocale) {
  const router = useRouter();
  const run = useScreenAction(
    useMemo(
      () => ({
        done: say(PLATFORM_WORDS.common.done, locale),
        failed: say(PLATFORM_WORDS.common.failed, locale),
        explain: (refusal: { reason: string }) => explainPlatformRefusal(refusal, locale),
      }),
      [locale],
    ),
  );
  return useCallback(
    async (change: () => Promise<PlatformScreenAnswer>, done?: string) => {
      const ok = await run(() => toScreenAnswer(change()), done);
      if (ok) router.refresh();
      return ok;
    },
    [run, router],
  );
}

/**
 * Saves an edit panel's changes one after the other through the site's action (`EditablePanel`'s `onSave`, which
 * says Saved itself): null once all are done (the page's data then read again in place), or the first refusal in
 * words, the rest left unsent.
 *
 * @example
 * const save = useJobSave("en");
 * onSave={() => save([() => perform("job-priority-set", { jobId, priority: 2 })])}
 */
export function useJobSave(locale: PlatformLocale) {
  const router = useRouter();
  return useCallback(
    async (changes: readonly (() => Promise<PlatformScreenAnswer>)[]): Promise<string | null> => {
      for (const change of changes) {
        const answer = await change().catch(() => ({ reason: "" }));
        if (isRefusal(answer)) return explainPlatformRefusal(answer, locale);
      }
      router.refresh();
      return null;
    },
    [locale, router],
  );
}

/**
 * An operation through the site's action as the domain libraries' screens take it (`ScreenAnswer`; they say what
 * happened themselves), the page's data read again in place once done. A refusal the screen's words (`known`, its
 * library's refusal table) don't know comes already in words in `locale` (`explainScreenAnswer`), so it never shows
 * as the generic "That didn't work".
 *
 * @example
 * const call = useJobCall(perform, "en", WORK_WORDS.refusal);
 * <QuotationEditor onItemRemove={(itemId) => call("item-cancel", { itemId })} … />
 */
export function useJobCall(perform: PlatformPerform, locale: PlatformLocale, known: Readonly<Record<string, unknown>>) {
  const router = useRouter();
  return useCallback(
    async (name: string, input?: unknown): Promise<ScreenAnswer> => {
      const answer = await explainScreenAnswer(perform(name, input), locale, known);
      if (answer === null) router.refresh();
      return answer;
    },
    [perform, router, locale, known],
  );
}
