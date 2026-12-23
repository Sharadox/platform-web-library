"use client";
import { Suspense, use, useMemo } from "react";
import { AbsenceSection } from "@sharadox/schedule-web-library/absence-section";
import type { CalendarResource } from "@sharadox/schedule-web-library/appointment-calendar/type";
import { scheduleHandlers } from "@sharadox/platform-web-library/schedule-handler";
import type { AbsenceViewProperties } from "@sharadox/platform-web-library/absence-view/type";

/** The section with the staff to choose from. */
function View({
  locale,
  today,
  absences,
  perform,
  people,
}: Omit<AbsenceViewProperties, "resources"> & { people: readonly CalendarResource[] }) {
  const handlers = useMemo(() => scheduleHandlers(perform, locale), [perform, locale]);
  return (
    <AbsenceSection
      hideTitle
      locale={locale}
      absences={absences}
      people={people}
      today={today}
      onCreate={handlers.createAbsence}
      onUpdate={handlers.updateAbsence}
      onDelete={handlers.deleteAbsence}
    />
  );
}

/** The section once the staff are in. */
function LoadedView({ resources, ...properties }: AbsenceViewProperties) {
  return <View {...properties} people={use(resources).people} />;
}

/**
 * The Schedule page's Absences (holidays and leave): schedule-web-library's section, each person's days, Add Absence,
 * Edit and Delete, each through its operation.
 *
 * @example
 * <AbsenceView locale="en" today="2027-01-11" absences={absences} resources={resources} perform={screen.perform} />
 */
export function AbsenceView(properties: AbsenceViewProperties) {
  return (
    <Suspense fallback={<View {...properties} people={[]} />}>
      <LoadedView {...properties} />
    </Suspense>
  );
}
