// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { AbsenceView } from "@sharadox/platform-web-library/absence-view";
import { scheduleResources } from "@sharadox/platform-web-library/schedule-resource";
import { ABSENCES, STAFF } from "../test-fixture/schedule-fixture";

afterEach(cleanup);

test("each person's holidays by name, and Add Absence", async () => {
  const resources = scheduleResources({ words: {}, teams: [], staff: STAFF, vehicles: [] });
  await act(async () =>
    render(
      <AbsenceView
        locale="en"
        today="2027-01-11"
        absences={Promise.resolve(ABSENCES)}
        resources={Promise.resolve(resources)}
        perform={vi.fn()}
      />,
    ),
  );
  await act(() => new Promise((resolve) => setTimeout(resolve, 350)));
  expect(document.body.textContent).toContain("Graça Magalhães");
  expect(screen.getByRole("button", { name: "Add Absence" })).toBeTruthy();
});
