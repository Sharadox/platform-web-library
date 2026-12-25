"use client";
import { Suspense, use } from "react";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { readItemState } from "@sharadox/work-web-library/item-state";
import { STATE_TONES, WORK_WORDS, writeQuantity } from "@sharadox/work-web-library/work-words";
import { BlockerList } from "@sharadox/platform-web-library/blocker-list";
import { fillText } from "@sharadox/platform-web-library/feed-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { TaskStrip } from "@sharadox/platform-web-library/task-strip";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { ItemState } from "@sharadox/work-web-library/item-state/type";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { WorkItemListProperties } from "@sharadox/platform-web-library/work-item-list/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** An item's state: from its tasks when they are known, else only what its own facts say. */
function stateOf(item: Item, tasks: readonly TaskSummary[] | null): ItemState | null {
  if (tasks) return readItemState({ ...item, taskStates: tasks.map((task) => task.state) });
  if (item.canceled) return "canceled";
  if (item.pendingChange) return "pending-change";
  return null;
}

/** One piece's card. */
function ItemCard({
  locale,
  item,
  tasks,
  names,
}: {
  locale: PlatformLocale;
  item: Item;
  tasks: readonly TaskSummary[] | null;
  names: Readonly<Record<string, string>>;
}) {
  const own = tasks?.filter((task) => task.itemId === item.id) ?? null;
  const state = stateOf(item, own);
  const nameOf = (task: TaskSummary, index: number) =>
    names[task.taskTypeId] ?? fillText(WORK_AREA_WORDS.item.step, locale, { number: String(index + 1) });
  const named = new Map((own ?? []).map((task, index) => [task.id, nameOf(task, index)]));
  const open = (own ?? []).filter((task) => task.state !== "finished" && task.state !== "canceled");
  return (
    <Card title={item.description} description={null}>
      <div className={styles.item}>
        <div className={styles.line}>
          {state && (
            <StatusBadge tone={STATE_TONES.item[state]}>{say(WORK_WORDS.itemState[state], locale)}</StatusBadge>
          )}
          <span className={styles.quantity}>{writeQuantity(item.quantity, item.unit, locale)}</span>
        </div>
        {own && own.length > 0 && (
          <TaskStrip
            className={styles.strip}
            locale={locale}
            label={say(WORK_AREA_WORDS.item.tasks, locale)}
            tasks={own.map((task) => ({
              id: task.id,
              name: named.get(task.id)!,
              state: task.state,
              requiredTaskIds: task.requiredTaskIds,
            }))}
          />
        )}
        <BlockerList
          locale={locale}
          audience="client"
          label={say(WORK_AREA_WORDS.item.waits, locale)}
          // A step waiting for another already says so in the steps ("After …"): only the other waits show here.
          blockers={open.flatMap((task) =>
            task.blockers
              .filter((blocker) => blocker.kind !== "dependency")
              .map((blocker) => ({ kind: blocker.kind, subject: null, expectedOn: blocker.expectedOn })),
          )}
        />
      </div>
    </Card>
  );
}

/** The list once the pieces, the tasks and their names are in. */
function LoadedList({ locale, items, tasks, taskTypes }: WorkItemListProperties) {
  const pieces = use(items);
  const known = use(tasks);
  const names = use(taskTypes);
  if (pieces.length === 0)
    return (
      <Card>
        <EmptyState
          title={say(WORK_AREA_WORDS.empty.item, locale)}
          description={say(WORK_AREA_WORDS.empty.itemText, locale)}
          headingLevel={3}
          compact
        />
      </Card>
    );
  return (
    <ul className={styles.list} aria-label={say(WORK_AREA_WORDS.section.item, locale)}>
      {pieces.map((item) => (
        <li key={item.id}>
          <ItemCard locale={locale} item={item} tasks={known} names={names} />
        </li>
      ))}
    </ul>
  );
}

/**
 * A client's job's pieces, one card each: its description and quantity, its state, its steps in order (`TaskStrip`,
 * done and to do) and what it waits for in the client's words ("Waiting for Material From the Supplier", "Waiting for
 * Your Approval"), with the day each is expected when known; a step waiting for another says so once, in the steps. Without the tasks (an account that may not read them),
 * the pieces alone, with only the states their own facts tell (canceled, pending change). While on its way, a card's
 * skeleton.
 *
 * @example
 * <WorkItemList locale="en" items={items} tasks={tasks} taskTypes={names} />
 */
export function WorkItemList(properties: WorkItemListProperties) {
  return (
    <Suspense
      fallback={
        <Card>
          <Skeleton label={say(PLATFORM_WORDS.common.loading, properties.locale)} shape="card" />
        </Card>
      }
    >
      <LoadedList {...properties} />
    </Suspense>
  );
}
