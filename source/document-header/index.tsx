import { Image, Text, View } from "@react-pdf/renderer";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import type { DocumentHeaderProperties } from "@sharadox/platform-web-library/document-header/type";

/**
 * The top of a company's document: its logo on the left (its name in bold when it has none), and on the right the
 * company block, one line each, a bold label, a middle dot and the value.
 *
 * @example
 * <DocumentHeader logo={branding.logo} name="Example Workshop" lines={[{ label: "Website", value: "example.com" }]} />
 */
export function DocumentHeader({ logo, name, lines }: DocumentHeaderProperties) {
  return (
    <View
      style={{
        flexDirection: "row",
        justifyContent: "space-between",
        alignItems: "flex-start",
        gap: PDF_STYLE.space.large,
        marginBottom: PDF_STYLE.space.medium,
      }}
    >
      {logo ? (
        <Image
          src={{ data: Buffer.from(logo.light), format: "png" }}
          style={{ width: logo.width, height: logo.height }}
        />
      ) : (
        <Text style={{ fontSize: PDF_STYLE.fontSize.title, fontWeight: 700 }}>{name}</Text>
      )}
      <View style={{ alignItems: "flex-end", gap: PDF_STYLE.space.extraSmall, flexShrink: 1 }}>
        {lines.map(({ label, value }) => (
          <Text key={label} style={{ fontSize: PDF_STYLE.fontSize.small, textAlign: "right" }}>
            <Text style={{ fontWeight: 700 }}>{label}</Text> · {value}
          </Text>
        ))}
      </View>
    </View>
  );
}
