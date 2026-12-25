import { Suspense } from "react";
import { JobAdd, JobAddFallback } from "@sharadox/platform-web-library/job-add";
import { JobListFilter } from "@sharadox/platform-web-library/job-list-filter";
import { JobListSection, JobListSectionFallback } from "@sharadox/platform-web-library/job-list-section";
import { quiet, readJobStatesPage, readPartyNames } from "@sharadox/platform-web-library/job-read";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { JobListGroup, JobListPageProperties } from "@sharadox/platform-web-library/job-list-page/type";
import type { JobPageSection } from "@sharadox/platform-web-library/job-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** The job list's sections, in the order of a job's life. */
export const JOB_LIST_GROUPS: readonly JobListGroup[] = [
  { key: "draft", label: JOB_WORDS.section.draft, text: JOB_WORDS.sectionText.draft, states: ["draft"], open: false },
  {
    key: "quoted",
    label: JOB_WORDS.section.quoted,
    text: JOB_WORDS.sectionText.quoted,
    states: ["quoted"],
    open: false,
  },
  {
    key: "accepted-booked",
    label: JOB_WORDS.section.acceptedBooked,
    text: JOB_WORDS.sectionText.acceptedBooked,
    states: ["accepted", "booked"],
    open: true,
  },
  {
    key: "in-progress",
    label: JOB_WORDS.section.inProgress,
    text: JOB_WORDS.sectionText.inProgress,
    states: ["in-progress"],
    open: true,
  },
  {
    key: "delivered",
    label: JOB_WORDS.section.delivered,
    text: JOB_WORDS.sectionText.delivered,
    states: ["delivered"],
    open: true,
  },
  {
    key: "closed",
    label: JOB_WORDS.section.closed,
    text: JOB_WORDS.sectionText.closed,
    states: ["closed"],
    open: false,
  },
  {
    key: "canceled",
    label: JOB_WORDS.section.canceled,
    text: JOB_WORDS.sectionText.canceled,
    states: ["canceled"],
    open: false,
  },
];

/**
 * The job list's sections for the area's side menu (`platformAreas({ sections: { job: … } })`), each label in both
 * languages; the sections that aren't open jobs need `job:read` (an account with only `open-job:read`, the
 * workshop's, sees the open ones).
 */
export const JOB_LIST_SECTIONS: readonly JobPageSection[] = JOB_LIST_GROUPS.map(({ key, label, text, open }) => ({
  key,
  label,
  text,
  ...(open ? {} : { requires: { action: "job", way: "read" as const } }),
}));

/**
 * The Jobs area's page (`/<locale>/job`): the search by number, title or client and the filters, Add Job (choose the
 * client, then the new job opens), and one section per stage (Drafts, Quoted, Accepted and Booked, In Progress,
 * Delivered, Closed, Canceled; only the open ones, Accepted and Booked to Delivered, for an account that reads only
 * open jobs, `open-job:read`), each a paged table of its jobs read through `job-list`, with their clients' names
 * (`party-read`). Each section reads in its own `Suspense`, its table's skeleton meanwhile. Reads `job-list`,
 * `party-read`, `party-list`; performs `job-create`.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/job/page.tsx
 * return <JobListPage screen={createPlatformScreen({ server, registry, access, locale, perform })} />;
 */
export function JobListPage({ screen }: JobListPageProperties) {
  const { locale, perform } = screen;
  const mayAll = quiet(screen.may("job", "read"));
  return (
    <>
      <PageFollower />
      <JobListFilter
        locale={locale}
        perform={perform}
        add={
          <Suspense fallback={<JobAddFallback locale={locale} />}>
            <JobAdd locale={locale} perform={perform} allowed={screen.may("job", "create")} />
          </Suspense>
        }
      >
        {JOB_LIST_GROUPS.map((group) => {
          // Each section asks for its own states only: an open job's state is what `open-job:read` lets through.
          const first = quiet(
            group.open
              ? readJobStatesPage(screen.read, group.states)
              : mayAll.then((may) =>
                  may ? readJobStatesPage(screen.read, group.states) : { items: [], nextCursor: null },
                ),
          );
          const names = first
            .then((page) =>
              readPartyNames(
                screen.read,
                page.items.map((job) => job.clientPartyId),
              ),
            )
            .catch(() => ({}));
          const section = (
            <PlatformSection
              key={group.key}
              id={group.key}
              title={say(group.label, locale)}
              description={say(group.text, locale)}
              loading={say(PLATFORM_WORDS.common.loading, locale)}
              unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
              fallback={<JobListSectionFallback locale={locale} showState={group.states.length > 1} />}
            >
              <JobListSection locale={locale} perform={perform} states={group.states} first={first} names={names} />
            </PlatformSection>
          );
          return group.open ? (
            section
          ) : (
            <MayShow key={group.key} allowed={mayAll} loading={say(PLATFORM_WORDS.common.loading, locale)}>
              {section}
            </MayShow>
          );
        })}
      </JobListFilter>
    </>
  );
}
