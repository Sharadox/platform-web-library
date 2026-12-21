import { Text, View } from "@react-pdf/renderer";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import type {
  DocumentField,
  DocumentFieldGridProperties,
} from "@sharadox/platform-web-library/document-field-grid/type";

/** One detail in its half of a row. */
function Field({ field }: { field: DocumentField | undefined }) {
  return (
    <Text style={{ flex: 1 }}>
      {field && (
        <>
          <Text style={{ fontWeight: 700 }}>{field.label}</Text> · {field.value}
        </>
      )}
    </Text>
  );
}

/**
 * Details in two columns on alternating light stripes, row by row (a document's client block: Name, Email, Address
 * on the left; Date, Phone, NIF on the right).
 *
 * @example
 * <DocumentFieldGrid left={[{ label: "Name", value: "Ana Silva" }]} right={[{ label: "Date", value: "21/12/2026" }]} look={look} />
 */
export function DocumentFieldGrid({ left, right, look }: DocumentFieldGridProperties) {
  const rows = Math.max(left.length, right.length);
  return (
    <View style={{ marginBottom: PDF_STYLE.space.medium }}>
      {Array.from({ length: rows }, (_, index) => (
        <View
          key={index}
          wrap={false}
          style={{
            flexDirection: "row",
            gap: PDF_STYLE.space.medium,
            paddingVertical: PDF_STYLE.space.extraSmall + 1,
            paddingHorizontal: PDF_STYLE.space.small,
            backgroundColor: index % 2 === 0 ? look.stripeColor : PDF_STYLE.color.background,
          }}
        >
          <Field field={left[index]} />
          <Field field={right[index]} />
        </View>
      ))}
    </View>
  );
}
