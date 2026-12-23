"use client";
import { useCallback, useEffect, useRef, useState, useTransition } from "react";
import { useRouter } from "next/navigation";

/**
 * Reads the page's data again (`router.refresh()`, in a transition, so the page stays as it was meanwhile) and answers
 * once the new data is drawn. A change's loader and its notification wait for it: the notification never comes, and
 * goes, before what it speaks of is on the screen, however slowly the page is read again.
 *
 * @example
 * const refresh = usePageRefresh();
 * const answer = await toScreenAnswer(perform("task-update", input));
 * if (answer === null) await refresh();
 * return answer; // the screen's "Note added." shows now, with the note
 */
export function usePageRefresh(): () => Promise<void> {
  const router = useRouter();
  const [, startTransition] = useTransition();
  // Each refresh's number is drawn with the page's new data: it is set in the same transition, so it commits with it.
  const [drawn, setDrawn] = useState(0);
  const asked = useRef(0);
  const waiting = useRef<{ number: number; answer: () => void }[]>([]);
  useEffect(() => {
    const done = waiting.current.filter(({ number }) => number <= drawn);
    waiting.current = waiting.current.filter(({ number }) => number > drawn);
    for (const { answer } of done) answer();
  }, [drawn]);
  return useCallback(
    () =>
      new Promise<void>((answer) => {
        const number = ++asked.current;
        waiting.current.push({ number, answer });
        startTransition(() => {
          router.refresh();
          setDrawn(number);
        });
      }),
    [router],
  );
}
