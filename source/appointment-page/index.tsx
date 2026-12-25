import { AppointmentCard } from "@sharadox/platform-web-library/appointment-card";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { handleRejection } from "@sharadox/platform-web-library/rejection-handle";
import { readWorkAccess } from "@sharadox/platform-web-library/work-access-read";
import { WORK_AREA_WORDS } from "@sharadox/platform-web-library/work-area-words";
import { WorkSignInGate } from "@sharadox/platform-web-library/work-sign-in-gate";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";
import type { AppointmentPageProperties } from "@sharadox/platform-web-library/appointment-page/type";
import { PageFollower } from "@sharadox/platform-web-library/page-follower";

/**
 * A visit's page for its client (`/<locale>/appointment/<id>`, what the email offering times opens): the times offered,
 * to pick one (`appointment-read`, `appointment-slot-choose`, `own-work`), in a client `AppointmentCard`. The plan
 * wants it to work by the email's `?link=`; no operation reads a visit by its link yet, so a visitor without a session
 * is asked to sign in, then comes back here.
 * It follows what others change (`PageFollower`: read again on coming back to it, and every 30 seconds while seen).
 *
 * @example
 * // src/app/[locale]/(platform)/appointment/[id]/page.tsx
 * <AppointmentPage screen={screen} appointmentId={(await params).id} timeZone="Europe/Lisbon"
 *   durationMinutes={configuration.scheduling.slotMinutes} slotsOffered={3} signInHref={signInAddress(path)} />
 */
export function AppointmentPage({
  screen,
  appointmentId,
  timeZone,
  durationMinutes,
  slotsOffered,
  signInHref,
}: AppointmentPageProperties) {
  const { locale, perform } = screen;
  const appointment = handleRejection(screen.read<Appointment>("appointment-read", { appointmentId }));
  return (
    <>
      <PageFollower />
      <PlatformSection
        id="visit"
        title={say(WORK_AREA_WORDS.section.visit, locale)}
        description={null}
        hideTitle
        loading={say(PLATFORM_WORDS.common.loading, locale)}
        unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
      >
        <WorkSignInGate locale={locale} access={readWorkAccess(appointment)} signInHref={signInHref}>
          <AppointmentCard
            mode="client"
            locale={locale}
            timeZone={timeZone}
            appointmentId={appointmentId}
            appointment={appointment}
            title={say(WORK_AREA_WORDS.visit.title, locale)}
            durationMinutes={durationMinutes}
            slotsOffered={slotsOffered}
            perform={perform}
          />
        </WorkSignInGate>
      </PlatformSection>
    </>
  );
}
