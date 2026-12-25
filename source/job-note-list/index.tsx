"use client";
import { use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { NoteList } from "@sharadox/platform-web-library/note-list";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobNoteListProperties } from "@sharadox/platform-web-library/job-note-list/type";

/** No notes read with their authors: the job's own are shown. */
const UNSIGNED = Promise.resolve(null);

/**
 * A job's notes, the newest last, each with its author (given `notes`, from `job-note-list`) and its day; and Add Note for an account that may (`job-note-add`: staff, and
 * the workshop on a job it works on): the note shows at once, marked as saving, says Note Added once saved (the page
 * read again, the note shown until then), or goes back to the form with the refusal in words.
 *
 * @example
 * <JobNoteList locale="en" perform={perform} job={job} mayAdd={mayAdd} />
 */
export function JobNoteList({ locale, perform, job: jobPromise, notes: signed, mayAdd }: JobNoteListProperties) {
  const job = use(jobPromise);
  const notes =
    use(signed ?? UNSIGNED) ??
    job.notes.map((note) => ({ id: note.id, text: note.text, createdAt: note.createdAt, author: null }));
  const may = use(mayAdd);
  const run = useJobAction(locale);
  const [open, setOpen] = useState(false);
  const [text, setText] = useState("");
  const [saving, setSaving] = useState<string | null>(null);
  // A note saved stays shown until the job read again holds it (a new `job`), never a moment of "No notes yet".
  const [saved, setSaved] = useState<{ text: string; on: typeof job; at: Date } | null>(null);
  const shown =
    saved?.on === job ? [...notes, { id: "saved", text: saved.text, createdAt: saved.at, author: null }] : notes;
  const words = JOB_WORDS.note;
  const save = async () => {
    const typed = text.trim();
    if (!typed) return;
    setSaving(typed);
    setOpen(false);
    const done = await run(() => perform("job-note-add", { jobId: job.id, text: typed }), say(words.added, locale));
    setSaving(null);
    if (done) {
      setSaved({ text: typed, on: job, at: new Date() });
      setText("");
    } else setOpen(true);
  };
  return (
    <Card
      title={say(words.notes, locale)}
      description={say(words.notesText, locale)}
      {...(may && !open
        ? {
            action: (
              <Button look="secondary" icon="plus" disabled={saving !== null} onClick={() => setOpen(true)}>
                {say(words.add, locale)}
              </Button>
            ),
            actionPlace: "head" as const,
          }
        : {})}
    >
      <div className={styles.notes}>
        {shown.length === 0 && !saving ? (
          <p className={styles.meta}>{say(words.none, locale)}</p>
        ) : (
          <NoteList locale={locale} notes={shown} saving={saving} />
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
