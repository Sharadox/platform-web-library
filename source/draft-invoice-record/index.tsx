"use client";
import { Suspense, use, useState } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { InvoiceRecordForm } from "@sharadox/invoice-web-library/invoice-record-form";
import { INVOICE_WORDS } from "@sharadox/invoice-web-library/invoice-words";
import { writeMoney } from "@sharadox/work-web-library/work-words";
import { FINANCE_WORDS } from "@sharadox/platform-web-library/finance-words";
import { isRefusal, toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { UploadCompleted } from "@sharadox/file-web-library/upload-complete/type";
import type { UploadCreated } from "@sharadox/file-web-library/upload-create/type";
import type { UploadAddress } from "@sharadox/file-web-library/file-storage/type";
import type { StoredFile } from "@sharadox/file-web-library/file-record/type";
import type { InvoiceSummary } from "@sharadox/invoice-web-library/invoice/type";
import type { DraftInvoiceRecordProperties } from "@sharadox/platform-web-library/draft-invoice-record/type";

/** The provider of the drafts made elsewhere: no provider issues them, Finance records each. */
const RECORDED = "recorded";

/** A refusal's reason as the PDF drop knows it: the platform's `upload-size` is `size`. */
const reasonOf = (reason: string) => reason.replace(/^upload-/, "");

/** The list once the drafts, the names and the way are there. */
function LoadedRecord({ locale, perform, currency, today, invoices, names, allowed }: DraftInvoiceRecordProperties) {
  const router = useRouter();
  const drafts = use(invoices).items.filter((invoice) => invoice.providerIdentifier === RECORDED);
  const named = use(names);
  const may = use(allowed);
  const [recorded, setRecorded] = useState<ReadonlySet<string>>(new Set());
  const [open, setOpen] = useState<InvoiceSummary | null>(null);
  const waiting = drafts.filter((draft) => !recorded.has(draft.id));
  if (!may || waiting.length === 0) return null;

  const createUpload = async (announcement: {
    declaredType: string;
    fileName: string;
    byteSize: number;
  }): Promise<UploadCreated> => {
    const answer = await perform("file-upload-create", {
      thing: "invoice",
      fileName: announcement.fileName,
      contentType: announcement.declaredType,
      byteSize: announcement.byteSize,
    });
    if (isRefusal(answer)) return { created: false, reason: reasonOf(answer.reason) as never };
    const { uploadId, address, expiresAt } = answer.result as {
      uploadId: string;
      address: UploadAddress;
      expiresAt: Date;
    };
    return { created: true, uploadId, address, expiresAt };
  };
  const completeUpload = async (uploadId: string): Promise<UploadCompleted> => {
    const answer = await perform("file-upload-complete", { uploadId, thing: "invoice" });
    if (isRefusal(answer)) return { completed: false, reason: reasonOf(answer.reason) as never };
    return { completed: true, file: answer.result as StoredFile };
  };
  const kindOf = (draft: InvoiceSummary) => say(INVOICE_WORDS.kind[draft.kind], locale);

  return (
    <>
      <ul className={styles.list} aria-label={say(FINANCE_WORDS.toInvoice.record, locale)}>
        {waiting.map((draft) => (
          <li key={draft.id} className={styles.draft}>
            <span className={styles.words}>
              {[kindOf(draft), named[draft.customerPartyId], writeMoney(draft.total, locale), draft.issuedOn]
                .filter(Boolean)
                .join(" · ")}
            </span>
            <Button look="primary" icon="document-check" onClick={() => setOpen(draft)}>
              {`${say(FINANCE_WORDS.toInvoice.recordButton, locale)} ${kindOf(draft)}`}
            </Button>
          </li>
        ))}
      </ul>
      <Dialog
        open={open !== null}
        onClose={() => setOpen(null)}
        title={open ? `${say(FINANCE_WORDS.toInvoice.recordButton, locale)} ${kindOf(open)}` : ""}
        closeLabel={say(FINANCE_WORDS.toInvoice.close, locale)}
      >
        {open && (
          <InvoiceRecordForm
            locale={locale}
            customerPartyId={open.customerPartyId}
            currency={currency}
            today={today}
            kind={open.kind}
            title={[kindOf(open), named[open.customerPartyId]].filter(Boolean).join(" · ")}
            createUpload={createUpload}
            completeUpload={completeUpload}
            {...(open.recordedDraft
              ? {
                  draft: {
                    ...open.recordedDraft,
                    issuedOn: open.issuedOn,
                    total: open.total,
                    tax: open.tax,
                  },
                }
              : {})}
            onDraftSave={async (draft) => {
              // The draft's kind and client are its own: only the figures typed are sent.
              const { number, atcud, issuedOn, total, tax } = draft;
              const answer = await toScreenAnswer(
                perform("invoice-draft-save", { draftInvoiceId: open.id, number, atcud, issuedOn, total, tax }),
              );
              if (answer === null) router.refresh();
              return answer;
            }}
            onRecord={async (recording) => {
              // The draft's kind, client and lines are its own: only the figures as printed are sent.
              const { number, atcud, issuedOn, total, tax, fileId } = recording;
              const answer = await toScreenAnswer(
                perform("invoice-record", { draftInvoiceId: open.id, number, atcud, issuedOn, total, tax, fileId }),
              );
              if (answer === null) {
                setRecorded((current) => new Set([...current, open.id]));
                setOpen(null);
                router.refresh();
              }
              return answer;
            }}
          />
        )}
      </Dialog>
    </>
  );
}

/**
 * To Invoice's Record actions, for a company whose documents are made in another invoicing program (records-only,
 * the `recorded` provider): one row per draft waiting for its document (its kind, client, total and date) with
 * Record, which opens invoice-web-library's `InvoiceRecordForm` in a dialog (number and ATCUD as printed, date, total,
 * VAT and the PDF, uploaded as an invoice's document) and records it through `invoice-record` with `draftInvoiceId`:
 * the draft becomes the recorded document, keeping its kind, client and lines. Before the PDF is there, Save Draft
 * keeps the figures typed (`invoice-draft-save`, the page read again, the row staying), and they fill the form the
 * next time (its `recordedDraft`). Once recorded the row goes at once and
 * the page is read again; a refusal keeps the form with its reason. Nothing for an account without `invoice:create`,
 * nor while no such draft waits (a provider that issues tries its drafts again by itself).
 *
 * @example
 * <DraftInvoiceRecord locale="pt" perform={screen.perform} currency="EUR" today={today} invoices={drafts} names={names} allowed={allowed} />
 */
export function DraftInvoiceRecord(properties: DraftInvoiceRecordProperties) {
  return (
    <Suspense fallback={null}>
      <LoadedRecord {...properties} />
    </Suspense>
  );
}
