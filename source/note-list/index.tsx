import { PendingMark } from "@sharadox/interface-web-library/pending-mark";
import { writeDay } from "@sharadox/work-web-library/work-words";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { NoteListProperties } from "@sharadox/platform-web-library/note-list/type";

/**
 * Notes, oldest first, each with who wrote it and the day ("Ana Teixeira · 4 January 2027", the day alone when a
 * system job wrote it), and the one being saved last with a loader: a job's notes, a task's.
 *
 * @example
 * <NoteList locale="en" notes={[{ id, text: "Use the blue thread.", createdAt, author: "Ana Teixeira" }]} />
 */
export function NoteList({ locale, notes, saving = null, label, className }: NoteListProperties) {
  return (
    <ul className={[styles.list, className].filter(Boolean).join(" ")} {...(label ? { "aria-label": label } : {})}>
      {notes.map((note) => (
        <li key={note.id} className={styles.note}>
          <p>{note.text}</p>
          <span className={styles.meta}>
            {[note.author, writeDay(new Date(note.createdAt).toISOString().slice(0, 10), locale)]
              .filter(Boolean)
              .join(" · ")}
          </span>
        </li>
      ))}
      {saving && (
        <li className={styles.note}>
          <p>{saving}</p>
          <span className={styles.meta}>
            <PendingMark label={say(JOB_WORDS.common.saving, locale)} />
          </span>
        </li>
      )}
    </ul>
  );
}
