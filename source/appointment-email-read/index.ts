import { appointmentCalendarEvent } from "@sharadox/schedule-web-library/appointment-calendar-event";
import { readAppointment } from "@sharadox/schedule-web-library/appointment-read";
import { writeCalendarFile } from "@sharadox/schedule-web-library/calendar-file-write";
import { writeDocumentAddress } from "@sharadox/platform-web-library/document-address-write";
import { createEmailFormat } from "@sharadox/platform-web-library/email-format";
import { readEmailWords } from "@sharadox/platform-web-library/email-words";
import { readPartyLanguage } from "@sharadox/platform-web-library/party-language-read";
import { readTaskPlaces } from "@sharadox/platform-web-library/task-job-read";
import type { EmailAttachment } from "@sharadox/email-web-library/email-message/type";
import type { ClientEmailRead } from "@sharadox/platform-web-library/client-email-send/type";
import type { PlatformEmailIdentifier } from "@sharadox/platform-web-library/email-words/type";

/**
 * A visit's email (`appointment-offered`, `-confirmed`, `-reminder`; `subjectId` the appointment) to the client of the
 * job its tasks belong to, in the client's language: its day, time and address (every slot offered, for the offer),
 * leading to the appointment's page with a `?link=` (where slots are picked). `appointment-confirmed` attaches the
 * visit as a calendar file (`.ics`, `METHOD:REQUEST`, its UID stable so an update replaces it). The reminder can be
 * turned off. Null for an unknown appointment or one of no job.
 *
 * @example
 * const email = await readAppointmentEmail(server, transaction, { identifier: "appointment-confirmed", audience: "client", subjectId, jobId });
 */
export const readAppointmentEmail: ClientEmailRead = async (server, database, message) => {
  const { configuration, siteAddress } = server;
  const identifier = message.identifier as PlatformEmailIdentifier;
  const appointment = await readAppointment(database, message.subjectId);
  if (!appointment) return null;
  const links = await database
    .selectFrom("task_appointment")
    .select("task_id")
    .where("appointment_id", "=", appointment.id)
    .execute();
  const places = await readTaskPlaces(
    database,
    links.map((link) => link.task_id),
  );
  const jobId = [...places.values()][0]?.jobId;
  if (!jobId) return null;
  const job = await database
    .selectFrom("job")
    .select(["number", "title", "client_party_id"])
    .where("id", "=", jobId)
    .executeTakeFirstOrThrow();
  const locale = await readPartyLanguage(server, job.client_party_id, database);
  const { company } = configuration;
  const format = createEmailFormat(locale, company.timeZone);
  const words = readEmailWords(locale);
  const place = await database
    .selectFrom("address")
    .leftJoin("address_line_2", "address_line_2.address_id", "address.id")
    .select(["line_1", "address_line_2.value as line_2", "postal_code", "locality", "country_code"])
    .where("address.id", "=", appointment.addressId)
    .executeTakeFirstOrThrow();
  const address = writeDocumentAddress(
    {
      line1: place.line_1,
      ...(place.line_2 ? { line2: place.line_2 } : {}),
      postalCode: place.postal_code,
      locality: place.locality,
      countryCode: place.country_code,
    },
    company.address.countryCode,
  );
  const offered = identifier === "appointment-offered";
  const attachments: EmailAttachment[] = [];
  if (identifier === "appointment-confirmed") {
    const event = appointmentCalendarEvent(appointment, {
      domain: new URL(siteAddress).hostname,
      summary: `${company.name} · ${job.number}`,
      description: job.title,
      location: address,
      url: `${siteAddress}/${locale}/appointment/${appointment.id}`,
      organizer: { name: company.name, email: configuration.documents.email },
    });
    const file = writeCalendarFile({
      events: [event],
      method: "REQUEST",
      productIdentifier: `-//${company.name}//Platform//EN`,
      now: server.now?.() ?? new Date(),
    });
    attachments.push({
      filename: `${locale.startsWith("pt") ? "Visita" : "Visit"}.ics`,
      contentType: "text/calendar; method=REQUEST",
      content: new TextEncoder().encode(file),
    });
  }
  return {
    identifier,
    partyId: job.client_party_id,
    locale,
    values: { number: job.number, date: format.day(appointment.startsAt), time: format.time(appointment.startsAt) },
    rows: [
      ...(offered
        ? [
            {
              label: words.time,
              value: appointment.slots.map((slot) => `${format.day(slot.startsAt)} ${format.time(slot.startsAt)}`),
            },
          ]
        : [
            { label: words.date, value: format.day(appointment.startsAt) },
            { label: words.time, value: format.time(appointment.startsAt) },
          ]),
      { label: words.address, value: address },
    ],
    page: { path: `appointment/${appointment.id}`, link: { type: "appointment", subjectId: appointment.id } },
    attachments,
    optional: identifier === "appointment-reminder",
  };
};
