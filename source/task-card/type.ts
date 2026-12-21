import type { ReactNode } from "react";
import type { TaskState } from "@sharadox/work-web-library/task-state/type";
import type { BlockerAudience, BlockerLine } from "@sharadox/platform-web-library/blocker-list/type";
import type { MaterialLocationProperties } from "@sharadox/platform-web-library/material-location/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface TaskCardProperties {
  locale: PlatformLocale;
  /** The task's id: its heading's id is `task-<id>`, naming the card. */
  id: string;
  /** Its task type's name in the locale ("Upholstery"). */
  name: string;
  state: TaskState;
  /** Its heading's level, so it fits the page's outline: 3 unless told. */
  headingLevel?: 2 | 3 | 4;
  /** Its job's number, and the job's page when the reader may open it. */
  job?: { number: string; href?: string | null } | null;
  /** The client's name. */
  client?: string | null;
  /** The item's description, for an item's task. */
  item?: string | null;
  /** The item's photo, drawn by the caller (`next/image`). */
  photo?: ReactNode;
  /** D, its effective deadline (`yyyy-mm-dd`). */
  deadline?: string | null;
  /** Within the deadline window (or overdue). */
  urgent?: boolean;
  /** P, shown when not 0. */
  priority?: number | null;
  /** Who reads its blockers: staff unless told. */
  audience?: BlockerAudience;
  blockers?: readonly BlockerLine[];
  /** The materials it needs, each with where it is. */
  materials?: readonly Omit<MaterialLocationProperties, "locale">[];
  /** Its buttons (Start, Finish…), centered on the card's height. */
  actions?: ReactNode;
  /** Anything more under its details. */
  children?: ReactNode;
}
