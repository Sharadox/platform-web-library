"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { TextArea } from "@sharadox/interface-web-library/text-area";
import { useJobAction } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobNoteDialogProperties } from "@sharadox/platform-web-library/job-note-dialog/type";

/**
 * Add Note in a dialog of its own (More Actions on a job's page), wherever the person is on the page: the note typed,
 * then Save (`job-note-add`, Note Added once done and the page read again in place; the dialog stays open with the
 * text kept when refused) or Cancel. An empty note saves nothing.
 *
 * @example
 * <JobNoteDialog locale="en" perform={perform} jobId={job.id} open={open} onClose={() => setOpen(false)} />
 */
export function JobNoteDialog({ locale, perform, jobId, open, onClose }: JobNoteDialogProperties) {
  const run = useJobAction(locale);
  const [text, setText] = useState("");
  const [pending, setPending] = useState(false);
  const words = JOB_WORDS.note;
  const save = async () => {
    const typed = text.trim();
    if (!typed) return;
    setPending(true);
    const done = await run(() => perform("job-note-add", { jobId, text: typed }), say(words.added, locale));
    setPending(false);
    if (!done) return;
    setText("");
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={say(words.add, locale)}
      closeLabel={say(JOB_WORDS.common.close, locale)}
    >
      <div className={styles.form}>
        <TextArea
          label={say(words.note, locale)}
          value={text}
          maxLength={10_000}
          onChange={(event) => setText(event.target.value)}
        />
        <div className={styles.buttons}>
          <Button look="secondary" onClick={onClose}>
            {say(JOB_WORDS.common.cancel, locale)}
          </Button>
          <Button
            look="primary"
            pending={pending}
            pendingLabel={say(JOB_WORDS.common.saving, locale)}
            onClick={() => void save()}
          >
            {say(JOB_WORDS.common.save, locale)}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}
