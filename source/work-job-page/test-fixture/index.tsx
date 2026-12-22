import { answerOf } from "../../test-fixture/operation-answer";
import { WorkJobPage } from "@sharadox/platform-web-library/work-job-page";
import { createFixtureScreen } from "../../test-fixture/screen-fixture";
import {
  WORK_APPOINTMENTS,
  WORK_APPROVALS,
  WORK_INVOICES,
  WORK_ITEMS,
  WORK_JOB,
  WORK_QUOTATION,
  WORK_QUOTATIONS,
  WORK_REQUESTS,
  WORK_TASK_TYPES,
  WORK_TASKS,
} from "../../test-fixture/work-fixture";

const page = <Item,>(items: readonly Item[]) => ({ items, nextCursor: null });

/** Maria Fernandes's living room job, half done: the sofa waits for its linen, the cushions for her choice. */
export default function WorkJobPageFixture() {
  return (
    <WorkJobPage
      screen={createFixtureScreen({
        results: {
          "job-read": WORK_JOB,
          "item-list": page(WORK_ITEMS),
          "task-list": page(WORK_TASKS),
          "feed-read": { names: { taskTypes: WORK_TASK_TYPES } },
          "approval-list": page(WORK_APPROVALS),
          "job-payment-request-list": answerOf("job-payment-request-list", {
            items: WORK_REQUESTS.map((request) => ({ request, moment: null })),
            nextCursor: null,
          }),
          "job-invoice-list": answerOf("job-invoice-list", {
            items: WORK_INVOICES.map((invoice) => ({ ...invoice, lines: [], failures: [] })),
            nextCursor: null,
          }),
          "job-appointment-list": answerOf("job-appointment-list", { items: WORK_APPOINTMENTS, nextCursor: null }),
          "file-list": (input: unknown) => ({
            items:
              (input as { thing: string }).thing === "job"
                ? [{ fileId: "f1", contentType: "application/pdf", byteSize: 412_000, originalName: "Floor plan.pdf" }]
                : [],
          }),
          "file-read": { address: "https://files.example.com/f1.pdf" },
          "quotation-list": page(WORK_QUOTATIONS.slice(1)),
          "quotation-read": WORK_QUOTATION,
        },
      })}
      jobId={WORK_JOB.id}
      methods={["card", "mb-way", "multibanco"]}
      timeZone="Europe/Lisbon"
    />
  );
}
