"use client";
import { use, useRef, useState } from "react";
import { SectionAction } from "@sharadox/interface-web-library/section";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { PendingMark } from "@sharadox/interface-web-library/pending-mark";
import { NumberField } from "@sharadox/interface-web-library/number-field";
import { Select } from "@sharadox/interface-web-library/select";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { formatQuantity, numberLocale, numberWords, unitSuffix } from "@sharadox/stock-web-library/stock-words";
import { say as sayWork, STATE_TONES, WORK_WORDS } from "@sharadox/work-web-library/work-words";
import { MaterialLocation } from "@sharadox/platform-web-library/material-location";
import { NoteList } from "@sharadox/platform-web-library/note-list";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { TaskSummary } from "@sharadox/work-web-library/task/type";
import type { FeedMaterials } from "@sharadox/platform-web-library/feed-material-read/type";
import type {
  JobTaskListFallbackProperties,
  JobTaskListProperties,
} from "@sharadox/platform-web-library/job-task-list/type";

/** Nothing read: no notes, no materials, no catalogue. */
const NONE = Promise.resolve([]);
const NO_MATERIALS: Promise<FeedMaterials> = Promise.resolve({});

/** A material added here, shown at once with a loader until the page reads the materials again. */
interface AddedMaterial {
  key: number;
  taskId: string;
  name: string;
  quantity: string;
  pending: boolean;
}

/**
 * The task list's real card without its data, accepting nothing.
 *
 * @example
 * <PlatformSection … fallback={<JobTaskListFallback locale="en" />}>…</PlatformSection>
 */
export function JobTaskListFallback({ locale }: JobTaskListFallbackProperties) {
  return (
    <Card>
      <SectionAction>
        <Button look="secondary" icon="plus" disabled>
          {say(JOB_WORDS.task.add, locale)}
        </Button>
      </SectionAction>
      <Skeleton label={say(PLATFORM_WORDS.common.loading, locale)} shape="list" rows={2} />
    </Card>
  );
}

/**
 * An item's or a job's own tasks in their order, each with its state and what it waits for, and Add Task (a task
 * type, `task-create`) for an account that may. With `dependencies` (an item's page) what each task waits for is
 * editable: Remove beside each, and a task of the job to add (`task-dependency-add`, `task-dependency-remove`),
 * shown at once with a loader and taken back when refused. Under each task, its materials (`materials`, where each
 * is) and its notes with their authors (`notes`); with `stockItems` and `mayWrite`, Add Material (a stock item and a
 * quantity, `task-material-add`), shown at once with a loader, taken back when refused, Material Added once done.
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
  notes: notesPromise,
  materials: materialsPromise,
  stockItems: stockItemsPromise,
}: JobTaskListProperties) {
  const job = use(jobId);
  const all = use(tasks);
  const names = use(taskTypes);
  const create = use(mayCreate);
  const write = use(mayWrite);
  const notes = use(notesPromise ?? NONE);
  const materials = use(materialsPromise ?? NO_MATERIALS);
  const catalogue = use(stockItemsPromise ?? NONE);
  const offersMaterials = write && catalogue.length > 0;
  const run = useJobAction(locale);
  const [adding, setAdding] = useState(false);
  const [taskType, setTaskType] = useState("");
  const [pending, setPending] = useState(false);
  // Dependencies changed here and not yet confirmed by the page's new data: added (true) or removed (false).
  const [changed, setChanged] = useState<Record<string, boolean>>({});
  const [choice, setChoice] = useState<Record<string, string>>({});
  // Add Material: the task whose form is open, its choice, and the materials added here.
  const [materialTask, showMaterialTask] = useState<string | null>(null);
  // The task whose form is open now, for an answer that comes later.
  const open = useRef<string | null>(null);
  const setMaterialTask = (taskId: string | null) => {
    open.current = taskId;
    showMaterialTask(taskId);
  };
  const [stockItemId, setStockItemId] = useState("");
  const [quantity, setQuantity] = useState<number | null>(null);
  const [added, setAdded] = useState<readonly AddedMaterial[]>([]);
  const [addedFor, setAddedFor] = useState(materials);
  if (addedFor !== materials) {
    setAddedFor(materials);
    setAdded((current) => current.filter((material) => material.pending));
  }
  const openMaterial = (taskId: string) => {
    setMaterialTask(taskId);
    setStockItemId("");
    setQuantity(null);
  };
  /** Opens a task's form again when no other one is open; whether it did. */
  const reopen = (taskId: string) => {
    if (open.current !== null) return false;
    setMaterialTask(taskId);
    return true;
  };
  const addMaterial = async (taskId: string) => {
    const item = catalogue.find(({ id }) => id === stockItemId)!;
    const key = Date.now() + added.length;
    const shown = {
      key,
      taskId,
      name: item.name,
      quantity: formatQuantity(quantity!, item.unit, locale),
      pending: true,
    };
    const chosen = { stockItemId, quantity };
    setMaterialTask(null);
    setAdded((current) => [...current, shown]);
    const done = await run(
      () => perform("task-material-add", { taskId, ...chosen }),
      say(JOB_WORDS.task.materialAdded, locale),
    );
    setAdded((current) =>
      done
        ? current.map((material) => (material.key === key ? { ...material, pending: false } : material))
        : current.filter((material) => material.key !== key),
    );
    // Refused: its form opens again as it was, unless another task's form is open by now.
    if (!done && reopen(taskId)) {
      setStockItemId(chosen.stockItemId);
      setQuantity(chosen.quantity);
    }
  };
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
          <SectionAction>
            <Button look="secondary" icon="plus" disabled={!create} onClick={() => setAdding(true)}>
              {say(JOB_WORDS.task.add, locale)}
            </Button>
          </SectionAction>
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
                  {(materials[task.id] ?? []).map((material, index) => (
                    <MaterialLocation key={`${material.name}-${index}`} locale={locale} {...material} />
                  ))}
                  {added
                    .filter((material) => material.taskId === task.id)
                    .map((material) => (
                      <span key={material.key} className={styles.material}>
                        <span className={styles.name}>{material.name}</span>
                        <span className={styles.soft}>{material.quantity}</span>
                        {material.pending && <PendingMark label={say(JOB_WORDS.common.saving, locale)} />}
                      </span>
                    ))}
                  {notes.some((note) => note.taskId === task.id) && (
                    <NoteList
                      locale={locale}
                      label={say(JOB_WORDS.note.notes, locale)}
                      notes={notes.filter((note) => note.taskId === task.id)}
                    />
                  )}
                  {offersMaterials && materialTask !== task.id && (
                    <Button look="secondary" icon="plus" onClick={() => openMaterial(task.id)}>
                      {say(JOB_WORDS.task.addMaterial, locale)}
                    </Button>
                  )}
                  {materialTask === task.id && (
                    <form
                      className={styles.add}
                      onSubmit={(event) => {
                        // Enter in a field adds it, as the Add button does, once both are chosen.
                        event.preventDefault();
                        if (stockItemId !== "" && quantity !== null) void addMaterial(task.id);
                      }}
                    >
                      <Select
                        label={say(JOB_WORDS.task.stockItem, locale)}
                        placeholder={say(JOB_WORDS.task.chooseStockItem, locale)}
                        options={catalogue.map((item) => ({ value: item.id, label: item.name }))}
                        value={stockItemId}
                        onChange={setStockItemId}
                      />
                      <NumberField
                        label={say(JOB_WORDS.task.quantity, locale)}
                        words={numberWords(locale)}
                        locale={numberLocale(locale)}
                        value={quantity}
                        onChange={setQuantity}
                        min={0.001}
                        decimals={3}
                        suffix={unitSuffix(catalogue.find(({ id }) => id === stockItemId)?.unit ?? "piece")}
                      />
                      <div className={styles.buttons}>
                        <Button look="secondary" onClick={() => setMaterialTask(null)}>
                          {say(JOB_WORDS.common.cancel, locale)}
                        </Button>
                        <Button
                          type="submit"
                          look="primary"
                          icon="plus"
                          disabled={stockItemId === "" || quantity === null}
                        >
                          {say(JOB_WORDS.common.add, locale)}
                        </Button>
                      </div>
                    </form>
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
