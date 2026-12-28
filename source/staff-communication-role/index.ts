import type { Way } from "@sharadox/account-web-library/way/type";
import type { PlatformStaffIdentifier } from "@sharadox/platform-web-library/email-words/type";
import type { PlatformConfiguration } from "@sharadox/platform-web-library/platform-configuration/type";

/**
 * Who each staff Communication is for: the Roles holding one of these Actions' ways (a ready task: its task type's
 * Roles instead, none here).
 */
export const STAFF_COMMUNICATION_ACCESS: Readonly<Record<PlatformStaffIdentifier, readonly [string, Way][]>> = {
  "job-accepted": [["job", "write"]],
  "slot-chosen": [["appointment", "write"]],
  "material-arrived": [
    ["stock", "write"],
    ["supplier-order", "write"],
  ],
  // Invoices are made, never edited: the Roles making them hear of a failure (the Action has no write).
  "invoice-failed": [["invoice", "create"]],
  // A document to make in the invoicing program and record (a provider that can't issue): the same Roles.
  "invoice-queued": [["invoice", "create"]],
  // The Roles recording payments (Finance) answer a dispute.
  "dispute-opened": [["payment", "create"]],
  "lead-created": [["lead", "write"]],
  "approval-answered": [["approval", "write"]],
  "task-ready": [],
  "party-link-ambiguous": [["client", "write"]],
};

/**
 * The configuration's Roles (never `index`) each staff Communication may reach, by identifier: those holding a way it
 * is about, and for a ready task every Role some task type is performed by. What the account site's Communications
 * page shows each account (a client sees none of them, staff only theirs).
 *
 * @example
 * staffCommunicationRoles(configuration)["lead-created"]; // ["administrator", "manager"]
 */
export function staffCommunicationRoles(
  configuration: Pick<PlatformConfiguration, "roles" | "taskTypes">,
): Record<PlatformStaffIdentifier, string[]> {
  const staff = configuration.roles.filter((role) => role.identifier !== "index");
  const performers = [...new Set(configuration.taskTypes.flatMap((taskType) => taskType.roles))].filter(
    (identifier) => identifier !== "index",
  );
  return Object.fromEntries(
    Object.entries(STAFF_COMMUNICATION_ACCESS).map(([identifier, access]) => [
      identifier,
      identifier === "task-ready"
        ? performers
        : staff
            .filter((role) => access.some(([action, way]) => role.actions[action]?.includes(way)))
            .map((role) => role.identifier),
    ]),
  ) as Record<PlatformStaffIdentifier, string[]>;
}
