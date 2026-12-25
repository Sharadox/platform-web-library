import { classNames } from "@sharadox/web-library/class-name";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { STATE_TONES, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { FEED_WORDS, fillText } from "@sharadox/platform-web-library/feed-words";
import styles from "./index.module.scss";
import type { StripPlace, TaskStripProperties } from "@sharadox/platform-web-library/task-strip/type";

/**
 * Tasks in columns by their dependencies: a task with none (among these) is in the first, every other one column
 * after the latest it depends on. Each column keeps the tasks' own order; a loop (which the work library refuses)
 * is cut where it closes.
 *
 * @example
 * arrangeTaskStrip([{ id: "cut", requiredTaskIds: [] }, { id: "sew", requiredTaskIds: ["cut"] }]); // [["cut"], ["sew"]]
 */
export function arrangeTaskStrip(tasks: readonly StripPlace[]): string[][] {
  const byId = new Map(tasks.map((task) => [task.id, task]));
  const depths = new Map<string, number>();
  const visiting = new Set<string>();
  const depthOf = (id: string): number => {
    const known = depths.get(id);
    if (known !== undefined) return known;
    visiting.add(id);
    let depth = 0;
    for (const required of byId.get(id)!.requiredTaskIds)
      if (byId.has(required) && !visiting.has(required)) depth = Math.max(depth, depthOf(required) + 1);
    visiting.delete(id);
    depths.set(id, depth);
    return depth;
  };
  const columns: string[][] = [];
  for (const task of tasks) depthOf(task.id);
  for (const task of tasks) (columns[depths.get(task.id)!] ??= []).push(task.id);
  return columns;
}

/**
 * An item's tasks and their dependencies, left to right: each step a column (what can be done together), each task
 * its name, state and what it comes after, the one being looked at marked. On a phone one task goes under another
 * (nothing cut off). Safe on the server and in the browser.
 *
 * @example
 * <TaskStrip locale="en" tasks={[{ id, name: "Sewing", state: "ready", requiredTaskIds: [cuttingId] }, …]} currentId={id} />
 */
export function TaskStrip({ locale, tasks, currentId, label, className }: TaskStripProperties) {
  if (tasks.length === 0) return null;
  const byId = new Map(tasks.map((task) => [task.id, task]));
  return (
    <div className={classNames(styles.strip, className)}>
      <ol className={styles.steps} aria-label={label ?? FEED_WORDS.task.strip[locale]}>
        {arrangeTaskStrip(tasks).map((column, index) => {
          const step = fillText(FEED_WORDS.task.step, locale, { subject: String(index + 1) });
          return (
            <li key={column.join(" ")} className={styles.step} aria-label={step}>
              <ul className={styles.column}>
                {column.map((id) => {
                  const task = byId.get(id)!;
                  const after = task.requiredTaskIds.flatMap((required) => byId.get(required)?.name ?? []);
                  return (
                    <li
                      key={id}
                      className={styles.task}
                      aria-current={id === currentId ? "step" : undefined}
                      data-state={task.state}
                    >
                      <span className={styles.name}>{task.name}</span>
                      <StatusBadge tone={STATE_TONES.task[task.state]}>
                        {WORK_WORDS.taskState[task.state][locale]}
                      </StatusBadge>
                      {after.length > 0 && (
                        <span className={styles.after}>
                          {fillText(FEED_WORDS.task.after, locale, { subject: after.join(", ") })}
                        </span>
                      )}
                    </li>
                  );
                })}
              </ul>
            </li>
          );
        })}
      </ol>
    </div>
  );
}
