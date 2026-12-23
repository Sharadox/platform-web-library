"use client";
import { Suspense, use } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { isFileAddress } from "@sharadox/file-web-library/file-address";
import { FileLink } from "@sharadox/file-web-library/file-link";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { WorkEntryListProperties } from "@sharadox/platform-web-library/work-entry-list/type";

/** The list once its entries are in. */
function LoadedList({ locale, entries, label, empty }: WorkEntryListProperties) {
  const shown = use(entries);
  if (shown.length === 0)
    return (
      <Card>
        <EmptyState title={empty.title} description={empty.text} headingLevel={3} compact />
      </Card>
    );
  return (
    <ul className={styles.list} aria-label={label}>
      {shown.map((entry) => (
        <li key={entry.key} className={styles.entry}>
          <Card>
            <div className={styles.layout}>
              <div className={styles.body}>
                <h3 className={styles.title}>{entry.title}</h3>
                {entry.state && <StatusBadge tone={entry.state.tone}>{entry.state.text}</StatusBadge>}
                {entry.details?.map((detail) => (
                  <p key={detail} className={styles.detail}>
                    {detail}
                  </p>
                ))}
                {entry.amount !== undefined && <p className={styles.amount}>{entry.amount}</p>}
              </div>
              {entry.href && (
                <Button
                  href={entry.href}
                  look={entry.primary ? "primary" : "secondary"}
                  {...(isFileAddress(entry.href) ? { link: FileLink } : {})}
                >
                  {entry.action ?? say(WORK_AREA_WORDS.entry.open, locale)}
                </Button>
              )}
            </div>
          </Card>
        </li>
      ))}
    </ul>
  );
}

/**
 * The client's things as cards, one each (a job, a quotation, a payment to make, an approval, a document): its title,
 * its state in the client's words, a line or two, its amount, and its button (Open, or what to do: Pay, Review),
 * centered on the card's height, or under the rest when the card is narrow. An empty list says what will bring something here. While on its way, a card's
 * skeleton.
 *
 * @example
 * <WorkEntryList locale="en" label="To Do" entries={toDo} empty={{ title: "Nothing to Do", text: "…" }} />
 */
export function WorkEntryList(properties: WorkEntryListProperties) {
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
