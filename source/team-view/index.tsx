"use client";
import { Suspense, use, useMemo } from "react";
import { TeamSection } from "@sharadox/schedule-web-library/team-section";
import type { CalendarResource } from "@sharadox/schedule-web-library/appointment-calendar/type";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { scheduleHandlers } from "@sharadox/platform-web-library/schedule-handler";
import type { TeamViewProperties } from "@sharadox/platform-web-library/team-view/type";

/** The section with the staff to choose members from. */
function View({
  locale,
  words,
  teams,
  perform,
  people,
}: Omit<TeamViewProperties, "resources"> & { people: readonly CalendarResource[] }) {
  const handlers = useMemo(() => scheduleHandlers(perform, locale), [perform, locale]);
  return (
    <TeamSection
      hideTitle
      locale={locale}
      teams={teams}
      people={people}
      teamLabel={configurationWord(words, "team")}
      onCreate={handlers.createTeam}
      onUpdate={handlers.updateTeam}
      onDelete={handlers.deleteTeam}
    />
  );
}

/** The section once the staff are in. */
function LoadedView({ resources, ...properties }: TeamViewProperties) {
  return <View {...properties} people={use(resources).people} />;
}

/**
 * The Schedule page's Teams: schedule-web-library's section (each team, named by the configuration, with its
 * members), Add Team, Edit (members ticked from the staff) and Delete, each through its operation.
 *
 * @example
 * <TeamView locale="en" words={screen.words} teams={teams} resources={resources} perform={screen.perform} />
 */
export function TeamView(properties: TeamViewProperties) {
  return (
    <Suspense fallback={<View {...properties} people={[]} />}>
      <LoadedView {...properties} />
    </Suspense>
  );
}
