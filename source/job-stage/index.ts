import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import type { JobListStage } from "@sharadox/platform-web-library/job-list-page/type";

/**
 * The stages the job list shows, one at a time, in the order of a job's life: the open jobs first (what is being
 * worked on, the page's first view), then each stage on its own. The ones that aren't open jobs need `job:read` (an
 * account with only `open-job:read`, the workshop's, chooses among the open ones).
 *
 * @example
 * JOB_LIST_STAGES.find((stage) => stage.key === "quoted")!.states; // ["quoted"]
 */
export const JOB_LIST_STAGES: readonly JobListStage[] = [
  {
    key: "open",
    label: JOB_WORDS.stage.open,
    description: JOB_WORDS.stage.openText,
    states: ["accepted", "booked", "in-progress", "delivered"],
    open: true,
  },
  {
    key: "draft",
    label: JOB_WORDS.section.draft,
    description: JOB_WORDS.stage.draftText,
    states: ["draft"],
    open: false,
  },
  {
    key: "quoted",
    label: JOB_WORDS.section.quoted,
    description: JOB_WORDS.stage.quotedText,
    states: ["quoted"],
    open: false,
  },
  {
    key: "accepted-booked",
    label: JOB_WORDS.section.acceptedBooked,
    description: JOB_WORDS.stage.acceptedBookedText,
    states: ["accepted", "booked"],
    open: true,
  },
  {
    key: "in-progress",
    label: JOB_WORDS.section.inProgress,
    description: JOB_WORDS.stage.inProgressText,
    states: ["in-progress"],
    open: true,
  },
  {
    key: "delivered",
    label: JOB_WORDS.section.delivered,
    description: JOB_WORDS.stage.deliveredText,
    states: ["delivered"],
    open: true,
  },
  {
    key: "closed",
    label: JOB_WORDS.section.closed,
    description: JOB_WORDS.stage.closedText,
    states: ["closed"],
    open: false,
  },
  {
    key: "canceled",
    label: JOB_WORDS.section.canceled,
    description: JOB_WORDS.stage.canceledText,
    states: ["canceled"],
    open: false,
  },
];
