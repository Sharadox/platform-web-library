"use client";
import Link from "next/link";
import { use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { readItemState } from "@sharadox/work-web-library/item-state";
import {
  say as sayWork,
  STATE_TONES,
  WORK_WORDS,
  writeMoney,
  writeQuantity,
} from "@sharadox/work-web-library/work-words";
import { configurationName, JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { JobItemListProperties } from "@sharadox/platform-web-library/job-item-list/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * An item's tasks in their order, as small chips: each one's name and state, with what it waits for, from the work
 * library's words and badges.
 */
function TaskChips({
  locale,
  tasks,
  all,
  taskTypes,
}: {
  locale: PlatformLocale;
  tasks: TaskSummary[];
  all: TaskSummary[];
  taskTypes: Readonly<Record<string, string>>;
}) {
  const name = (task: TaskSummary) => taskTypes[task.taskTypeId] ?? say(JOB_WORDS.task.task, locale);
  if (tasks.length === 0) return <p className={styles.soft}>{say(JOB_WORDS.item.noTasks, locale)}</p>;
  return (
    <ol className={styles.tasks} aria-label={say(JOB_WORDS.section.tasks, locale)}>
      {tasks.map((task) => {
        const waits = all.filter((other) => task.requiredTaskIds.includes(other.id)).map(name);
        return (
          <li key={task.id} className={styles.task}>
            <span className={styles.name}>{name(task)}</span>
            <StatusBadge tone={STATE_TONES.task[task.state]}>
              {sayWork(WORK_WORDS.taskState[task.state], locale)}
            </StatusBadge>
            {waits.length > 0 && (
              <span className={styles.soft}>
                {sayWork(WORK_WORDS.feed.waitsFor, locale)}: {waits.join(", ")}
              </span>
            )}
          </li>
        );
      })}
    </ol>
  );
}

/**
 * A job's items, one card each: its description leading to its page, its type, quantity and state (from its tasks,
 * `readItemState`), its tasks as small chips in their order with what each waits for, and its price (unit price and
 * the line's total after discounts) when the account may see prices (amounts are null otherwise, drawn as nothing).
 *
 * @example
 * <JobItemList locale="en" jobId={jobId} items={items} tasks={tasks} totals={totals} taskTypes={names} words={screen.words} />
 */
export function JobItemList({ locale, jobId, items, tasks, totals, taskTypes, words }: JobItemListProperties) {
  const list = use(items).filter((item) => !item.canceled);
  const all = use(tasks);
  const lines = use(totals)?.lines ?? [];
  const names = use(taskTypes);
  if (list.length === 0)
    return (
      <EmptyState
        compact
        icon="package"
        title={sayWork(WORK_WORDS.job.noItems, locale)}
        description={sayWork(WORK_WORDS.job.noItemsText, locale)}
      />
    );
  return (
    <ul className={styles.items}>
      {list.map((item) => {
        const own = all.filter((task) => task.itemId === item.id);
        const state = readItemState({
          canceled: item.canceled,
          pendingChange: item.pendingChange,
          taskStates: own.map((task) => task.state),
        });
        const line = lines.find((candidate) => candidate.itemId === item.id);
        const href = `/${locale}/job/${jobId}/item/${item.id}`;
        return (
          <li key={item.id} className={styles.item}>
            <Card>
              <article className={styles.body} aria-labelledby={`item-${item.id}`}>
                <h3 id={`item-${item.id}`} className={styles.heading}>
                  <Link href={href}>{item.description}</Link>
                </h3>
                <div className={styles.meta}>
                  <span>{configurationName(words, "item_type", item.itemType)}</span>
                  <span>{writeQuantity(item.quantity, item.unit, locale)}</span>
                  <StatusBadge tone={STATE_TONES.item[state]}>
                    {sayWork(WORK_WORDS.itemState[state], locale)}
                  </StatusBadge>
                  {item.unitPrice && (
                    <span>
                      {say(JOB_WORDS.item.unitPrice, locale)} {writeMoney(item.unitPrice, locale)}
                    </span>
                  )}
                  {line?.total && (
                    <strong>
                      {say(JOB_WORDS.item.price, locale)} {writeMoney(line.total, locale)}
                    </strong>
                  )}
                </div>
                <TaskChips locale={locale} tasks={own} all={all} taskTypes={names} />
              </article>
            </Card>
          </li>
        );
      })}
    </ul>
  );
}
