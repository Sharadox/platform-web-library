"use client";
import { use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { PendingMark } from "@sharadox/interface-web-library/pending-mark";
import { Select } from "@sharadox/interface-web-library/select";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { say as sayWork, STATE_TONES, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type {
  JobTaskListFallbackProperties,
  JobTaskListProperties,
} from "@sharadox/platform-web-library/job-task-list/type";

/**
 * The task list's real card without its data, accepting nothing.
 *
 * @example
 * <PlatformSection … fallback={<JobTaskListFallback locale="en" />}>…</PlatformSection>
 */
export function JobTaskListFallback({ locale }: JobTaskListFallbackProperties) {
  return (
    <Card>
      <div className={styles.top}>
        <Button look="secondary" icon="plus" disabled>
          {say(JOB_WORDS.task.add, locale)}
        </Button>
      </div>
      <Skeleton label={say(PLATFORM_WORDS.common.loading, locale)} shape="list" rows={2} />
    </Card>
  );
}

/**
 * An item's or a job's own tasks in their order, each with its state and what it waits for, and Add Task (a task
 * type, `task-create`) for an account that may. With `dependencies` (an item's page) what each task waits for is
 * editable: Remove beside each, and a task of the job to add (`task-dependency-add`, `task-dependency-remove`),
 * shown at once with a loader and taken back when refused.
 *
 * @example
 * <JobTaskList locale="en" perform={perform} jobId={jobId} itemId={itemId} tasks={tasks} taskTypes={names} mayCreate={…} mayWrite={…} dependencies />
 */
export function JobTaskList({
  locale,
  perform,
  jobId,
  itemId,
  tasks,
  taskTypes,
  mayCreate,
  mayWrite,
  dependencies = false,
}: JobTaskListProperties) {
  const job = use(jobId);
  const all = use(tasks);
  const names = use(taskTypes);
  const create = use(mayCreate);
  const write = use(mayWrite);
  const run = useJobAction(locale);
  const [adding, setAdding] = useState(false);
  const [taskType, setTaskType] = useState("");
  const [pending, setPending] = useState(false);
  // Dependencies changed here and not yet confirmed by the page's new data: added (true) or removed (false).
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const [choice, setChoice] = useState<Record<string, string>>({});
  const own = all.filter((task) => task.itemId === (itemId ?? null));
  const name = (task: TaskSummary) => names[task.taskTypeId] ?? say(JOB_WORDS.task.task, locale);
  const where = (task: TaskSummary) =>
    task.itemId === (itemId ?? null)
      ? name(task)
      : `${name(task)} · ${say(task.itemId ? JOB_WORDS.item.otherItem : JOB_WORDS.item.jobTask, locale)}`;
  const requires = (task: TaskSummary, other: string) =>
    changed[`${task.id}:${other}`] ?? task.requiredTaskIds.includes(other);
  const change = async (task: TaskSummary, other: string, add: boolean) => {
    const key = `${task.id}:${other}`;
    setChanged((known) => ({ ...known, [key]: add }));
    const done = await run(
      () => perform(add ? "task-dependency-add" : "task-dependency-remove", { taskId: task.id, requiredTaskId: other }),
      say(add ? JOB_WORDS.item.dependencyAdded : JOB_WORDS.item.dependencyRemoved, locale),
    );
    if (!done)
      setChanged((known) => {
        const rest = { ...known };
        delete rest[key];
        return rest;
      });
  };
  const addTask = async () => {
    setPending(true);
    const done = await run(
      () => perform("task-create", { ...(itemId ? { itemId } : { jobId: job }), taskTypeId: taskType }),
      say(JOB_WORDS.task.added, locale),
    );
    setPending(false);
    if (done) {
      setAdding(false);
      setTaskType("");
    }
  };
  return (
    <Card>
      <div className={styles.list}>
        {!adding && (
          <div className={styles.top}>
            <Button look="secondary" icon="plus" disabled={!create} onClick={() => setAdding(true)}>
              {say(JOB_WORDS.task.add, locale)}
            </Button>
          </div>
        )}
        {adding && (
          <div className={styles.add}>
            <Select
              label={say(JOB_WORDS.task.taskType, locale)}
              placeholder={say(JOB_WORDS.task.chooseTaskType, locale)}
              options={Object.entries(names).map(([value, label]) => ({ value, label }))}
              value={taskType}
              onChange={setTaskType}
            />
            <div className={styles.buttons}>
              <Button look="secondary" onClick={() => setAdding(false)}>
                {say(JOB_WORDS.common.cancel, locale)}
              </Button>
              <Button
                look="primary"
                icon="plus"
                disabled={taskType === ""}
                pending={pending}
                pendingLabel={say(JOB_WORDS.common.adding, locale)}
                onClick={() => void addTask()}
              >
                {say(JOB_WORDS.common.add, locale)}
              </Button>
            </div>
          </div>
        )}
        {own.length === 0 ? (
          <EmptyState
            compact
            icon="wrench"
            title={say(itemId ? JOB_WORDS.task.noItemTasks : JOB_WORDS.task.noJobTasks, locale)}
            {...(itemId ? {} : { description: say(JOB_WORDS.task.noJobTasksText, locale) })}
          />
        ) : (
          <ol className={styles.tasks}>
            {own.map((task) => {
              const required = all.filter((other) => other.id !== task.id && requires(task, other.id));
              const offered = all.filter((other) => other.id !== task.id && !requires(task, other.id));
              return (
                <li key={task.id} className={styles.task}>
                  <div className={styles.line}>
                    <span className={styles.name}>{name(task)}</span>
                    <StatusBadge tone={STATE_TONES.task[task.state]}>
                      {sayWork(WORK_WORDS.taskState[task.state], locale)}
                    </StatusBadge>
                    {task.afterItems && <StatusBadge>{say(JOB_WORDS.task.afterItems, locale)}</StatusBadge>}
                  </div>
                  {(dependencies || required.length > 0) && (
                    <div className={styles.waits}>
                      <span className={styles.soft}>{say(JOB_WORDS.item.dependencies, locale)}:</span>
                      {required.length === 0 && (
                        <span className={styles.soft}>{say(JOB_WORDS.item.noDependencies, locale)}</span>
                      )}
                      {required.map((other) => (
                        <span key={other.id} className={styles.dependency}>
                          {where(other)}
                          {changed[`${task.id}:${other.id}`] === true && (
                            <PendingMark label={say(JOB_WORDS.common.saving, locale)} />
                          )}
                          {dependencies && write && (
                            <Button
                              look="plain"
                              icon="close"
                              aria-label={`${say(JOB_WORDS.item.removeDependency, locale)} ${where(other)}`}
                              onClick={() => void change(task, other.id, false)}
                            >
                              {say(JOB_WORDS.item.removeDependency, locale)}
                            </Button>
                          )}
                        </span>
                      ))}
                    </div>
                  )}
                  {dependencies && write && offered.length > 0 && (
                    <div className={styles.add}>
                      <Select
                        label={say(JOB_WORDS.item.addDependency, locale)}
                        placeholder={say(JOB_WORDS.task.chooseTask, locale)}
                        options={offered.map((other) => ({ value: other.id, label: where(other) }))}
                        value={choice[task.id] ?? ""}
                        onChange={(value) => setChoice((known) => ({ ...known, [task.id]: value }))}
                      />
                      <Button
                        look="secondary"
                        icon="plus"
                        disabled={!choice[task.id]}
                        onClick={() => {
                          const other = choice[task.id]!;
                          setChoice((known) => ({ ...known, [task.id]: "" }));
                          void change(task, other, true);
                        }}
                      >
                        {say(JOB_WORDS.common.add, locale)}
                      </Button>
                    </div>
                  )}
                </li>
              );
            })}
          </ol>
        )}
      </div>
    </Card>
  );
}
