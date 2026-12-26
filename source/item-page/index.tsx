import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { JobNoteList } from "@sharadox/platform-web-library/job-note-list";
import { ItemDetail } from "@sharadox/platform-web-library/item-detail";
import { ItemLabel } from "@sharadox/platform-web-library/item-label";
import { ItemPrice } from "@sharadox/platform-web-library/item-price";
import { readJobParts, readTaskExtras } from "@sharadox/platform-web-library/job-page";
import { JobReadRefusal, quiet } from "@sharadox/platform-web-library/job-read";
import { JobTaskList, JobTaskListFallback } from "@sharadox/platform-web-library/job-task-list";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import type { ReactNode } from "react";
import type { Item } from "@sharadox/work-web-library/item-select/type";
import type { ItemPageProperties } from "@sharadox/platform-web-library/item-page/type";
import type { JobPageSection } from "@sharadox/platform-web-library/job-page/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/** An item's page's sections, in order, with the way each needs. */
export const ITEM_SECTIONS: readonly JobPageSection[] = [
  { key: "details", label: JOB_WORDS.section.details, text: JOB_WORDS.sectionText.details },
  {
    key: "price",
    label: JOB_WORDS.section.price,
    text: JOB_WORDS.sectionText.price,
    requires: { action: "price", way: "read" },
  },
  { key: "tasks", label: JOB_WORDS.section.tasks, text: JOB_WORDS.sectionText.tasks },
  { key: "label", label: JOB_WORDS.section.label, text: JOB_WORDS.sectionText.label },
];

/** One section, its words from the item's words. */
function Section({
  locale,
  id,
  fallback,
  unavailable,
  children,
}: {
  locale: PlatformLocale;
  id: string;
  fallback?: ReactNode;
  unavailable?: string;
  children: ReactNode;
}) {
  return (
    <PlatformSection
      id={id}
      title={say(ITEM_SECTIONS.find((section) => section.key === id)!.label, locale)}
      description={say(ITEM_SECTIONS.find((section) => section.key === id)!.text, locale)}
      {...(id === "details" ? { hideTitle: true } : {})}
      loading={say(PLATFORM_WORDS.common.loading, locale)}
      unavailable={unavailable ?? say(PLATFORM_WORDS.common.unavailable, locale)}
      fallback={fallback ?? <Skeleton label={say(PLATFORM_WORDS.common.loading, locale)} shape="card" />}
    >
      {children}
    </PlatformSection>
  );
}

/**
 * One item's page (`/<locale>/job/<jobId>/item/<itemId>`): Details (its description, type, quantity and state, editable),
 * Price and Discounts (its line, unit price and discounts; only with `price:read`), Tasks (its tasks, Add Task, and
 * what each waits for, editable, and under each its materials, notes with their authors and Add Material) and Label
 * (its QR label, Print). Files and Photos aren't drawn here.
 *
 * Reads `job-read`, `party-read`, `item-read`, `task-list`, `feed-read`, `job-total-read`; performs
 * `item-update`, `item-price-set`, `item-price-reset`, `discount-create`, `discount-delete`, `task-create`,
 * `task-dependency-add`, `task-dependency-remove`, `task-material-add` (with `task-material-list`, `task-note-list`,
 * `stock-item-list`), and `job-note-add` (the job's notes with their authors, `job-note-list`, under the details).
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/job/[id]/item/[itemId]/page.tsx
 * return <ItemPage screen={screen} jobId={id} itemId={itemId} currency="EUR" siteAddress="https://platform.example.com" />;
 */
export function ItemPage({ screen, jobId: id, itemId, currency, siteAddress }: ItemPageProperties) {
  const { locale, perform, words } = screen;
  const { job, jobId, client, tasks, taskTypes, totals, jobNotes } = readJobParts(screen, id);
  const extras = readTaskExtras(
    screen,
    jobId.then(() => ({ itemId })),
  );
  // The piece only for an account that may read it (staff, or the workshop on an open job): otherwise the page shows
  // nothing and never asks, so no refusal is sent with it; its value is then never drawn.
  const seen = screen.mayRead?.("item-read") ?? Promise.resolve(true);
  const item = quiet(
    readAllowed(
      seen,
      () =>
        jobId.then(async (id) => {
          const found = await screen.read<Item>("item-read", { itemId });
          if (found.jobId !== id) throw new JobReadRefusal("item-read", "item-missing");
          return found;
        }),
      undefined as never,
    ),
  );
  const may = (action: string, way: "create" | "read" | "write") => quiet(screen.may(action, way));
  return (
    <MayShow allowed={seen} loading={say(PLATFORM_WORDS.common.loading, locale)}>
      <PageFollower />
      <Section locale={locale} id="details" unavailable={say(JOB_WORDS.item.notFound, locale)}>
        <ItemDetail
          locale={locale}
          perform={perform}
          job={job}
          item={item}
          tasks={tasks}
          words={words}
          mayWrite={may("item", "write")}
        />
        <JobNoteList
          locale={locale}
          perform={perform}
          job={job}
          notes={jobNotes}
          mayAdd={quiet(
            Promise.all([may("job", "write"), may("assigned-task", "write")]).then((ways) => ways.some(Boolean)),
          )}
        />
      </Section>
      <MayShow allowed={may("price", "read")} loading={say(PLATFORM_WORDS.common.loading, locale)}>
        <Section locale={locale} id="price">
          <ItemPrice
            locale={locale}
            perform={perform}
            currency={currency}
            item={item}
            totals={totals}
            mayWrite={may("price", "write")}
          />
        </Section>
      </MayShow>
      <Section locale={locale} id="tasks" fallback={<JobTaskListFallback locale={locale} />}>
        <JobTaskList
          locale={locale}
          perform={perform}
          jobId={jobId}
          itemId={itemId}
          tasks={tasks}
          taskTypes={taskTypes}
          mayCreate={may("task", "create")}
          mayWrite={may("task", "write")}
          dependencies
          {...extras}
        />
      </Section>
      <Section locale={locale} id="label">
        <ItemLabel
          locale={locale}
          job={job}
          item={item}
          // A work role may not read the client (`party-read` refused for its scope): the label goes without the surname.
          client={client.catch(() => null)}
          siteAddress={siteAddress}
        />
      </Section>
    </MayShow>
  );
}
