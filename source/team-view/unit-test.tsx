// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { TeamView } from "@sharadox/platform-web-library/team-view";
import { scheduleResources } from "@sharadox/platform-web-library/schedule-resource";
import { SCHEDULE_WORDS_FIXTURE, STAFF, TEAMS, VEHICLES } from "../test-fixture/schedule-fixture";

afterEach(cleanup);

test("the teams named by the configuration, with their members, and Add Team", async () => {
  const resources = scheduleResources({
    words: SCHEDULE_WORDS_FIXTURE,
    teams: TEAMS,
    staff: STAFF,
    vehicles: VEHICLES,
  });
  await act(async () =>
    render(
      <TeamView
        locale="en"
        words={SCHEDULE_WORDS_FIXTURE}
        teams={Promise.resolve(TEAMS)}
        resources={Promise.resolve(resources)}
        perform={vi.fn()}
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  expect(screen.getByText("Measuring and Design")).toBeTruthy();
  expect(document.body.textContent).toContain("Nilson Tavares");
  expect(screen.getByRole("button", { name: "Add Team" })).toBeTruthy();
});
