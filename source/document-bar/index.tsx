import { Text, View } from "@react-pdf/renderer";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import type { DocumentBarProperties } from "@sharadox/platform-web-library/document-bar/type";

/**
 * A full-width bar with a title in bold, in the look's bar colors (white on black): a document's title
 * ("Quotation · 53") or a part's ("Terms & Conditions"). It never stays alone at a page's bottom.
 *
 * @example
 * <DocumentBar title="Quotation · LPD-2027-0001" look={look} />
 */
export function DocumentBar({ title, look }: DocumentBarProperties) {
  return (
    <View
      minPresenceAhead={48}
      style={{
        backgroundColor: look.barColor,
        paddingVertical: PDF_STYLE.space.small,
        paddingHorizontal: PDF_STYLE.space.small,
        marginBottom: PDF_STYLE.space.small,
      }}
    >
      <Text style={{ color: look.barTextColor, fontSize: PDF_STYLE.fontSize.heading, fontWeight: 700 }}>{title}</Text>
    </View>
  );
}
