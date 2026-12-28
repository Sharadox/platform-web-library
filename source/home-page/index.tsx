import { formatMoney } from "@sharadox/money-web-library/money-format";
import { sumMoney } from "@sharadox/money-web-library/money-sum";
import { localeTag } from "@sharadox/work-web-library/work-words";
import { FeedBoard, FeedBoardFallback } from "@sharadox/platform-web-library/feed-board";
import { readFeedClientNames } from "@sharadox/platform-web-library/feed-client-read";
import { operationFeedInput } from "@sharadox/platform-web-library/feed-filter-apply";
import { readFeedFilter } from "@sharadox/platform-web-library/feed-filter-read";
import { readFeedMaterials } from "@sharadox/platform-web-library/feed-material-read";
import { readFeedNotes } from "@sharadox/platform-web-library/feed-note-read";
import { quiet } from "@sharadox/platform-web-library/job-read";
import { HOME_WORDS } from "@sharadox/platform-web-library/home-words";
import { HomeTileList } from "@sharadox/platform-web-library/home-tile-list";
import { MayShow } from "@sharadox/platform-web-library/may-show";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { readWorkEntries } from "@sharadox/platform-web-library/work-entry-read";
import { WorkEntryList } from "@sharadox/platform-web-library/work-entry-list";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import styles from "./index.module.scss";
import type { Page } from "@sharadox/interface-web-library/page/type";
import type { PaymentRequest } from "@sharadox/payment-web-library/payment/type";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import type { TimeEntry } from "@sharadox/work-web-library/time-entry/type";
import type { HomeTile } from "@sharadox/platform-web-library/home-tile-list/type";
import type { HomeGreeting, HomePageProperties } from "@sharadox/platform-web-library/home-page/type";
import type { PlatformFeed } from "@sharadox/platform-web-library/platform-feed-read/type";
import type { PlatformScreen } from "@sharadox/platform-web-library/platform-screen/type";
import { readReached } from "@sharadox/platform-web-library/reached-read";
import type { WorkEntries } from "@sharadox/platform-web-library/work-entry-write/type";

/** The most a list is read for a count: past it, the count reads "100+". */
const COUNTED = 100;
const DAY = 86_400_000;

/**
 * The part of the day on the company's clock: morning from 5 to 12, afternoon to 19, evening otherwise.
 *
 * @example
 * homeGreeting(new Date("2027-01-04T07:00:00Z"), "Europe/Lisbon"); // "morning"
 */
export function homeGreeting(now: Date, timeZone: string): HomeGreeting {
  const hour = Number(new Intl.DateTimeFormat("en-GB", { hour: "numeric", hourCycle: "h23", timeZone }).format(now));
  if (hour >= 5 && hour < 12) return "morning";
  if (hour >= 12 && hour < 19) return "afternoon";
  return "evening";
}

/*
 * What a part the account can't see holds instead of its read, never asked: the server sends a hidden part's promises
 * too (its children are drawn before the browser knows it is hidden), so a refusal there would be an error logged on
 * every visit. Each one settles at once, so the page's response ends.
 */
const NO_PAGE: Page<never> = { items: [], nextCursor: null };
const NO_FEED: PlatformFeed = {
  feed: { now: [], next: [], onHold: [], assignedToOthers: [] },
  names: { taskTypes: {}, items: {} },
};
const NO_WORK: WorkEntries = { toDo: [], active: [], past: [], quotations: [] };

/** How many a page holds, written ("12"; "100+" when there are more); null when it can't be read (or isn't asked). */
const countOf = (pages: readonly Promise<Page<unknown> | null>[]): Promise<string | null> =>
  Promise.all(pages).then(
    (found) => {
      if (found.some((page) => page === null)) return null;
      const read = found as Page<unknown>[];
      const count = read.reduce((sum, page) => sum + page.items.length, 0);
      return read.some((page) => page.nextCursor !== null) ? `${count}+` : String(count);
    },
    () => null,
  );

/** The tiles, each in the reader's language. */
function tiles(
  screen: PlatformScreen,
  list: readonly (Omit<HomeTile, "label" | "note"> & {
    label: keyof typeof HOME_WORDS.tile;
    note: keyof typeof HOME_WORDS.tile;
  })[],
): HomeTile[] {
  return list.map(({ label, note, ...tile }) => ({
    ...tile,
    label: say(HOME_WORDS.tile[label], screen.locale),
    note: say(HOME_WORDS.tile[note], screen.locale),
  }));
}

/**
 * Each Role's start (`/<locale>/home`), from what the account may do, each part only for whoever may see it and
 * each in its own `Suspense`: a greeting on the company's clock and today's date; for an administrator
 * (`staff-access:read`), the business at a glance (open jobs, what is owed, new leads, materials to order); for the
 * office (`job:read` or `lead:read`), what needs action (leads to answer, quotations waiting, payments overdue,
 * materials to order) and today's schedule (`appointment:read`); for the workshop (`assigned-task:write` without
 * `job:read`), its tasks with Start, Hold and Finish (the feed's `FeedBoard`); for a client (`own-work:read`, linked to a client Party: `linkedClient`), what to
 * do next, their jobs with their progress, and their documents (`readWorkEntries`). Every figure is read through the
 * registry with the session's Access (a refused one is left out): `job-list`, `payment-request-list`, `lead-list`,
 * `stock-item-list`, `appointment-list`, `task-visit-list`, the feed's reads, and Your Work's.
 *
 * @example
 * // src/app/[locale]/(platform)/home/page.tsx
 * return <HomePage screen={await readSignedInScreen(locale, `/${locale}/home`)} timeZone="Europe/Lisbon" />;
 */
export function HomePage({ screen, timeZone, now = new Date() }: HomePageProperties) {
  const { locale } = screen;
  const tag = localeTag(locale);
  const may = (action: string, way: "read" | "write") => screen.may(action, way);
  const admin = may("staff-access", "read");
  const office = Promise.all([may("job", "read"), may("lead", "read")]).then((ways) => ways.some(Boolean));
  const figures = Promise.all([admin, office]).then((ways) => ways.some(Boolean));
  // A figure is read only for a home that shows it, and only when the account may read it (never asked otherwise: a
  // figure it can't read is left out, null), refused ones quietly.
  const read = <Item,>(name: string, input: object) =>
    quiet(
      figures.then((shown) =>
        shown
          ? readReached<Page<Item> | null>(screen, name, { limit: COUNTED, ...input }, null)
          : (NO_PAGE as Page<Item>),
      ),
    );
  const workshop = Promise.all([may("assigned-task", "write"), may("job", "read")]).then(
    ([tasks, jobs]) => tasks && !jobs,
  );
  const loading = say(PLATFORM_WORDS.common.loading, locale);
  const section = (key: keyof typeof HOME_WORDS.section, id: string) => ({
    id,
    title: say(HOME_WORDS.section[key], locale),
    description: say(HOME_WORDS.description[key], locale),
    loading,
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  });

  const owedStates = ["sent", "overdue", "partly-paid"].map((state) =>
    read<PaymentRequest>("payment-request-list", { state }),
  );
  const owed = Promise.all(owedStates).then(
    (pages) => {
      if (pages.some((page) => page === null)) return null;
      const amounts = pages.flatMap((page) => page!.items.map((request) => request.owed));
      return formatMoney(sumMoney(amounts, amounts[0]?.currency ?? "EUR"), tag);
    },
    () => null,
  );
  const newLeads = countOf([read("lead-list", { state: "new" })]);
  const toOrder = countOf([read("stock-item-list", { belowMinimum: true })]);
  const glance = tiles(screen, [
    {
      key: "open-jobs",
      label: "openJobs",
      note: "openJobsNote",
      value: countOf(["accepted", "booked", "in-progress", "delivered"].map((state) => read("job-list", { state }))),
      href: `/${locale}/job`,
    },
    { key: "owed", label: "owed", note: "owedNote", value: owed, href: `/${locale}/finance` },
    { key: "new-leads", label: "newLeads", note: "newLeadsNote", value: newLeads, href: `/${locale}/lead` },
    { key: "to-order", label: "toOrder", note: "toOrderNote", value: toOrder, href: `/${locale}/stock` },
  ]);
  const action = tiles(screen, [
    { key: "leads", label: "leads", note: "leadsNote", value: newLeads, href: `/${locale}/lead` },
    {
      key: "quoted",
      label: "quoted",
      note: "quotedNote",
      value: countOf([read("job-list", { state: "quoted" })]),
      href: `/${locale}/job?stage=quoted`,
    },
    {
      key: "overdue",
      label: "overdue",
      note: "overdueNote",
      value: countOf([read("payment-request-list", { state: "overdue" })]),
      href: `/${locale}/finance`,
    },
    { key: "to-order", label: "toOrder", note: "toOrderNote", value: toOrder, href: `/${locale}/stock` },
  ]);

  // Today's visits on the company's clock, earliest first, named by their visit task.
  const today = new Intl.DateTimeFormat("en-CA", { timeZone }).format(now);
  const dayStart = new Date(`${today}T00:00:00.000Z`).getTime();
  const time = new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
  const schedule = Promise.all([may("appointment", "read"), office]).then((ways) => ways.every(Boolean));
  const visits = schedule.then((shown) => (shown ? readVisits() : []));
  function readVisits() {
    return Promise.all([
      screen
        .read<Page<Appointment>>("appointment-list", {
          from: new Date(dayStart - DAY).toISOString(),
          to: new Date(dayStart + 2 * DAY).toISOString(),
        })
        .then((page) => page.items),
      screen
        .read<Page<{ appointmentId: string | null; title: string }>>("task-visit-list", {})
        .then((page) =>
          Object.fromEntries(
            page.items.flatMap((task) => (task.appointmentId ? [[task.appointmentId, task.title]] : [])),
          ),
        )
        .catch((): Record<string, string> => ({})),
    ]).then(([appointments, titles]) =>
      appointments
        .filter(
          (visit) =>
            visit.state !== "canceled" &&
            new Intl.DateTimeFormat("en-CA", { timeZone }).format(new Date(visit.startsAt)) === today,
        )
        .toSorted((first, second) => new Date(first.startsAt).getTime() - new Date(second.startsAt).getTime())
        .map((visit) => ({
          key: visit.id,
          title: titles[visit.id] ?? say(HOME_WORDS.section.schedule, locale),
          details: [`${time.format(new Date(visit.startsAt))}–${time.format(new Date(visit.endsAt))}`],
          href: `/${locale}/schedule`,
        })),
    );
  }

  // The workshop's feed, as the feed page reads it with its default filter.
  const filter = readFeedFilter({});
  const feed = quiet(
    workshop.then((shown) =>
      shown ? screen.read<PlatformFeed>("feed-read", operationFeedInput(filter, locale)) : NO_FEED,
    ),
  );
  // A client's home: their own work, only for an account linked to a client Party (every account may read its own
  // work), never for staff who read every job (theirs is the office's).
  const client = Promise.all([may("own-work", "read"), may("job", "read"), screen.linkedClient()]).then(
    ([own, jobs, linked]) => own && !jobs && linked,
  );
  const entries = quiet(client.then((shown) => (shown ? readWorkEntries(screen) : NO_WORK)));
  // The running timer is the workshop's (`time-entry-running-read`): never asked for anyone else.
  const timer = workshop.then((shown) =>
    shown ? screen.read<TimeEntry | null>("time-entry-running-read", {}).catch(() => null) : null,
  );
  const greeting = homeGreeting(now, timeZone);
  const date = new Intl.DateTimeFormat(tag, {
    weekday: "long",
    day: "numeric",
    month: "long",
    year: "numeric",
    timeZone,
  }).format(now);
  return (
    <>
      <PageFollower />
      <header className={styles.header}>
        <h1 className={styles.title}>{say(HOME_WORDS.greeting[greeting], locale)}</h1>
        <p className={styles.date}>{date.charAt(0).toUpperCase() + date.slice(1)}</p>
        <p className={styles.intro}>{say(HOME_WORDS.intro.page, locale)}</p>
      </header>
      <MayShow allowed={admin} loading={loading}>
        <PlatformSection {...section("glance", "glance")}>
          <HomeTileList locale={locale} label={say(HOME_WORDS.section.glance, locale)} look="figure" tiles={glance} />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={office} loading={loading}>
        <PlatformSection {...section("action", "action")}>
          <HomeTileList locale={locale} label={say(HOME_WORDS.section.action, locale)} look="row" tiles={action} />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={schedule} loading={loading}>
        <PlatformSection {...section("schedule", "schedule")}>
          <WorkEntryList
            locale={locale}
            label={say(HOME_WORDS.section.schedule, locale)}
            entries={visits}
            empty={{ title: say(HOME_WORDS.empty.schedule, locale), text: say(HOME_WORDS.empty.scheduleText, locale) }}
          />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={workshop} loading={loading}>
        <PlatformSection {...section("task", "task")} fallback={<FeedBoardFallback locale={locale} feed={feed} />}>
          <FeedBoard
            locale={locale}
            perform={screen.perform}
            feed={feed}
            clients={readFeedClientNames(screen, feed)}
            materials={readFeedMaterials(screen, feed)}
            notes={readFeedNotes(screen, feed)}
            workTypes={Promise.resolve([])}
            people={Promise.resolve({})}
            timer={timer}
            mayTime={may("assigned-task", "write")}
            mayPutFirst={Promise.resolve(false)}
            mayNote={may("assigned-task", "write")}
            filter={filter}
            jobHref={`/${locale}/job/`}
            compact
          />
        </PlatformSection>
      </MayShow>
      <MayShow allowed={client} loading={loading}>
        <PlatformSection {...section("toDo", "to-do")}>
          <WorkEntryList
            locale={locale}
            label={say(HOME_WORDS.section.toDo, locale)}
            entries={quiet(entries.then((all) => all.toDo))}
            empty={{
              title: say(WORK_AREA_WORDS.empty.toDo, locale),
              text: say(WORK_AREA_WORDS.empty.toDoText, locale),
            }}
          />
        </PlatformSection>
        <PlatformSection {...section("job", "job")}>
          <WorkEntryList
            locale={locale}
            label={say(HOME_WORDS.section.job, locale)}
            entries={quiet(entries.then((all) => all.active))}
            empty={{
              title: say(WORK_AREA_WORDS.empty.active, locale),
              text: say(WORK_AREA_WORDS.empty.activeText, locale),
            }}
          />
        </PlatformSection>
        <PlatformSection {...section("document", "document")}>
          <WorkEntryList
            locale={locale}
            label={say(HOME_WORDS.section.document, locale)}
            entries={quiet(entries.then((all) => all.quotations))}
            empty={{
              title: say(WORK_AREA_WORDS.empty.quotation, locale),
              text: say(WORK_AREA_WORDS.empty.quotationText, locale),
            }}
          />
        </PlatformSection>
      </MayShow>
    </>
  );
}
