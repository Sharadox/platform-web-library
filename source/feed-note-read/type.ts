import type { NoteEntry } from "@sharadox/platform-web-library/note-list/type";

/** A task's note as `task-note-list` gives it. */
export type TaskNote = NoteEntry & { taskId: string };

/** Each feed task's notes with their authors, by task id; a task without any is left out. */
export type FeedNotes = Readonly<Record<string, readonly TaskNote[]>>;
