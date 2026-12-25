import { Suspense, use } from "react";
import { HomePage } from "@sharadox/platform-web-library/home-page";
import { JobListPage } from "@sharadox/platform-web-library/job-list-page";
import { JobPage } from "@sharadox/platform-web-library/job-page";
import { platformAreas } from "@sharadox/platform-web-library/platform-area";
import { platformSearchSuggestions, searchPlatform } from "@sharadox/platform-web-library/platform-search";
import { PlatformShell } from "@sharadox/platform-web-library/platform-shell";
import { JOB } from "../../test-fixture/job-fixture";
import { createRoleScreen, ROLE_AREAS, ROLE_NOW } from "../../test-fixture/role-fixture";
import type { FixtureRole } from "../../test-fixture/role-fixture";

const query = new URLSearchParams(globalThis.location?.search ?? "");
/** Whose platform it is (`?role=`: manufacturer, manager, administrator, client), the manager's unless told. */
const role = (query.get("role") ?? "manager") as FixtureRole;
/** Which page (`?page=`: home, job, job-detail), Home unless told. */
const shown = query.get("page") ?? "home";
const screen = createRoleScreen(role, "en", 300);
const suggestions = platformSearchSuggestions(screen);

/** The page in the shell. */
function Page() {
  if (shown === "job") return <JobListPage screen={screen} />;
  if (shown === "job-detail")
    return <JobPage screen={screen} jobId={JOB} currency="EUR" validityDays={30} timeZone="Europe/Lisbon" />;
  return <HomePage screen={screen} timeZone="Europe/Lisbon" now={ROLE_NOW} />;
}

/** The shell once the search's suggestions (the actions this person may do) are known. */
function Shell() {
  return (
    <PlatformShell
      locale="en"
      areas={platformAreas({ locale: "en", allowed: ROLE_AREAS[role] })}
      search={(typed) => searchPlatform(screen, typed)}
      suggestions={use(suggestions)}
    >
      <Page />
    </PlatformShell>
  );
}

/**
 * The platform as each person sees it: the side menu of their areas in groups, the search, and their page (`?role=`,
 * `?page=`; a manager's Home unless told).
 */
export default function PlatformShellFixture() {
  return (
    // A loading status meanwhile, so the harness waits for the shell before its picture.
    <Suspense fallback={<p role="status" aria-label="Loading…" />}>
      <Shell />
    </Suspense>
  );
}
