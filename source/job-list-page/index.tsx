import { Suspense } from "react";
import { JobAdd, JobAddFallback } from "@sharadox/platform-web-library/job-add";
import { JobListFilter } from "@sharadox/platform-web-library/job-list-filter";
import { JobListSection, JobListSectionFallback } from "@sharadox/platform-web-library/job-list-section";
import { quiet, readJobStatesPage, readPartyNames } from "@sharadox/platform-web-library/job-read";
import { JobListStageSelect } from "@sharadox/platform-web-library/job-list-stage";
import { JOB_LIST_STAGES } from "@sharadox/platform-web-library/job-stage";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { JobListPageProperties } from "@sharadox/platform-web-library/job-list-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

export { JOB_LIST_STAGES };

/**
 * The Jobs area's page (`/<locale>/job`): one table of jobs, the open ones first (accepted, booked, in progress or
 * delivered), with a stage select (`?stage=`: Drafts, Quoted, Accepted and Booked, In Progress, Delivered, Closed,
 * Canceled; only the open stages for an account that reads only open jobs, `open-job:read`), the search by number,
 * title or client, the deadline and priority filters, Compact Rows (remembered on this browser), and Add Job (choose
 * the client, then the new job opens). The table is paged (the next page as its end nears), sorts by deadline or
 * priority, stacks each job as a card on phones, and each job leads to its page. Its stage reads in its own
 * `Suspense`, its table's skeleton meanwhile. Reads `job-list`, `party-read`, `party-list`; performs `job-create`.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/job/page.tsx
 * const { stage } = await searchParams;
 * return <JobListPage screen={createPlatformScreen({ server, registry, access, locale, perform })} stage={stage} />;
 */
export function JobListPage({ screen, stage: asked }: JobListPageProperties) {
  const { locale, perform } = screen;
  const mayAll = quiet(screen.may("job", "read"));
  const stage = JOB_LIST_STAGES.find((one) => one.key === asked) ?? JOB_LIST_STAGES[0]!;
  const stages = mayAll.then((may) => JOB_LIST_STAGES.filter((one) => may || one.open));
  // An open stage asks for its own states only: an open job's state is what `open-job:read` lets through.
  const first = quiet(
    stage.open
      ? readJobStatesPage(screen.read, stage.states)
      : mayAll.then((may) =>
          may ? readJobStatesPage(screen.read, stage.states) : Promise.reject(new Error("authorization")),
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
  return (
    <>
      <PageFollower />
      <JobListFilter
        locale={locale}
        perform={perform}
        stage={<JobListStageSelect locale={locale} value={stage.key} stages={stages} />}
        add={
          <Suspense fallback={<JobAddFallback locale={locale} />}>
            <JobAdd locale={locale} perform={perform} allowed={screen.may("job", "create")} />
          </Suspense>
        }
      >
        <PlatformSection
          key={stage.key}
          id="jobs"
          title={say(stage.label, locale)}
          description={say(stage.description, locale)}
          loading={say(PLATFORM_WORDS.common.loading, locale)}
          unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
          fallback={<JobListSectionFallback locale={locale} showState={stage.states.length > 1} />}
        >
          <JobListSection locale={locale} perform={perform} states={stage.states} first={first} names={names} />
        </PlatformSection>
      </JobListFilter>
    </>
  );
}
