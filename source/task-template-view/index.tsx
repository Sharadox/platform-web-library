"use client";
import { Suspense, use } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@sharadox/interface-web-library/card";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { panelWords, saveConfiguration } from "@sharadox/platform-web-library/configuration-save";
import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ItemTypeConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";
import type { TaskTemplateViewProperties } from "@sharadox/platform-web-library/task-template-view/type";

/** The item types' task templates, once they are there. */
function TemplateCards({ locale, words, configuration, writable, perform }: TaskTemplateViewProperties) {
  const router = useRouter();
  const read = use(configuration);
  const may = use(writable);
  if (read === null)
    return (
      <p role="note" className={styles.notice}>
        {say(PLATFORM_WORDS.common.unreadable, locale)}
      </p>
    );
  const { itemTypes } = read;
  if (itemTypes.length === 0) return <EmptyState compact title={say(CONFIGURATION_WORDS.notice.noItemTypes, locale)} />;
  const nothing = say(CONFIGURATION_WORDS.field.nothing, locale);
  const waitsFor = say(CONFIGURATION_WORDS.field.after, locale);
  const taskName = (type: ItemTypeConfiguration, key: string) =>
    configurationWord(words, "task_type")(type.tasks.find((task) => task.key === key)?.taskType ?? key);
  const tasksOf = (type: ItemTypeConfiguration) => (
    <ol className={styles.tasks}>
      {type.tasks.map((task) => (
        <li key={task.key} className={styles.task}>
          <span className={styles.name}>{taskName(type, task.key)}</span>
          <span className={styles.after}>
            {waitsFor}: {task.after?.length ? task.after.map((key) => taskName(type, key)).join(", ") : nothing}
          </span>
        </li>
      ))}
    </ol>
  );
  return (
    <ul className={styles.list}>
      {itemTypes.map((type) => (
        <li key={type.identifier} className={styles.item}>
          <Card title={configurationWord(words, "item_type")(type.identifier)} description={null}>
            {type.tasks.length === 0 ? (
              <p className={styles.notice}>{say(CONFIGURATION_WORDS.notice.noTasks, locale)}</p>
            ) : (
              <EditablePanel
                words={panelWords(locale)}
                label={say(CONFIGURATION_WORDS.field.tasks, locale)}
                view={tasksOf(type)}
                {...(may && type.tasks.length > 1 ? {} : { editButton: () => null })}
                fields={
                  <div className={styles.fields}>
                    {type.tasks.map((task) => (
                      <fieldset key={task.key} className={styles.roles}>
                        <legend className={styles.legend}>
                          {taskName(type, task.key)} · {waitsFor}
                        </legend>
                        {type.tasks
                          .filter((other) => other.key !== task.key)
                          .map((other) => (
                            <Checkbox
                              key={other.key}
                              name={`after:${task.key}`}
                              value={other.key}
                              label={taskName(type, other.key)}
                              defaultChecked={task.after?.includes(other.key) ?? false}
                            />
                          ))}
                      </fieldset>
                    ))}
                  </div>
                }
                onSave={async (form) => {
                  const changed: ItemTypeConfiguration = {
                    ...type,
                    tasks: type.tasks.map((task) => {
                      const after = form.getAll(`after:${task.key}`).map(String);
                      return after.length
                        ? { key: task.key, taskType: task.taskType, after }
                        : { key: task.key, taskType: task.taskType };
                    }),
                  };
                  const error = await saveConfiguration(perform, locale, "configuration-update", {
                    itemTypes: itemTypes.map((one) => (one === type ? changed : one)),
                  });
                  if (error === null) router.refresh();
                  return error;
                }}
              />
            )}
          </Card>
        </li>
      ))}
    </ul>
  );
}

/**
 * The Configuration area's Task Templates: one card per item type with the tasks its items get, in order, and what
 * each waits for; Edit is the dependency editor (for each task, the others it waits for, ticked), then Save and
 * Cancel, saved through `configuration-update` (which refuses a cycle). An item type with one task has nothing to
 * order.
 *
 * @example
 * <TaskTemplateView locale="en" words={screen.words} configuration={configuration} writable={writable} perform={perform} />
 */
export function TaskTemplateView(properties: TaskTemplateViewProperties) {
  return (
    <Suspense fallback={<Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, properties.locale)} />}>
      <TemplateCards {...properties} />
    </Suspense>
  );
}
