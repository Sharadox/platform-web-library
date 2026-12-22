// @vitest-environment happy-dom
import { act, cleanup, render, screen } from "@testing-library/react";
import { afterEach, expect, test } from "vitest";
import { WorkJobStatus } from "@sharadox/platform-web-library/work-job-status";
import { WORK_JOB } from "../test-fixture/work-fixture";
import type { Job } from "@sharadox/work-web-library/job-select/type";

afterEach(cleanup);

const draw = async (job: Job, locale: "en" | "pt" = "en") =>
  act(async () => render(<WorkJobStatus locale={locale} job={Promise.resolve(job)} />));

test("the state, the start, the estimated finish and the tasks done over all", async () => {
  await draw(WORK_JOB);
  expect(screen.getByRole("heading", { name: /Job 1024/ })).toBeTruthy();
  expect(screen.getByText("In Progress")).toBeTruthy();
  expect(screen.getByText("4 January 2027")).toBeTruthy();
  expect(screen.getByText("12 February 2027")).toBeTruthy();
  const bar = screen.getByRole("progressbar");
  expect(bar.getAttribute("aria-valuenow")).toBe("4");
  expect(bar.getAttribute("aria-valuemax")).toBe("9");
});

test("everything done is a success; no estimate, no start and no tasks yet are said in words", async () => {
  await draw({ ...WORK_JOB, state: "delivered", counts: { ...WORK_JOB.counts, openTasks: 0 } });
  expect(screen.getByRole("progressbar").getAttribute("aria-valuenow")).toBe("9");
  cleanup();
  await draw(
    {
      ...WORK_JOB,
      state: "accepted",
      startOn: null,
      finishEstimateOn: null,
      counts: { ...WORK_JOB.counts, tasks: 0, openTasks: 0 },
    },
    "pt",
  );
  expect(screen.getByText("Diremos em Breve")).toBeTruthy();
  expect(screen.queryByRole("progressbar")).toBeNull();
  expect(screen.getByText(/As tarefas são planeadas/)).toBeTruthy();
  expect(screen.queryByText("Início")).toBeNull();
});
