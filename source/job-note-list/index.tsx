"use client";
import { use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { PendingMark } from "@sharadox/interface-web-library/pending-mark";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { writeDay } from "@sharadox/work-web-library/work-words";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobNoteListProperties } from "@sharadox/platform-web-library/job-note-list/type";

/**
 * A job's notes, the newest last, each with its day; and Add Note for an account that may (`job-note-add`: staff, and
 * the workshop on a job it works on): the note shows at once, marked as saving, says Note Added once saved (the page
 * read again), or goes back to the form with the refusal in words.
 *
 * @example
 * <JobNoteList locale="en" perform={perform} job={job} mayAdd={mayAdd} />
 */
export function JobNoteList({ locale, perform, job: jobPromise, mayAdd }: JobNoteListProperties) {
  const job = use(jobPromise);
  const may = use(mayAdd);
  const run = useJobAction(locale);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  // A note saved stays shown until the job read again holds it (a new `job`), never a moment of "No notes yet".
  const [saved, setSaved] = useState<{ text: string; on: typeof job } | null>(null);
  const kept = saved?.on === job ? saved.text : null;
  const words = JOB_WORDS.note;
  const save = async () => {
    const typed = text.trim();
    if (!typed) return;
    setSaving(typed);
    setOpen(false);
    const done = await run(() => perform("job-note-add", { jobId: job.id, text: typed }), say(words.added, locale));
    setSaving(null);
    if (done) {
      setSaved({ text: typed, on: job });
      setText("");
    } else setOpen(true);
  };
  return (
    <Card title={say(words.notes, locale)}>
      <div className={styles.notes}>
        {job.notes.length === 0 && !saving && !kept ? (
          <p className={styles.meta}>{say(words.none, locale)}</p>
        ) : (
          <ul className={styles.list}>
            {job.notes.map((note) => (
              <li key={note.id} className={styles.note}>
                <p>{note.text}</p>
                <span className={styles.meta}>
                  {writeDay(new Date(note.createdAt).toISOString().slice(0, 10), locale)}
                </span>
              </li>
            ))}
            {kept && (
              <li className={styles.note}>
                <p>{kept}</p>
              </li>
            )}
            {saving && (
              <li className={styles.note}>
                <p>{saving}</p>
                <span className={styles.meta}>
                  <PendingMark label={say(JOB_WORDS.common.saving, locale)} />
                </span>
              </li>
            )}
          </ul>
        )}
        {may && !open && (
          <div className={styles.buttons}>
            <Button look="secondary" icon="plus" disabled={saving !== null} onClick={() => setOpen(true)}>
              {say(words.add, locale)}
            </Button>
          </div>
        )}
        {open && (
          <>
            <TextArea
              label={say(words.note, locale)}
              value={text}
              maxLength={10_000}
              onChange={(event) => setText(event.target.value)}
            />
            <div className={styles.buttons}>
              <Button look="secondary" onClick={() => setOpen(false)}>
                {say(JOB_WORDS.common.cancel, locale)}
              </Button>
              <Button look="primary" onClick={() => void save()}>
                {say(JOB_WORDS.common.save, locale)}
              </Button>
            </div>
          </>
        )}
      </div>
    </Card>
  );
}
