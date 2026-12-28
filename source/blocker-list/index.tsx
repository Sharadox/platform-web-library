import { classNames } from "@sharadox/web-library/class-name";
import { writeDay } from "@sharadox/work-web-library/work-words";
import { FEED_WORDS, fillText } from "@sharadox/platform-web-library/feed-words";
import styles from "./index.module.scss";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type {
  BlockerAudience,
  BlockerLine,
  BlockerListProperties,
} from "@sharadox/platform-web-library/blocker-list/type";

/**
 * What a blocker means, in words for its reader: "Waiting for Linen Fabric From the Supplier", "Waiting for Your
 * Approval" (the client), "Waiting for the Client's Approval" (staff), "Waiting for Sewing"…
 *
 * @example
 * describeBlocker({ kind: "approval" }, "client", "en"); // "Waiting for Your Approval"
 */
export function describeBlocker(
  { kind, subject, source = "supplier" }: BlockerLine,
  audience: BlockerAudience,
  locale: PlatformLocale,
): string {
  const words = FEED_WORDS.blocker;
  if (kind === "dependency" || kind === "material") {
    const pair = kind === "dependency" ? words.dependency[audience] : words.material[source];
    return subject ? fillText(pair.subject, locale, { subject }) : pair.plain[locale];
  }
  return words[kind][audience][locale];
}

/**
 * What a task waits for, one line each in words for staff or for the client, with the day each is expected when
 * known; the same reason shows once. Nothing at all when nothing blocks. Safe on the server and in the browser.
 *
 * @example
 * <BlockerList locale="en" audience="client" blockers={[{ kind: "material", subject: "Linen Fabric", expectedOn: "2027-01-04" }]} />
 */
export function BlockerList({ locale, audience, blockers, label, className }: BlockerListProperties) {
  const lines = new Map<string, { text: string; expected: string | null }>();
  for (const blocker of blockers) {
    const text = describeBlocker(blocker, audience, locale);
    const expected = blocker.expectedOn
      ? fillText(FEED_WORDS.blocker.expected, locale, { day: writeDay(blocker.expectedOn, locale) })
      : null;
    if (!lines.has(`${text}|${expected}`)) lines.set(`${text}|${expected}`, { text, expected });
  }
  if (lines.size === 0) return null;
  return (
    <ul className={classNames(styles.list, className)} aria-label={label ?? FEED_WORDS.blocker.list[locale]}>
      {[...lines].map(([key, line]) => (
        <li key={key} className={styles.line}>
          <span className={styles.text}>{line.text}</span>
          {line.expected && <span className={styles.expected}>{line.expected}</span>}
        </li>
      ))}
    </ul>
  );
}
