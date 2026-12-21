import Link from "next/link";
import { Card } from "@sharadox/interface-web-library/card";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { STATE_TONES, WORK_WORDS, writeDay } from "@sharadox/work-web-library/work-words";
import { BlockerList } from "@sharadox/platform-web-library/blocker-list";
import { FEED_WORDS } from "@sharadox/platform-web-library/feed-words";
import { MaterialLocation } from "@sharadox/platform-web-library/material-location";
import styles from "./index.module.scss";
import type { TaskCardProperties } from "@sharadox/platform-web-library/task-card/type";

/**
 * One task as a card: its task type, state, urgency, deadline and priority, its job (a link when given), client and
 * item with its photo, what it waits for in words (for staff or the client), the materials it needs with where they
 * are, and its buttons centered on the card's height (under the rest on a narrow card, such as a phone's). It draws what it is given and holds no state, so the feed, an
 * item's page, the scanner and a client's page each give it their own buttons.
 *
 * @example
 * <TaskCard locale="en" id={task.id} name="Upholstery" state="ready" job={{ number: "LPD-2027-0012", href }} actions={<Button>Start</Button>} />
 */
export function TaskCard({
  locale,
  id,
  name,
  state,
  headingLevel = 3,
  job,
  client,
  item,
  photo,
  deadline,
  urgent,
  priority,
  audience = "staff",
  blockers = [],
  materials = [],
  actions,
  children,
}: TaskCardProperties) {
  const Heading = `h${headingLevel}` as const;
  const headingId = `task-${id}`;
  return (
    <article className={styles.task} aria-labelledby={headingId}>
      <Card>
        <div className={styles.layout}>
          {photo && <div className={styles.photo}>{photo}</div>}
          <div className={styles.body}>
            <Heading id={headingId} className={styles.name}>
              {name}
            </Heading>
            <div className={styles.line}>
              <StatusBadge tone={STATE_TONES.task[state]}>{WORK_WORDS.taskState[state][locale]}</StatusBadge>
              {urgent && <StatusBadge tone="danger">{WORK_WORDS.feed.urgent[locale]}</StatusBadge>}
              {deadline && (
                <span className={styles.soft}>
                  {WORK_WORDS.feed.due[locale]} {writeDay(deadline, locale)}
                </span>
              )}
              {priority ? (
                <span className={styles.soft}>
                  {FEED_WORDS.task.priority[locale]} {priority > 0 ? priority : `−${-priority}`}
                </span>
              ) : null}
            </div>
            {(job || client || item) && (
              <div className={styles.line}>
                {job &&
                  (job.href ? (
                    <Link className={styles.job} href={job.href}>
                      {job.number}
                    </Link>
                  ) : (
                    <span className={styles.job}>{job.number}</span>
                  ))}
                {client && <span className={styles.soft}>{client}</span>}
                {item && <span className={styles.item}>{item}</span>}
              </div>
            )}
            <BlockerList locale={locale} audience={audience} blockers={blockers} />
            {materials.length > 0 && (
              <div role="group" aria-label={FEED_WORDS.task.materials[locale]} className={styles.materials}>
                {materials.map((material, index) => (
                  <MaterialLocation key={`${material.name}-${index}`} locale={locale} {...material} />
                ))}
              </div>
            )}
            {children}
          </div>
          {actions && <div className={styles.actions}>{actions}</div>}
        </div>
      </Card>
    </article>
  );
}
