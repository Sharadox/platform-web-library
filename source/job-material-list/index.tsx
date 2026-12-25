"use client";
import { use } from "react";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { MaterialLocation } from "@sharadox/platform-web-library/material-location";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobMaterialListProperties } from "@sharadox/platform-web-library/job-material-list/type";

/**
 * Every material a job's tasks need, grouped by task in the tasks' order (each group named by its task's type), each
 * with its quantity, whether it arrived or is in stock, when it is expected and where it is kept (`MaterialLocation`);
 * "No Materials Yet" without any.
 *
 * @example
 * <JobMaterialList locale="en" materials={readShownMaterials(screen, { jobId })} tasks={tasks} taskTypes={taskTypes} />
 */
export function JobMaterialList({ locale, materials: materialsPromise, tasks, taskTypes }: JobMaterialListProperties) {
  const materials = use(materialsPromise);
  const known = use(tasks);
  const names = use(taskTypes);
  const order = new Map(known.map((task, index) => [task.id, index]));
  const groups = Object.entries(materials)
    .filter(([, list]) => list.length > 0)
    .toSorted(([first], [second]) => (order.get(first) ?? Infinity) - (order.get(second) ?? Infinity));
  if (groups.length === 0)
    return (
      <EmptyState
        compact
        icon="package"
        title={say(JOB_WORDS.material.none, locale)}
        description={say(JOB_WORDS.material.noneText, locale)}
      />
    );
  const nameOf = (taskId: string) => {
    const task = known.find((one) => one.id === taskId);
    return (task && names[task.taskTypeId]) || say(JOB_WORDS.material.task, locale);
  };
  return (
    <div className={styles.groups}>
      {groups.map(([taskId, list]) => (
        <div key={taskId} className={styles.group}>
          <h3 className={styles.task}>{nameOf(taskId)}</h3>
          <ul className={styles.list}>
            {list.map((material, index) => (
              <li key={`${material.name}-${index}`}>
                <MaterialLocation locale={locale} {...material} />
              </li>
            ))}
          </ul>
        </div>
      ))}
    </div>
  );
}
