import { HomePage } from "@sharadox/platform-web-library/home-page";
import { createRoleScreen, ROLE_NOW } from "../../test-fixture/role-fixture";
import type { FixtureRole } from "../../test-fixture/role-fixture";

const role = (new URLSearchParams(globalThis.location?.search ?? "").get("role") ?? "administrator") as FixtureRole;
const screen = createRoleScreen(role, "en", 300);

/** A home (`?role=`: manufacturer, manager, administrator, client), the administrator's unless told: every part. */
export default function HomePageFixture() {
  return <HomePage screen={screen} timeZone="Europe/Lisbon" now={ROLE_NOW} />;
}
