"use client";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { use, useEffect, useMemo, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { formatQuantity } from "@sharadox/stock-web-library/stock-words";
import { WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { explainPlatformRefusal, PLATFORM_WORDS } from "@sharadox/platform-web-library/platform-words";
import { storageLocationPath } from "@sharadox/platform-web-library/storage-location-path";
import { TaskCard } from "@sharadox/platform-web-library/task-card";
import { TaskStrip } from "@sharadox/platform-web-library/task-strip";
import styles from "./index.module.scss";
import type { ReactNode } from "react";
import type { IdentifierWords } from "@sharadox/interface-web-library/identifier-words/type";
import type { StorageLocationStock } from "@sharadox/stock-web-library/stock/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { OpenTaskState } from "@sharadox/work-web-library/task-state/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { ScanResultProperties } from "@sharadox/platform-web-library/scan-result/type";

/** A configuration identifier's words, else the identifier. */
const wordOf = (words: IdentifierWords, kind: string, identifier: string) =>
  words[`platform.${kind}.${identifier}`] ?? identifier;

/** One detail of a card: its label, then its value. */
function Detail({ label, children }: { label: string; children: ReactNode }) {
  return (
    <div className={styles.detail}>
      <dt>{label}</dt>
      <dd>{children}</dd>
    </div>
  );
}

/** A scanned item: its card, the person's open tasks of it (Start, Finish), and every task of it in order. */
function ScannedItem({
  item,
  locale,
  perform,
  words,
  feed,
  tasks,
  mayWork,
}: Omit<ScanResultProperties, "target"> & { item: Item }) {
  const answer = use(feed);
  const all = use(tasks);
  const working = use(mayWork);
  const router = useRouter();
  const run = useScreenAction(
    useMemo(
      () => ({
        done: PLATFORM_WORDS.common.done[locale],
        failed: PLATFORM_WORDS.common.failed[locale],
        explain: (refusal: { reason: string }) => explainPlatformRefusal(refusal, locale),
      }),
      [locale],
    ),
  );
  const [states, setStates] = useState<Readonly<Record<string, OpenTaskState | "finished">>>({});
  const [pending, setPending] = useState<string | null>(null);
  const names = answer?.names.taskTypes ?? {};
  const own = answer
    ? [...answer.feed.now, ...answer.feed.next, ...answer.feed.onHold].filter(({ task }) => task.itemId === item.id)
    : [];
  const jobNumber =
    answer &&
    Object.values(answer.feed)
      .flat()
      .find(({ task }) => task.jobId === item.jobId)?.task.jobNumber;
  const nameOfTask = (taskId: string | null) => {
    const task = all.find(({ id }) => id === taskId);
    return task ? (names[task.taskTypeId] ?? null) : null;
  };
  const strip = all.flatMap((task) =>
    names[task.taskTypeId] ? [{ ...task, name: names[task.taskTypeId]!, state: states[task.id] ?? task.state }] : [],
  );

  const change = async (taskId: string, state: "started" | "finished", name: string, done: string) => {
    const before = states;
    setStates({ ...states, [taskId]: state });
    setPending(`${taskId}:${state}`);
    const kept = await run(async () => {
      const answered = await toScreenAnswer(perform(name, { taskId }));
      if (answered === null) router.refresh();
      return answered;
    }, done);
    setPending(null);
    if (!kept) setStates(before);
  };

  return (
    <>
      <section aria-label={item.description} className={styles.part}>
        <Card>
          <div className={styles.split}>
            <div className={styles.content}>
              <h2 className={styles.heading}>{item.description}</h2>
              <dl className={styles.details}>
                <Detail label={FEED_WORDS.scan.item[locale]}>{wordOf(words, "item_type", item.itemType)}</Detail>
                {jobNumber && (
                  <Detail label={WORK_WORDS.job.job[locale]}>
                    <Link className={styles.link} href={`/${locale}/job/${item.jobId}`}>
                      {jobNumber}
                    </Link>
                  </Detail>
                )}
                {item.labelCode && <Detail label={FEED_WORDS.scan.labelCode[locale]}>{item.labelCode}</Detail>}
              </dl>
            </div>
            <Button className={styles.end} look="secondary" href={`/${locale}/job/${item.jobId}/item/${item.id}`}>
              {FEED_WORDS.scan.openItem[locale]}
            </Button>
          </div>
        </Card>
      </section>
      <section aria-labelledby="scan-task-title" className={styles.part}>
        <h2 id="scan-task-title" className={styles.title}>
          {FEED_WORDS.section.task[locale]}
        </h2>
        {own.every(({ task }) => states[task.id] === "finished") ? (
          <EmptyState
            compact
            title={FEED_WORDS.scan.noTasks[locale]}
            description={FEED_WORDS.scan.noTasksText[locale]}
            headingLevel={3}
          />
        ) : (
          <div className={styles.list}>
            {own.flatMap(({ task, deadline, urgent, priority, blockers }) => {
              const state = states[task.id] ?? task.state;
              if (state === "finished") return [];
              const buttons = [];
              if (working && state === "ready")
                buttons.push(
                  <Button
                    key="start"
                    pending={pending === `${task.id}:started`}
                    pendingLabel={WORK_WORDS.common.saving[locale]}
                    onClick={() => change(task.id, "started", "task-start", WORK_WORDS.feed.started[locale])}
                  >
                    {WORK_WORDS.feed.start[locale]}
                  </Button>,
                );
              if (working && (state === "ready" || state === "started"))
                buttons.push(
                  <Button
                    key="finish"
                    look={state === "started" ? "primary" : "secondary"}
                    pending={pending === `${task.id}:finished`}
                    pendingLabel={WORK_WORDS.common.saving[locale]}
                    onClick={() => change(task.id, "finished", "task-finish", WORK_WORDS.feed.finished[locale])}
                  >
                    {WORK_WORDS.feed.finish[locale]}
                  </Button>,
                );
              return [
                <TaskCard
                  key={task.id}
                  locale={locale}
                  id={task.id}
                  name={names[task.taskTypeId] ?? task.taskTypeId}
                  state={state}
                  deadline={deadline}
                  urgent={urgent}
                  priority={priority}
                  blockers={blockers.map((blocker) => ({
                    kind: blocker.kind,
                    subject: blocker.kind === "dependency" ? nameOfTask(blocker.subjectId) : null,
                    expectedOn: blocker.expectedOn,
                  }))}
                  actions={buttons.length > 0 ? buttons : undefined}
                />,
              ];
            })}
          </div>
        )}
      </section>
      {strip.length > 0 && (
        <section aria-labelledby="scan-strip-title" className={styles.part}>
          <h2 id="scan-strip-title" className={styles.title}>
            {FEED_WORDS.section.strip[locale]}
          </h2>
          <TaskStrip locale={locale} tasks={strip} label={FEED_WORDS.section.strip[locale]} />
        </section>
      )}
    </>
  );
}

/** A scanned storage location: what is there; its page opens at once. */
function ScannedLocation({
  location,
  locale,
  words,
}: {
  location: StorageLocationStock;
  locale: PlatformLocale;
  words: IdentifierWords;
}) {
  const router = useRouter();
  const path = storageLocationPath(locale, location.labelCode);
  useEffect(() => router.replace(path), [router, path]);
  return (
    <section aria-label={location.code} className={styles.part}>
      <Card>
        <div className={styles.split}>
          <div className={styles.content}>
            <h2 className={styles.heading}>{location.code}</h2>
            <p className={styles.soft}>{wordOf(words, "warehouse", location.warehouseIdentifier)}</p>
          </div>
          <Button className={styles.end} look="secondary" href={path}>
            {FEED_WORDS.scan.openLocation[locale]}
          </Button>
        </div>
        {location.items.length === 0 ? (
          <p className={styles.soft}>{FEED_WORDS.scan.emptyText[locale]}</p>
        ) : (
          <ul className={styles.stock} aria-label={FEED_WORDS.scan.here[locale]}>
            {location.items.map((stock) => (
              <li key={stock.stockItemId}>
                <span className={styles.name}>{stock.name}</span>
                <span className={styles.soft}>{stock.sku}</span>
                <span>{formatQuantity(stock.quantity, stock.unit, locale)}</span>
              </li>
            ))}
          </ul>
        )}
      </Card>
    </section>
  );
}

/**
 * What a scanned or typed code opens, in the browser: an item's card with the person's open tasks of it (Start and
 * Finish, shown at once, through `task-start` and `task-finish`, the page's data read again once done; only with
 * the way to work on tasks) and all its tasks in order (`TaskStrip`); a storage location's card with what is there,
 * opening the location's page at once; or, for a code naming nothing, the way back to the scanner.
 *
 * @example
 * <ScanResult locale="en" perform={perform} words={words} target={target} feed={feed} tasks={tasks} mayWork={mayWork} />
 */
export function ScanResult({ target, ...properties }: ScanResultProperties) {
  const found = use(target);
  const { locale, words } = properties;
  if (found.kind === "item") return <ScannedItem item={found.item} {...properties} />;
  if (found.kind === "location") return <ScannedLocation location={found.location} locale={locale} words={words} />;
  return (
    <EmptyState
      title={FEED_WORDS.scan.none[locale]}
      description={FEED_WORDS.scan.noneText[locale]}
      headingLevel={2}
      action={<Button href={`/${locale}/scan`}>{FEED_WORDS.scan.again[locale]}</Button>}
    />
  );
}
