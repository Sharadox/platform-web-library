import { LabelSheet as StockLabelSheet } from "@sharadox/stock-web-library/label-sheet";
import styles from "./index.module.scss";
import type { LabelSheetProperties } from "@sharadox/platform-web-library/label-sheet/type";

/**
 * The address an item's (or a location's) QR label holds: the platform's short scan address, `/s/<code>`, which
 * opens what the code names.
 *
 * @example
 * itemLabelAddress("https://platform.example.com", "7K3M9QXZ"); // "https://platform.example.com/s/7K3M9QXZ"
 */
export function itemLabelAddress(siteAddress: string, labelCode: string): string {
  return `${siteAddress.replace(/\/+$/, "")}/s/${labelCode}`;
}

/**
 * Printable item labels: stock-web-library's A4 label sheet (24 a sheet, each with its QR code from
 * qr-code-web-library), each label's QR code holding the platform's scan address of the item's code, its title (the
 * job's number), the words under it and the code to type when the camera can't read it, with Print.
 *
 * @example
 * <LabelSheet locale="en" siteAddress="https://platform.example.com" labels={[{ labelCode: "7K3M9QXZ", title: "2027-0012", subtitle: "Ferreira · Sofa" }]} />
 */
export function LabelSheet({ locale, siteAddress, labels, title }: LabelSheetProperties) {
  // stock-web-library centers its sheet inside a scrolling box, which hides the sheet's start on a phone: the
  // wrapper keeps it centered only while it fits ("safe" centering), so a phone scrolls from the first label.
  return (
    <div className={styles.sheet}>
      <StockLabelSheet
        locale={locale}
        {...(title ? { title } : {})}
        labels={labels.map((label) => ({
          key: label.labelCode,
          address: itemLabelAddress(siteAddress, label.labelCode),
          title: label.title,
          code: label.labelCode,
          ...(label.subtitle ? { subtitle: label.subtitle } : {}),
        }))}
      />
    </div>
  );
}
