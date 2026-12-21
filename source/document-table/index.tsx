import { Text, View } from "@react-pdf/renderer";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import type { DocumentTableColumn, DocumentTableProperties } from "@sharadox/platform-web-library/document-table/type";

const cell = ({ width = 1, align = "start" }: DocumentTableColumn) => ({
  flex: width,
  textAlign: align === "end" ? ("right" as const) : ("left" as const),
});

/**
 * A table with a header row in the bar's colors (repeated on each page it flows onto) over rows on alternating light
 * stripes, a row never split (without the header for a plain list); `note` rows (a line's discount, its fabric) smaller and gray.
 *
 * @example
 * <DocumentTable
 *   columns={[{ key: "item", label: "Item", width: 4 }, { key: "total", label: "Total", align: "end" }]}
 *   rows={[{ values: { item: "Sofa", total: "850,00 €" } }]}
 *   look={look}
 * />
 */
export function DocumentTable({ columns, rows, look, header = true }: DocumentTableProperties) {
  const row = {
    flexDirection: "row" as const,
    gap: PDF_STYLE.space.small,
    paddingVertical: PDF_STYLE.space.extraSmall + 1,
    paddingHorizontal: PDF_STYLE.space.small,
  };
  return (
    <View style={{ marginBottom: PDF_STYLE.space.medium }}>
      {header && (
        <View fixed style={{ ...row, backgroundColor: look.barColor }}>
          {columns.map((column) => (
            <Text key={column.key} style={{ ...cell(column), color: look.barTextColor, fontWeight: 700 }}>
              {column.label}
            </Text>
          ))}
        </View>
      )}
      {rows.map(({ values, note }, index) => (
        <View
          key={index}
          wrap={false}
          style={{
            ...row,
            backgroundColor: index % 2 === 1 ? look.stripeColor : PDF_STYLE.color.background,
            ...(note ? { fontSize: PDF_STYLE.fontSize.small, color: PDF_STYLE.color.label } : {}),
          }}
        >
          {columns.map((column) => (
            <Text key={column.key} style={cell(column)}>
              {values[column.key] ?? ""}
            </Text>
          ))}
        </View>
      ))}
    </View>
  );
}
