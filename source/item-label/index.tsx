"use client";
import { use } from "react";
import { LabelSheet } from "@sharadox/platform-web-library/label-sheet";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ItemLabelProperties } from "@sharadox/platform-web-library/item-label/type";

/**
 * An item's QR label, ready to print (`LabelSheet`): the job's number, the client's surname and the item, and the
 * code to type (without the surname when the client can't be read); a line saying so when the item has no label code yet.
 *
 * @example
 * <ItemLabel locale="en" job={job} item={item} client={client} siteAddress="https://platform.example.com" />
 */
export function ItemLabel({
  locale,
  job: jobPromise,
  item: itemPromise,
  client: clientPromise,
  siteAddress,
}: ItemLabelProperties) {
  const item = use(itemPromise);
  const client = use(clientPromise);
  const { number } = use(jobPromise);
  if (!item.labelCode) return <p className={styles.note}>{say(JOB_WORDS.item.noLabel, locale)}</p>;
  const surname = client?.name.trim().split(/\s+/).at(-1);
  return (
    <LabelSheet
      locale={locale}
      siteAddress={siteAddress}
      labels={[
        {
          labelCode: item.labelCode,
          title: number,
          subtitle: surname ? `${surname} · ${item.description}` : item.description,
        },
      ]}
    />
  );
}
