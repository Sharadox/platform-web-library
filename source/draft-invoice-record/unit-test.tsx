// @vitest-environment happy-dom
import { act, cleanup, fireEvent, render, screen } from "@testing-library/react";
import { afterEach, expect, test, vi } from "vitest";
import { DraftInvoiceRecord } from "@sharadox/platform-web-library/draft-invoice-record";
import {
  DRAFT_INVOICES,
  PARTY_NAMES,
  RECORDED_DRAFT_INVOICE,
} from "@sharadox/platform-web-library/test-fixture/finance-data";
import type { InvoiceRecordFormProperties } from "@sharadox/invoice-web-library/invoice-record-form/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";

const refresh = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ refresh }) }));
let form: InvoiceRecordFormProperties | undefined;
vi.mock("@sharadox/invoice-web-library/invoice-record-form", () => ({
  InvoiceRecordForm: (properties: InvoiceRecordFormProperties) => {
    form = properties;
    return <p>{properties.title}</p>;
  },
}));
afterEach(() => {
  cleanup();
  refresh.mockClear();
  form = undefined;
});

/** The figures as printed, but the PDF. */
const DRAFT_FIGURES = {
  number: "FR 2026/120",
  atcud: "JJ37GTBF-120",
  issuedOn: "2026-12-21",
  total: { amount: 18500, currency: "EUR" },
  tax: { amount: 3459, currency: "EUR" },
};

const FIGURES = {
  number: "FR 2026/120",
  atcud: "JJ37GTBF-120",
  issuedOn: "2026-12-21",
  total: { amount: 18500, currency: "EUR" },
  tax: { amount: 3459, currency: "EUR" },
  fileId: "018f0000-0000-7000-8000-0000000ff001",
};

const draw = async (perform: PlatformPerform, allowed = true) =>
  act(async () =>
    render(
      <DraftInvoiceRecord
        locale="en"
        perform={perform}
        currency="EUR"
        today="2026-12-21"
        invoices={Promise.resolve({ items: [...DRAFT_INVOICES, RECORDED_DRAFT_INVOICE], nextCursor: null })}
        names={Promise.resolve(PARTY_NAMES)}
        allowed={Promise.resolve(allowed)}
      />,
    ),
  );

test("a draft waiting for the document made elsewhere is recorded from it: the form, then gone", async () => {
  const perform = vi.fn<PlatformPerform>(async (name) => ({
    result:
      name === "file-upload-create"
        ? {
            uploadId: "u1",
            address: { url: "https://files.example/u1", method: "PUT", headers: {} },
            expiresAt: new Date(),
          }
        : null,
  }));
  await draw(perform);
  // Only the drafts no provider issues: a failed one of an issuing provider is tried again instead.
  const buttons = screen.getAllByRole("button", { name: /^Record / });
  expect(buttons).toHaveLength(1);
  expect(screen.getByText(/Maria Fernandes/)).toBeTruthy();
  await act(async () => fireEvent.click(buttons[0]!));
  expect(screen.getByRole("dialog")).toBeTruthy();
  expect(form!.customerPartyId).toBe(RECORDED_DRAFT_INVOICE.customerPartyId);
  expect(form!.today).toBe("2026-12-21");
  // The draft's own kind: no Type to choose, and Record names it ("Record Credit Note" for a credit note).
  expect(form!.kind).toBe(RECORDED_DRAFT_INVOICE.kind);
  // Its uploads are an invoice's document, taken by id.
  await form!.createUpload({ declaredType: "application/pdf", fileName: "FR 120.pdf", byteSize: 1200 });
  await form!.completeUpload("018f0000-0000-7000-8000-0000000aa001");
  expect(perform).toHaveBeenNthCalledWith(1, "file-upload-create", {
    thing: "invoice",
    fileName: "FR 120.pdf",
    contentType: "application/pdf",
    byteSize: 1200,
  });
  expect(perform).toHaveBeenNthCalledWith(2, "file-upload-complete", {
    uploadId: "018f0000-0000-7000-8000-0000000aa001",
    thing: "invoice",
  });
  let answer: unknown;
  await act(async () => {
    answer = await form!.onRecord({ kind: "invoice", customerPartyId: "ignored", ...FIGURES });
  });
  expect(answer).toBeNull();
  expect(perform).toHaveBeenLastCalledWith("invoice-record", { draftInvoiceId: RECORDED_DRAFT_INVOICE.id, ...FIGURES });
  expect(refresh).toHaveBeenCalled();
  expect(screen.queryByRole("button", { name: /^Record / })).toBeNull();
});

test("a refusal keeps the draft and the form, its reason for the form to say", async () => {
  const perform = vi.fn<PlatformPerform>(async (name) =>
    name === "invoice-record" ? { reason: "invoice-not-draft" } : { reason: "upload-size" },
  );
  await draw(perform);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /^Record / })));
  expect(await form!.createUpload({ declaredType: "application/pdf", fileName: "a.pdf", byteSize: 1 })).toEqual({
    created: false,
    reason: "size",
  });
  expect(await form!.completeUpload("018f0000-0000-7000-8000-0000000aa002")).toEqual({
    completed: false,
    reason: "size",
  });
  expect(await form!.onRecord({ draftInvoiceId: RECORDED_DRAFT_INVOICE.id, ...FIGURES })).toEqual({
    reason: "invoice-not-draft",
  });
  expect(refresh).not.toHaveBeenCalled();
  expect(screen.getByRole("dialog")).toBeTruthy();
  await act(async () => fireEvent.click(screen.getAllByRole("button", { name: "Close" })[0]!));
  expect(screen.getByRole("button", { name: /^Record / })).toBeTruthy();
});

test("nothing for an account that may not record, nor when no draft waits for one", async () => {
  await draw(vi.fn(), false);
  expect(screen.queryByRole("button", { name: /^Record / })).toBeNull();
  cleanup();
  await act(async () =>
    render(
      <DraftInvoiceRecord
        locale="pt"
        perform={vi.fn()}
        currency="EUR"
        today="2026-12-21"
        invoices={Promise.resolve({ items: DRAFT_INVOICES, nextCursor: null })}
        names={Promise.resolve({})}
        allowed={Promise.resolve(true)}
      />,
    ),
  );
  expect(document.body.textContent).toBe("");
});

test("Save Draft keeps the figures typed before the PDF is there (invoice-draft-save), and they fill the form again", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ result: null }));
  const saved = {
    ...RECORDED_DRAFT_INVOICE,
    total: FIGURES.total,
    tax: FIGURES.tax,
    issuedOn: FIGURES.issuedOn,
    recordedDraft: { number: FIGURES.number, atcud: FIGURES.atcud },
  };
  await act(async () =>
    render(
      <DraftInvoiceRecord
        locale="en"
        perform={perform}
        currency="EUR"
        today="2026-12-21"
        invoices={Promise.resolve({ items: [saved], nextCursor: null })}
        names={Promise.resolve(PARTY_NAMES)}
        allowed={Promise.resolve(true)}
      />,
    ),
  );
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /^Record / })));
  const figures = DRAFT_FIGURES;
  expect(form!.draft).toEqual(figures);
  let answer: unknown;
  await act(async () => {
    answer = await form!.onDraftSave!({
      kind: "invoice",
      customerPartyId: "ignored",
      ...figures,
      number: "FR 2026/121",
    });
  });
  expect(answer).toBeNull();
  expect(perform).toHaveBeenLastCalledWith("invoice-draft-save", {
    draftInvoiceId: saved.id,
    ...figures,
    number: "FR 2026/121",
  });
  expect(refresh).toHaveBeenCalled();
  // Still waiting for its PDF: the row stays.
  expect(screen.getByRole("button", { name: /^Record / })).toBeTruthy();
});

test("a draft without saved figures fills nothing; a refused Save Draft is answered for the form to say", async () => {
  const perform = vi.fn<PlatformPerform>(async () => ({ reason: "number-invalid" }));
  await draw(perform);
  await act(async () => fireEvent.click(screen.getByRole("button", { name: /^Record / })));
  expect(form!.draft).toBeUndefined();
  const figures = DRAFT_FIGURES;
  expect(await form!.onDraftSave!({ kind: "invoice", customerPartyId: "ignored", ...figures })).toEqual({
    reason: "number-invalid",
  });
  expect(refresh).not.toHaveBeenCalled();
});
