"use client";
import { Button } from "@sharadox/interface-web-library/button";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { JobAddressFields } from "@sharadox/platform-web-library/job-address-fields";
import { useJobAddressSave } from "@sharadox/platform-web-library/job-address-save";
import { writeJobAddress } from "@sharadox/platform-web-library/job-address-write";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import type { JobAddressPanelProperties } from "@sharadox/platform-web-library/job-address-panel/type";

/**
 * A job's address, read-only with Change Address for an account that may change the job (`job:write`): one of its
 * client's addresses (`job-update` with its `addressId`), or Another Address typed by hand, which joins the client's
 * addresses and becomes the job's (`job-address-add`); the refusal in words, else Saved and the page read again.
 *
 * @example
 * <JobAddressPanel locale="en" perform={perform} job={job} client={client} mayWrite={true} />
 */
export function JobAddressPanel({ locale, perform, job, client, mayWrite }: JobAddressPanelProperties) {
  const onSave = useJobAddressSave(locale, perform, job);
  const current = client.addresses.find((address) => address.id === job.addressId);
  return (
    <EditablePanel
      words={{
        edit: say(JOB_WORDS.common.edit, locale),
        save: say(JOB_WORDS.common.save, locale),
        cancel: say(JOB_WORDS.common.cancel, locale),
        saving: say(JOB_WORDS.common.saving, locale),
        saved: say(JOB_WORDS.common.saved, locale),
      }}
      titled
      note={say(JOB_WORDS.summary.addressText, locale)}
      label={say(JOB_WORDS.summary.address, locale)}
      editLabel={say(JOB_WORDS.address.change, locale)}
      view={current ? writeJobAddress(current) : say(JOB_WORDS.summary.noAddress, locale)}
      editButton={({ onClick, ...button }) => (
        <Button {...button} disabled={!mayWrite} onClick={onClick}>
          {say(JOB_WORDS.address.change, locale)}
        </Button>
      )}
      fields={
        <JobAddressFields
          locale={locale}
          addresses={client.addresses}
          chosen={current?.id ?? ""}
          countryCode={client.addresses[0]?.countryCode ?? ""}
        />
      }
      onSave={onSave}
    />
  );
}
