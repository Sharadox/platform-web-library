import { useJobSave } from "@sharadox/platform-web-library/job-action";
import { ANOTHER_ADDRESS } from "@sharadox/platform-web-library/job-address-fields";
import type { Job } from "@sharadox/work-web-library/job-select/type";
import type { PlatformPerform } from "@sharadox/platform-web-library/platform-screen-answer/type";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

/**
 * Saves `JobAddressFields`' form: one of the client's addresses becomes the job's (`job-update` with its `addressId`),
 * Another Address typed by hand joins the client's addresses and becomes the job's (`job-address-add`), the same
 * address or none changes nothing. Null once saved (the page read again), or the refusal in words.
 *
 * @example
 * const save = useJobAddressSave("en", perform, job);
 * const refusal = await save(new FormData(form));
 */
export function useJobAddressSave(locale: PlatformLocale, perform: PlatformPerform, job: Job) {
  const save = useJobSave(locale);
  return (form: FormData) => {
    // The select and, for another address, its fields are always in the form.
    const chosen = String(form.get("addressId"));
    const text = (name: string) => String(form.get(name)).trim();
    if (chosen === ANOTHER_ADDRESS)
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
}
