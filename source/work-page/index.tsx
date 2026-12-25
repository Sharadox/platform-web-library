import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { readWorkEntries } from "@sharadox/platform-web-library/work-entry-read";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { sectionTitle, WORK_AREA_WORDS, WORK_SECTIONS } from "@sharadox/platform-web-library/work-area-words";
import { WorkEntryList } from "@sharadox/platform-web-library/work-entry-list";
import type { WorkEntries } from "@sharadox/platform-web-library/work-entry-write/type";
import type { WorkPageProperties } from "@sharadox/platform-web-library/work-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/**
 * The client's Your Work (`/<locale>/work`), for the site's route: To Do (quotations to answer, payments due, approvals
 * and visit times waiting), Active Jobs, Past Jobs and Quotations, each a list of cards opening the thing's page. Every read goes
 * through the registry's `own-work` operations, which narrow it to the account's Parties: `job-list`,
 * `quotation-list`, `payment-request-list`, `appointment-client-list` (a visit with times offered waits in To Do for
 * the client's choice) and, for each open job, `approval-list` of the sent ones. An account with
 * no linked Party gets empty lists, which say what brings something there and to ask for the account to be linked.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/work/page.tsx
 * <WorkPage screen={screen} />
 */
export function WorkPage({ screen }: WorkPageProperties) {
  const { locale } = screen;
  const entries = readWorkEntries(screen);
  const words = {
    loading: say(PLATFORM_WORDS.common.loading, locale),
    unavailable: say(PLATFORM_WORDS.common.unavailable, locale),
  };
  const empty = WORK_AREA_WORDS.empty;
  const description = WORK_AREA_WORDS.description;
  const sections: { key: string; list: keyof WorkEntries; text: string; empty: { title: string; text: string } }[] = [
    {
      key: "to-do",
      list: "toDo",
      text: say(description.toDo, locale),
      empty: { title: say(empty.toDo, locale), text: say(empty.toDoText, locale) },
    },
    {
      key: "active",
      list: "active",
      text: say(description.active, locale),
      empty: { title: say(empty.active, locale), text: say(empty.activeText, locale) },
    },
    {
      key: "past",
      list: "past",
      text: say(description.past, locale),
      empty: { title: say(empty.past, locale), text: say(empty.pastText, locale) },
    },
    {
      key: "quotation",
      list: "quotations",
      text: say(description.quotation, locale),
      empty: { title: say(empty.quotation, locale), text: say(empty.quotationText, locale) },
    },
  ];
  return (
    <>
      <PageFollower />
      {sections.map((section) => {
        const title = sectionTitle(WORK_SECTIONS, section.key, locale);
        return (
          <PlatformSection key={section.key} id={section.key} title={title} description={section.text} {...words}>
            <WorkEntryList
              locale={locale}
              label={title}
              entries={entries.then((all) => all[section.list])}
              empty={section.empty}
            />
          </PlatformSection>
        );
      })}
    </>
  );
}
