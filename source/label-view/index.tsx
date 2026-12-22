"use client";
import { use } from "react";
import { LabelSheet } from "@sharadox/stock-web-library/label-sheet";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { say } from "@sharadox/platform-web-library/platform-words";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import type { LabelViewProperties } from "@sharadox/platform-web-library/label-view/type";

/**
 * A warehouse's storage locations' QR labels on A4 sheets (stock-web-library's `LabelSheet`, 24 to a sheet, with
 * Print): each with its location's code, the warehouse's name under it, and the short code to type. Reads its data
 * with `use()`, inside its page's section.
 *
 * @example
 * <LabelView locale="en" words={screen.words} warehouse={warehouse} labels={labels} />
 */
export function LabelView({ locale, words, warehouse, labels }: LabelViewProperties) {
  const warehouseName = configurationWord(words, "warehouse");
  const name = warehouseName(use(warehouse).identifier);
  return (
    <LabelSheet
      locale={locale}
      title={`${say(STOCK_AREA_WORDS.section.label, locale)} · ${name}`}
      labels={use(labels).map((label) => ({
        key: label.labelCode,
        address: label.address,
        title: label.code,
        subtitle: warehouseName(label.warehouseIdentifier),
        code: label.labelCode,
      }))}
    />
  );
}
