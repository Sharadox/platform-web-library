"use client";
import { useState } from "react";
import { Select } from "@sharadox/interface-web-library/select";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { writeJobAddress } from "@sharadox/platform-web-library/job-address-write";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { JobAddress } from "@sharadox/platform-web-library/job-summary/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/** The choice that types a new address (`useJobAddressSave` reads it). */
export const ANOTHER_ADDRESS = "another";

/**
 * A job's address fields: one of the client's addresses (`addressId`), or Another Address with its parts to type
 * (`line1`, `line2`, `postalCode`, `locality`, `countryCode`), for `useJobAddressSave` to read from the form.
 *
 * @example
 * <JobAddressFields locale="en" addresses={client.addresses} chosen={job.addressId ?? ""} countryCode="PT" />
 */
export function JobAddressFields({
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
            { value: ANOTHER_ADDRESS, label: say(words.another, locale) },
          ]}
        />
      </div>
      {choice === ANOTHER_ADDRESS && (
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
