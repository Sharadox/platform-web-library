"use client";
import { Suspense, use } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@sharadox/interface-web-library/card";
import { Checkbox } from "@sharadox/interface-web-library/checkbox";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { NumberField } from "@sharadox/interface-web-library/number-field";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { localeTag } from "@sharadox/work-web-library/work-words";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { panelWords, saveConfiguration } from "@sharadox/platform-web-library/configuration-save";
import { FieldRefusal } from "@sharadox/platform-web-library/field-refusal";
import { placeRefusal } from "@sharadox/platform-web-library/refusal-place";
import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { TaskTypeConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";
import type { TaskTypeViewProperties } from "@sharadox/platform-web-library/task-type-view/type";

/** A task type's flags, in the order its badges show. */
const FLAGS = ["visit", "beforeAcceptance", "labor", "gate"] as const;

/** The task types, once they are there. */
function TaskTypeCards({ locale, words, configuration, writable, perform }: TaskTypeViewProperties) {
  const router = useRouter();
  const read = use(configuration);
  const may = use(writable);
  if (read === null)
    return (
      <p role="note" className={styles.notice}>
        {say(PLATFORM_WORDS.common.unreadable, locale)}
      </p>
    );
  const { taskTypes } = read;
  if (taskTypes.length === 0) return <EmptyState compact title={say(CONFIGURATION_WORDS.notice.noTaskTypes, locale)} />;
  const roles = [...new Set(taskTypes.flatMap((type) => type.roles))].sort();
  const roleName = (role: string) => configurationWord(words, "role")(role);
  const minutes = (type: TaskTypeConfiguration) =>
    type.durationMinutes === undefined
      ? []
      : [`${type.durationMinutes} ${say(CONFIGURATION_WORDS.field.minutes, locale)}`];
  return (
    <ul className={styles.list}>
      {taskTypes.map((type) => (
        <li key={type.identifier} className={styles.item}>
          <Card title={configurationWord(words, "task_type")(type.identifier)} description={null}>
            {FLAGS.some((flag) => type[flag]) && (
              <div className={styles.badges}>
                {FLAGS.filter((flag) => type[flag]).map((flag) => (
                  <StatusBadge key={flag} tone={flag === "gate" ? "warning" : "neutral"}>
                    {say(CONFIGURATION_WORDS.flag[flag], locale)}
                  </StatusBadge>
                ))}
              </div>
            )}
            <EditablePanel
              words={panelWords(locale)}
              label={say(CONFIGURATION_WORDS.field.roles, locale)}
              view={[
                type.roles.map(roleName).join(", ") || say(CONFIGURATION_WORDS.field.nothing, locale),
                ...minutes(type),
              ].join(" · ")}
              {...(may ? {} : { editButton: () => null })}
              refusalField={placeRefusal(locale, {
                role: ["role-unknown"],
                durationMinutes: ["duration-invalid", "input"],
              })}
              fields={(_saved, errorOn) => (
                <div className={styles.fields}>
                  <fieldset className={styles.roles}>
                    <legend className={styles.legend}>{say(CONFIGURATION_WORDS.field.roles, locale)}</legend>
                    {roles.map((role) => (
                      <Checkbox
                        key={role}
                        name="role"
                        value={role}
                        label={roleName(role)}
                        defaultChecked={type.roles.includes(role)}
                      />
                    ))}
                    <FieldRefusal error={errorOn("role")} />
                  </fieldset>
                  <NumberField
                    name="durationMinutes"
                    label={say(CONFIGURATION_WORDS.field.duration, locale)}
                    words={{
                      decrease: say(CONFIGURATION_WORDS.field.decrease, locale),
                      increase: say(CONFIGURATION_WORDS.field.increase, locale),
                    }}
                    locale={localeTag(locale)}
                    min={0}
                    step={15}
                    suffix={say(CONFIGURATION_WORDS.field.minutes, locale)}
                    defaultValue={type.durationMinutes ?? null}
                    error={errorOn("durationMinutes")}
                  />
                </div>
              )}
              onSave={async (form) => {
                const duration = String(form.get("durationMinutes"));
                const changed: TaskTypeConfiguration = {
                  ...Object.fromEntries(Object.entries(type).filter(([key]) => key !== "durationMinutes")),
                  identifier: type.identifier,
                  roles: form.getAll("role").map(String),
                  ...(duration ? { durationMinutes: Number(duration) } : {}),
                };
                const error = await saveConfiguration(perform, locale, "configuration-update", {
                  taskTypes: taskTypes.map((one) => (one === type ? changed : one)),
                });
                if (error === null) router.refresh();
                return error;
              }}
            />
          </Card>
        </li>
      ))}
    </ul>
  );
}

/**
 * The Configuration area's Task Types and Roles: one card per task type (Visit, Before Acceptance, Labor and the
 * delivery payment's gate as badges), the Roles that perform it and its duration read-only with Edit, then Save and
 * Cancel (the Roles ticked from those the task types name), saved through `configuration-update`.
 *
 * @example
 * <TaskTypeView locale="en" words={screen.words} configuration={configuration} writable={writable} perform={perform} />
 */
export function TaskTypeView(properties: TaskTypeViewProperties) {
  return (
    <Suspense fallback={<Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, properties.locale)} />}>
      <TaskTypeCards {...properties} />
    </Suspense>
  );
}
