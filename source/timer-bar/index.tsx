"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Suspense, use, useEffect, useMemo, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal, PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import { TIMER_EVENT } from "@sharadox/platform-web-library/timer-announce";
import styles from "./index.module.scss";
import type { RunningTimer, TimerBarProperties } from "@sharadox/platform-web-library/timer-bar/type";

/** Time so far as hours, minutes and seconds ("0:42:13"). */
function writeElapsed(milliseconds: number): string {
  const seconds = Math.max(0, Math.floor(milliseconds / 1_000));
  const two = (value: number) => String(value).padStart(2, "0");
  return `${Math.floor(seconds / 3_600)}:${two(Math.floor(seconds / 60) % 60)}:${two(seconds % 60)}`;
}

/** The bar once the timer is read: what shows follows the page's announcements, and ticks every second. */
function LoadedTimerBar({ locale, timer, perform, jobHref, now = Date.now }: TimerBarProperties) {
  const given = use(timer);
  const router = useRouter();
  const [shown, setShown] = useState<RunningTimer | null>(given);
  const [read, setRead] = useState(given);
  // A new reading (the page's data refreshed) replaces what showed.
  if (read !== given) {
    setRead(given);
    setShown(given);
  }
  // The time now, once in the browser: the server draws the bar a moment before the browser hydrates it, so a time
  // written on the server would differ by then (React's hydration error).
  const [time, setTime] = useState<number | null>(null);
  const [stopping, setStopping] = useState(false);
  const words = useMemo(
    () => ({
      done: PLATFORM_WORDS.common.done[locale],
      failed: PLATFORM_WORDS.common.failed[locale],
      explain: (refusal: { reason: string }) => explainPlatformRefusal(refusal, locale),
    }),
    [locale],
  );
  const run = useScreenAction(words);

  useEffect(() => {
    const heard = (event: Event) => setShown((event as CustomEvent<RunningTimer | null>).detail);
    window.addEventListener(TIMER_EVENT, heard);
    return () => window.removeEventListener(TIMER_EVENT, heard);
  }, []);
  useEffect(() => {
    if (!shown) return;
    const tick = () => setTime(now());
    // At once (before the browser paints), then every second.
    queueMicrotask(tick);
    const ticking = setInterval(tick, 1_000);
    return () => clearInterval(ticking);
  }, [shown, now]);

  if (!shown) return null;
  const stop = async () => {
    const before = shown;
    setStopping(true);
    setShown(null);
    const done = await run(
      () => toScreenAnswer(perform("time-entry-stop", { staffMemberId: before.staffMemberId })),
      WORK_WORDS.timer.stopped[locale],
    );
    setStopping(false);
    if (done) router.refresh();
    else setShown(before);
  };
  return (
    <section className={styles.bar} aria-label={FEED_WORDS.timer.label[locale]}>
      <div className={styles.what}>
        <StatusBadge tone="accent">{WORK_WORDS.timer.running[locale]}</StatusBadge>
        <span className={styles.task}>{shown.task ?? FEED_WORDS.timer.label[locale]}</span>
        {shown.item && <span className={styles.soft}>{shown.item}</span>}
        {shown.job &&
          (jobHref ? (
            <Link className={styles.job} href={`${jobHref}${shown.jobId}`}>
              {shown.job}
            </Link>
          ) : (
            <span className={styles.job}>{shown.job}</span>
          ))}
      </div>
      <div className={styles.end}>
        <span role="timer" aria-label={FEED_WORDS.timer.elapsed[locale]} className={styles.elapsed}>
          {time === null ? null : writeElapsed(time - new Date(shown.startedAt).getTime())}
        </span>
        <Button look="secondary" pending={stopping} pendingLabel={FEED_WORDS.timer.stopping[locale]} onClick={stop}>
          {WORK_WORDS.timer.stop[locale]}
        </Button>
      </div>
    </section>
  );
}

/**
 * The person's running timer, on top of every page (`PlatformShell`'s `top`): its task, item and job (a link with
 * `jobHref`), the time so far ticking every second (written once in the browser, so the server's draw hydrates as is), and Stop Timer (hidden at once, put back if refused, then the
 * page's data read again). Nothing while it is read or when no timer runs; a timer started elsewhere on the page
 * (`announceTimer`) shows at once.
 *
 * @example
 * <PlatformShell locale={locale} areas={areas} top={<TimerBar locale={locale} timer={readRunningTimer(screen)} perform={screen.perform} jobHref={`/${locale}/job/`} />}>
 */
export function TimerBar(properties: TimerBarProperties) {
  return (
    <Suspense fallback={null}>
      <LoadedTimerBar {...properties} />
    </Suspense>
  );
}
