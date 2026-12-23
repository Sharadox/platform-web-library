"use client";
import { useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { Select } from "@sharadox/interface-web-library/select";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { useJobSave } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobAddress } from "@sharadox/platform-web-library/job-summary/type";
import type { JobAddressPanelProperties } from "@sharadox/platform-web-library/job-address-panel/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The choice that types a new address. */
const ANOTHER = "another";

/**
 * An address on one line.
 *
 * @example
 * writeJobAddress({ id, line1: "Rua Nova, 8", postalCode: "8135-100", locality: "Almancil", countryCode: "PT" });
 * // "Rua Nova, 8, 8135-100 Almancil"
 */
export const writeJobAddress = (address: JobAddress) =>
  [address.line1, address.line2, `${address.postalCode} ${address.locality}`].filter(Boolean).join(", ");

/** The fields: one of the client's addresses, or Another Address with its parts to type. */
function AddressFields({
  locale,
  addresses,
  chosen,
  countryCode,
}: {
  locale: PlatformLocale;
  addresses: readonly JobAddress[];
  chosen: string;
  countryCode: string;
}) {
  const [choice, setChoice] = useState(chosen);
  const words = JOB_WORDS.address;
  return (
    <div className={styles.fields}>
      <div className={styles.choice}>
        <Select
          label={say(JOB_WORDS.summary.address, locale)}
          name="addressId"
          value={choice}
          onChange={setChoice}
          placeholder={say(words.choose, locale)}
          options={[
            ...addresses.map((address) => ({ value: address.id, label: writeJobAddress(address) })),
            { value: ANOTHER, label: say(words.another, locale) },
          ]}
        />
      </div>
      {choice === ANOTHER && (
        <>
          <TextField label={say(words.line1, locale)} name="line1" required maxLength={200} />
          <TextField label={say(words.line2, locale)} name="line2" maxLength={200} />
          <TextField label={say(words.postalCode, locale)} name="postalCode" required maxLength={20} />
          <TextField label={say(words.locality, locale)} name="locality" required maxLength={100} />
          <TextField
            label={say(words.countryCode, locale)}
            name="countryCode"
            required
            maxLength={2}
            defaultValue={countryCode}
          />
        </>
      )}
    </div>
  );
}

/**
 * A job's address, read-only with Change Address for an account that may change the job (`job:write`): one of its
 * client's addresses (`job-update` with its `addressId`), or Another Address typed by hand, which joins the client's
 * addresses and becomes the job's (`job-address-add`); the refusal in words, else Saved and the page read again.
 *
 * @example
 * <JobAddressPanel locale="en" perform={perform} job={job} client={client} mayWrite={true} />
 */
export function JobAddressPanel({ locale, perform, job, client, mayWrite }: JobAddressPanelProperties) {
  const save = useJobSave(locale);
  const current = client.addresses.find((address) => address.id === job.addressId);
  const onSave = (form: FormData) => {
    // The select and, for another address, its fields are always in the form.
    const chosen = String(form.get("addressId"));
    const text = (name: string) => String(form.get(name)).trim();
    if (chosen === ANOTHER)
      return save([
        () =>
          perform("job-address-add", {
            jobId: job.id,
            address: {
              line1: text("line1"),
              line2: text("line2"),
              postalCode: text("postalCode"),
              locality: text("locality"),
              countryCode: text("countryCode").toUpperCase(),
            },
          }),
      ]);
    if (chosen === "" || chosen === job.addressId) return save([]);
    return save([() => perform("job-update", { jobId: job.id, addressId: chosen })]);
  };
  return (
    <EditablePanel
      words={{
        edit: say(JOB_WORDS.common.edit, locale),
        save: say(JOB_WORDS.common.save, locale),
        cancel: say(JOB_WORDS.common.cancel, locale),
        saving: say(JOB_WORDS.common.saving, locale),
        saved: say(JOB_WORDS.common.saved, locale),
      }}
      label={say(JOB_WORDS.summary.address, locale)}
      editLabel={say(JOB_WORDS.address.change, locale)}
      view={current ? writeJobAddress(current) : say(JOB_WORDS.summary.noAddress, locale)}
      editButton={({ onClick, ...button }) => (
        <Button {...button} disabled={!mayWrite} onClick={onClick}>
          {say(JOB_WORDS.address.change, locale)}
        </Button>
      )}
      fields={
        <AddressFields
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
