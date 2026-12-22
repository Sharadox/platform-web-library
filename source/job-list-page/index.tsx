import { Suspense } from "react";
import { JobAdd, JobAddFallback } from "@sharadox/platform-web-library/job-add";
import { JobListFilter } from "@sharadox/platform-web-library/job-list-filter";
import { JobListSection, JobListSectionFallback } from "@sharadox/platform-web-library/job-list-section";
import { readJobStatesPage, readPartyNames } from "@sharadox/platform-web-library/job-read";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { JobListGroup, JobListPageProperties } from "@sharadox/platform-web-library/job-list-page/type";
import type { PlatformText } from "@sharadox/platform-web-library/platform-words/type";

/** The job list's sections, in the order of a job's life. */
export const JOB_LIST_GROUPS: readonly JobListGroup[] = [
  { key: "draft", label: JOB_WORDS.section.draft, states: ["draft"] },
  { key: "quoted", label: JOB_WORDS.section.quoted, states: ["quoted"] },
  { key: "accepted-booked", label: JOB_WORDS.section.acceptedBooked, states: ["accepted", "booked"] },
  { key: "in-progress", label: JOB_WORDS.section.inProgress, states: ["in-progress"] },
  { key: "delivered", label: JOB_WORDS.section.delivered, states: ["delivered"] },
  { key: "closed", label: JOB_WORDS.section.closed, states: ["closed"] },
  { key: "canceled", label: JOB_WORDS.section.canceled, states: ["canceled"] },
];

/**
 * The job list's sections for the area's side menu (`platformAreas({ sections: { job: … } })`), each label in both
 * languages.
 */
export const JOB_LIST_SECTIONS: readonly { key: string; label: PlatformText }[] = JOB_LIST_GROUPS.map(
  ({ key, label }) => ({ key, label }),
);

/**
 * The Jobs area's page (`/<locale>/job`): the search by number, title or client and the filters, Add Job (choose the
 * client, then the new job opens), and one section per stage (Drafts, Quoted, Accepted and Booked, In Progress,
 * Delivered, Closed, Canceled), each a paged table of its jobs read through `job-list`, with their clients' names
 * (`party-read`). Each section reads in its own `Suspense`, its table's skeleton meanwhile. Reads `job-list`,
 * `party-read`, `party-list`; performs `job-create`.
 *
 * @example
 * // src/app/[locale]/(platform)/job/page.tsx
 * return <JobListPage screen={createPlatformScreen({ server, registry, access, locale, perform })} />;
 */
export function JobListPage({ screen }: JobListPageProperties) {
  const { locale, perform } = screen;
  return (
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
        const first = readJobStatesPage(screen.read, group.states);
        const names = first
          .then((page) =>
            readPartyNames(
              screen.read,
              page.items.map((job) => job.clientPartyId),
            ),
          )
          .catch(() => ({}));
        return (
          <PlatformSection
            key={group.key}
            id={group.key}
            title={say(group.label, locale)}
            loading={say(PLATFORM_WORDS.common.loading, locale)}
            unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
            fallback={<JobListSectionFallback locale={locale} showState={group.states.length > 1} />}
          >
            <JobListSection locale={locale} perform={perform} states={group.states} first={first} names={names} />
          </PlatformSection>
        );
      })}
    </JobListFilter>
  );
}
