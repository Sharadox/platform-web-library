"use client";
import Link from "next/link";
import { use } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { NumberField } from "@sharadox/interface-web-library/number-field";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { readItemState } from "@sharadox/work-web-library/item-state";
import {
  localeTag,
  say as sayWork,
  STATE_TONES,
  WORK_WORDS,
  writeQuantity,
} from "@sharadox/work-web-library/work-words";
import { useJobSave } from "@sharadox/platform-web-library/job-action";
import { configurationName, JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ItemDetailProperties } from "@sharadox/platform-web-library/item-detail/type";
import type { PlatformScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer/type";

/**
 * An item's details: its description as the page's heading under its job's number (a link back to the job), its
 * type, quantity and state; then its description and quantity read-only with Edit (`item-update`, only what
 * changed) for an account that may change items.
 *
 * @example
 * <ItemDetail locale="en" perform={perform} job={job} item={item} tasks={tasks} words={screen.words} mayWrite={…} />
 */
export function ItemDetail({
  locale,
  perform,
  job: jobPromise,
  item: itemPromise,
  tasks,
  words,
  mayWrite,
}: ItemDetailProperties) {
  const item = use(itemPromise);
  const job = use(jobPromise);
  const own = use(tasks).filter((task) => task.itemId === item.id);
  const write = use(mayWrite);
  const save = useJobSave(locale);
  const state = readItemState({
    canceled: item.canceled,
    pendingChange: item.pendingChange,
    taskStates: own.map((task) => task.state),
  });
  const onSave = (form: FormData) => {
    const description = (form.get("description") as string).trim();
    const quantity = Number(form.get("quantity"));
    const changes: (() => Promise<PlatformScreenAnswer>)[] = [];
    const change = {
      ...(description !== item.description ? { description } : {}),
      ...(quantity !== item.quantity ? { quantity } : {}),
    };
    if (Object.keys(change).length > 0) changes.push(() => perform("item-update", { itemId: item.id, ...change }));
    return save(changes);
  };
  return (
    <div className={styles.detail}>
      <Card>
        <div className={styles.head}>
          <Link className={styles.job} href={`/${locale}/job/${job.id}`}>
            {job.number}
          </Link>
          <h1 className={styles.title}>{item.description}</h1>
          <div className={styles.meta}>
            <span>{configurationName(words, "item_type", item.itemType)}</span>
            <span>{writeQuantity(item.quantity, item.unit, locale)}</span>
            <StatusBadge tone={STATE_TONES.item[state]}>{sayWork(WORK_WORDS.itemState[state], locale)}</StatusBadge>
          </div>
        </div>
      </Card>
      <EditablePanel
        words={{
          edit: say(JOB_WORDS.common.edit, locale),
          save: say(JOB_WORDS.common.save, locale),
          cancel: say(JOB_WORDS.common.cancel, locale),
          saving: say(JOB_WORDS.common.saving, locale),
          saved: say(JOB_WORDS.common.saved, locale),
        }}
        label={say(JOB_WORDS.section.details, locale)}
        view={
          <dl className={styles.values}>
            <div>
              <dt>{say(JOB_WORDS.item.description, locale)}</dt>
              <dd>{item.description}</dd>
            </div>
            <div>
              <dt>{say(JOB_WORDS.item.quantity, locale)}</dt>
              <dd>{writeQuantity(item.quantity, item.unit, locale)}</dd>
            </div>
          </dl>
        }
        editButton={({ onClick, ...button }) => (
          <Button {...button} disabled={!write} onClick={onClick}>
            {say(JOB_WORDS.common.edit, locale)}
          </Button>
        )}
        fields={
          <div className={styles.fields}>
            <TextField
              label={say(JOB_WORDS.item.description, locale)}
              name="description"
              defaultValue={item.description}
              maxLength={2000}
              required
            />
            <NumberField
              label={say(JOB_WORDS.item.quantity, locale)}
              words={{
                decrease: say(JOB_WORDS.common.decrease, locale),
                increase: say(JOB_WORDS.common.increase, locale),
              }}
              name="quantity"
              defaultValue={item.quantity}
              min={0.001}
              step={1}
              decimals={3}
              locale={localeTag(locale)}
              suffix={sayWork(WORK_WORDS.unit[item.unit], locale)}
            />
          </div>
        }
        onSave={onSave}
      />
    </div>
  );
}
