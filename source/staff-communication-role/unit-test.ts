import { expect, test } from "vitest";
import { EXAMPLE_PLATFORM_CONFIGURATION } from "@sharadox/platform-web-library/platform-configuration-example";
import { staffCommunicationRoles } from "@sharadox/platform-web-library/staff-communication-role";

test("each staff Communication's Roles: those holding a way it is about; a ready task's, every task type's Roles; never index", () => {
  const roles = staffCommunicationRoles({
    ...EXAMPLE_PLATFORM_CONFIGURATION,
    roles: [...EXAMPLE_PLATFORM_CONFIGURATION.roles, { identifier: "index", actions: { job: ["write"] } }],
  });
  expect(roles["job-accepted"]).toEqual(["administration"]);
  expect(roles["slot-chosen"]).toEqual(["installer"]);
  expect(roles["lead-created"]).toEqual([]);
  expect(roles["task-ready"]).toEqual(["workshop", "installer"]);
  expect(Object.keys(roles).sort()).toEqual(
    [
      "approval-answered",
      "dispute-opened",
      "invoice-failed",
      "invoice-queued",
      "job-accepted",
      "lead-created",
      "material-arrived",
      "party-link-ambiguous",
      "slot-chosen",
      "task-ready",
    ].sort(),
  );
});
