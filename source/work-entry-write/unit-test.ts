import { expect, test } from "vitest";
import { createMoney } from "@sharadox/money-web-library/money";
import { writeWorkEntries } from "@sharadox/platform-web-library/work-entry-write";
import type { JobSummary } from "@sharadox/work-web-library/job-select/type";
import type { QuotationSummary } from "@sharadox/work-web-library/quotation-list/type";
import type { ShownPaymentRequest } from "@sharadox/platform-web-library/payment-request-card/type";
import type { ApprovalSummary } from "@sharadox/work-web-library/approval/type";
import type { Appointment } from "@sharadox/schedule-web-library/schedule/type";

const visit = (id: string, state: Appointment["state"]) => ({
  taskId: `task-${id}`,
  jobId: "1",
  appointment: {
    id,
    state,
    startsAt: new Date("2027-01-12T09:00:00Z"),
    endsAt: new Date("2027-01-12T11:00:00Z"),
    slots: [
      { id: "s1", startsAt: new Date("2027-01-12T09:00:00Z"), endsAt: new Date("2027-01-12T11:00:00Z"), chosen: false },
      { id: "s2", startsAt: new Date("2027-01-13T09:00:00Z"), endsAt: new Date("2027-01-13T11:00:00Z"), chosen: false },
    ],
  } as Appointment,
});

const job = (id: string, state: JobSummary["state"], finishEstimateOn: string | null = null): JobSummary => ({
  id,
  number: `10${id}`,
  title: "Sofa",
  clientPartyId: "party",
  state,
  priority: null,
  startOn: null,
  deadlineOn: null,
  finishEstimateOn,
  createdAt: new Date("2027-01-01T10:00:00Z"),
});
const quotation = (id: string, state: QuotationSummary["state"]): QuotationSummary => ({
  id,
  jobId: "1",
  clientPartyId: "party",
  version: 2,
  number: `2027/${id}`,
  validUntil: "2027-01-31",
  state,
  total: createMoney(125_000, "EUR"),
  createdAt: new Date("2027-01-02T10:00:00Z"),
});
const request = (id: string, state: ShownPaymentRequest["state"], owed: number | null = 62_500) =>
  ({
    id,
    payerPartyId: "party",
    number: `2027/${id}`,
    amount: createMoney(62_500, "EUR"),
    dueDate: "2027-01-10",
    state,
    owed: owed === null ? null : createMoney(owed, "EUR"),
  }) as unknown as ShownPaymentRequest;
const approval: ApprovalSummary = {
  id: "a1",
  jobId: "1",
  title: "Linen Fabric in Sand",
  kind: "material",
  state: "sent",
  changeOrderId: null,
  createdAt: new Date("2027-01-03T10:00:00Z"),
};

test("To Do: quotations to answer, payments due (overdue first) and approvals waiting", () => {
  const { toDo } = writeWorkEntries({
    locale: "en",
    jobs: [],
    quotations: [quotation("1", "sent"), quotation("2", "accepted")],
    requests: [request("1", "sent"), request("2", "overdue"), request("3", "paid"), request("4", "partly-paid", null)],
    approvals: [approval],
  });
  expect(toDo.map((entry) => entry.key)).toEqual([
    "payment-request-2",
    "quotation-1",
    "approval-a1",
    "payment-request-4",
    "payment-request-1",
  ]);
  expect(toDo[0]).toMatchObject({
    title: "Payment Request 2027/2",
    href: "/en/payment-request/2",
    state: { text: "Overdue", tone: "danger" },
    details: ["Overdue since 10 January 2027"],
    amount: "€625.00",
    action: "Pay",
    primary: true,
  });
  expect(toDo[1]).toMatchObject({
    title: "Quotation 2027/1",
    href: "/en/quotation/1",
    state: { text: "Waiting for Your Answer" },
    details: ["Valid until 31 January 2027"],
    amount: "€1,250.00",
    action: "Review",
  });
  expect(toDo[2]).toMatchObject({ title: "Linen Fabric in Sand", href: "/en/approval/a1" });
  expect(toDo[3]).toMatchObject({ state: { text: "Partly Paid" } });
  expect(toDo[3]!.amount).toBeUndefined();
  expect(toDo[4]).toMatchObject({ state: { text: "To Pay" }, details: ["Due by 10 January 2027"] });
});

test("jobs: active and past by state, quotations and drafts left to the quotations list", () => {
  const entries = writeWorkEntries({
    locale: "pt",
    jobs: [job("1", "in-progress", "2027-02-15"), job("2", "closed"), job("3", "quoted"), job("4", "canceled")],
    quotations: [quotation("1", "expired")],
    requests: [],
    approvals: [],
  });
  expect(entries.active).toHaveLength(1);
  expect(entries.active[0]).toMatchObject({
    title: "Trabalho 101 · Sofa",
    href: "/pt/work/1",
    state: { text: "Em Curso", tone: "progress" },
    details: ["Fim previsto a 15 de fevereiro de 2027"],
  });
  expect(entries.past.map((entry) => entry.key)).toEqual(["job-2", "job-4"]);
  expect(entries.past[0]!.details).toEqual([]);
  expect(entries.quotations[0]).toMatchObject({
    title: "Orçamento 2027/1 · Versão 2",
    state: { text: "Expirado" },
    details: [],
  });
});

test("To Do: a visit with times offered asks the client to choose one", () => {
  const { toDo } = writeWorkEntries({
    locale: "pt",
    jobs: [],
    quotations: [],
    requests: [],
    approvals: [approval],
    appointments: [visit("v1", "tentative"), visit("v2", "planned"), visit("v3", "confirmed")],
  });
  expect(toDo.map((entry) => entry.key)).toEqual(["approval-a1", "appointment-v1"]);
  expect(toDo[1]).toMatchObject({
    title: "Escolha a Hora da Visita",
    href: "/pt/appointment/v1",
    state: { text: "À Espera da Sua Escolha", tone: "warning" },
    details: ["2 horas propostas"],
    action: "Escolher",
    primary: true,
  });
});

test("numbers are written with the documents' codes when the numbering style says so", () => {
  const entries = writeWorkEntries({
    locale: "pt",
    jobs: [],
    quotations: [quotation("1", "sent")],
    requests: [request("2", "overdue")],
    approvals: [],
    numberingStyle: "code",
  });
  expect(entries.toDo.map((entry) => entry.title)).toEqual(["PP 2027/2", "OR 2027/1"]);
  expect(entries.quotations[0]!.title).toBe("OR 2027/1 · Versão 2");
});
