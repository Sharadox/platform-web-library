"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Dialog } from "@sharadox/interface-web-library/dialog";
import { useToast } from "@sharadox/interface-web-library/toast";
import { JobAddressFields } from "@sharadox/platform-web-library/job-address-fields";
import { useJobAddressSave } from "@sharadox/platform-web-library/job-address-save";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobAddressDialogProperties } from "@sharadox/platform-web-library/job-address-dialog/type";

/**
 * Change Address in a dialog of its own (More Actions on a job's page), wherever the person is on the page: one of the
 * client's addresses or Another Address typed by hand (`JobAddressFields`, saved by `useJobAddressSave`), then Save
 * (Saved, the dialog closed and the page read again) or Cancel; a refusal shows in words and keeps the dialog open.
 *
 * @example
 * <JobAddressDialog locale="en" perform={perform} job={job} client={client} open={open} onClose={() => setOpen(false)} />
 */
export function JobAddressDialog({ locale, perform, job, client, open, onClose }: JobAddressDialogProperties) {
  const save = useJobAddressSave(locale, perform, job);
  const toast = useToast();
  const [pending, setPending] = useState(false);
  const [refusal, setRefusal] = useState<string | null>(null);
  const submit = async (form: HTMLFormElement) => {
    setPending(true);
    const refused = await save(new FormData(form));
    setPending(false);
    setRefusal(refused);
    if (refused !== null) return;
    toast.notify(say(JOB_WORDS.common.saved, locale), "success");
    onClose();
  };
  return (
    <Dialog
      open={open}
      onClose={onClose}
      title={say(JOB_WORDS.address.change, locale)}
      closeLabel={say(JOB_WORDS.common.close, locale)}
    >
      <form
        className={styles.form}
        onSubmit={(event) => {
          event.preventDefault();
          void submit(event.currentTarget);
        }}
      >
        <JobAddressFields
          locale={locale}
          addresses={client.addresses}
          chosen={job.addressId ?? ""}
          countryCode={client.addresses[0]?.countryCode ?? ""}
        />
        {refusal && (
          <p role="alert" className={styles.refusal}>
            {refusal}
          </p>
        )}
        <div className={styles.buttons}>
          <Button type="button" look="secondary" onClick={onClose}>
            {say(JOB_WORDS.common.cancel, locale)}
          </Button>
          <Button type="submit" look="primary" pending={pending} pendingLabel={say(JOB_WORDS.common.saving, locale)}>
            {say(JOB_WORDS.common.save, locale)}
          </Button>
        </div>
      </form>
    </Dialog>
  );
}
