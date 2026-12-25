import { classNames } from "@sharadox/web-library/class-name";
import { Button } from "@sharadox/interface-web-library/button";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { writeDay } from "@sharadox/work-web-library/work-words";
import { FEED_WORDS, fillText } from "@sharadox/platform-web-library/feed-words";
import styles from "./index.module.scss";
import type { StatusTone } from "@sharadox/interface-web-library/status-badge/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";
import type {
  MaterialArrival,
  MaterialLocationProperties,
} from "@sharadox/platform-web-library/material-location/type";

/** Each state's words and badge tone. */
const STATES: Record<MaterialArrival, { words: PlatformText; tone: StatusTone }> = {
  arrived: { words: FEED_WORDS.material.arrived, tone: "success" },
  "partly-arrived": { words: FEED_WORDS.material.partlyArrived, tone: "warning" },
  pending: { words: FEED_WORDS.material.pending, tone: "neutral" },
  "in-stock": { words: FEED_WORDS.material.inStock, tone: "success" },
  short: { words: FEED_WORDS.material.short, tone: "danger" },
};

/**
 * A material a task needs: its name and quantity, whether it arrived (or is in stock), when it is expected, its
 * warehouse and storage location code, and a "Show on Map of Shelves" link to the location's page. Safe on the server
 * and in the browser; the feed, an item's page and a client's page use it alike.
 *
 * @example
 * <MaterialLocation locale="en" name="Linen Fabric" quantity="6 m" state="arrived" warehouse="Workshop" code="F-03" href={storageLocationPath("en", labelCode)} />
 */
export function MaterialLocation({
  locale,
  name,
  quantity,
  state,
  expectedOn,
  warehouse,
  code,
  href,
  className,
}: MaterialLocationProperties) {
  const { words, tone } = STATES[state];
  const place = [warehouse, code].filter(Boolean).join(" · ");
  return (
    <div role="group" aria-label={name} className={classNames(styles.material, className)}>
      <div className={styles.what}>
        <span className={styles.name}>{name}</span>
        {quantity && <span className={styles.soft}>{quantity}</span>}
        <StatusBadge tone={tone}>{words[locale]}</StatusBadge>
        {expectedOn && (
          <span className={styles.soft}>
            {fillText(FEED_WORDS.material.expected, locale, { day: writeDay(expectedOn, locale) })}
          </span>
        )}
      </div>
      <div className={styles.where}>
        <span className={styles.place}>{place || FEED_WORDS.material.nowhere[locale]}</span>
        {href && (
          <Button look="secondary" href={href}>
            {FEED_WORDS.material.map[locale]}
          </Button>
        )}
      </div>
    </div>
  );
}
