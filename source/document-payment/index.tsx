import { Text, View } from "@react-pdf/renderer";
import { createQrCodeMatrix } from "@sharadox/qr-code-web-library/qr-code-matrix";
import { drawQrCodePath } from "@sharadox/qr-code-web-library/qr-code-path";
import { PdfQrCode } from "@sharadox/pdf-web-library/pdf-qr-code";
import { PDF_STYLE } from "@sharadox/pdf-web-library/pdf-style";
import type { DocumentPaymentProperties } from "@sharadox/platform-web-library/document-payment/type";

/**
 * A document's payment block, kept on one page: its title in bold and its lines on the left, then the online address
 * under its gray sentence; the address's QR code on the right, to open it with a phone.
 *
 * @example
 * <DocumentPayment title="Payment" lines={["50% · On Acceptance · €451.25"]} online={{ text: "Pay online:", address }} />
 */
export function DocumentPayment({ title, lines, online }: DocumentPaymentProperties) {
  return (
    <View wrap={false} style={{ flexDirection: "row", gap: PDF_STYLE.space.large, alignItems: "flex-start" }}>
      <View style={{ flex: 1, gap: PDF_STYLE.space.extraSmall }}>
        <Text style={{ fontWeight: 700 }}>{title}</Text>
        {lines.map((line, index) => (
          <Text key={index}>{line}</Text>
        ))}
        <Text style={{ marginTop: PDF_STYLE.space.small, color: PDF_STYLE.color.label }}>{online.text}</Text>
        <Text>{online.address}</Text>
      </View>
      <PdfQrCode drawing={drawQrCodePath(createQrCodeMatrix(online.address))} width={80} />
    </View>
  );
}
