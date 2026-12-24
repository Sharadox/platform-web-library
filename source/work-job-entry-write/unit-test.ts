import { expect, test } from "vitest";
import { writeApprovalEntries, writeDocumentEntries } from "@sharadox/platform-web-library/work-job-entry-write";
import { WORK_APPROVALS, WORK_QUOTATION, WORK_QUOTATIONS } from "../test-fixture/work-fixture";

test("approvals: one waiting asks for a review, the others show their state", () => {
  const entries = writeApprovalEntries(
    [...WORK_APPROVALS, { ...WORK_APPROVALS[0]!, id: "done", title: "Oak Legs", state: "approved" }],
    "en",
  );
  expect(entries[0]).toMatchObject({
    title: WORK_APPROVALS[0]!.title,
    href: `/en/approval/${WORK_APPROVALS[0]!.id}`,
    state: { text: "Waiting for Your Approval", tone: "warning" },
    action: "Review",
    primary: true,
  });
  expect(entries[1]).toMatchObject({ state: { text: "Approved", tone: "success" } });
  expect(entries[1]!.action).toBeUndefined();
});

test("documents: each quotation's page and PDF, then the terms", () => {
  const entries = writeDocumentEntries([WORK_QUOTATIONS[1]!, WORK_QUOTATIONS[2]!], WORK_QUOTATION, "pt");
  expect(entries.map((entry) => entry.key)).toEqual([
    `quotation-${WORK_QUOTATIONS[1]!.id}`,
    `quotation-${WORK_QUOTATIONS[2]!.id}`,
    "terms",
  ]);
  expect(entries[0]).toMatchObject({ title: "Orçamento 2026/118 · Versão 2", state: { text: "Aceite" } });
  expect(entries[2]).toMatchObject({
    title: "Termos e Condições",
    href: `/file/${WORK_QUOTATION.terms!.fileId}.pdf`,
    details: ["A versão que aceitou"],
    action: "Descarregar PDF",
  });
  expect(writeDocumentEntries([], null, "en")).toEqual([]);
  expect(writeDocumentEntries([], { ...WORK_QUOTATION, terms: null }, "en")).toEqual([]);
});

test("documents: a quotation's number with its code when the numbering style says so", () => {
  const [entry] = writeDocumentEntries([WORK_QUOTATIONS[1]!], null, "en", "code");
  expect(entry!.title).toBe("OR 2026/118 · Version 2");
});
