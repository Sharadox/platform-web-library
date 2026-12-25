import { LabelView } from "@sharadox/platform-web-library/label-view";
import type { StorageLocationLabel } from "@sharadox/platform-web-library/label-view/type";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import type { WarehouseLabelPageProperties } from "@sharadox/platform-web-library/warehouse-label-page/type";

/**
 * A warehouse's label sheet (`/<locale>/stock/label/<warehouse id>`, Print Labels on the Stock page): every storage
 * location's QR label (`warehouse-label-read`) on A4 sheets, titled with the warehouse's name (`warehouse-read`), to
 * print and stick on the shelves.
 *
 * @example
 * // src/app/[locale]/(platform)/stock/label/[warehouse]/page.tsx
 * <WarehouseLabelPage screen={screen} warehouseId={(await params).warehouse} />
 */
export function WarehouseLabelPage({ screen, warehouseId }: WarehouseLabelPageProperties) {
  const { locale, words } = screen;
  return (
    <PlatformSection
      id="label"
      title={say(STOCK_AREA_WORDS.section.label, locale)}
      description={null}
      hideTitle
      loading={say(PLATFORM_WORDS.common.loading, locale)}
      unavailable={say(PLATFORM_WORDS.common.unavailable, locale)}
    >
      <LabelView
        locale={locale}
        words={words}
        warehouse={screen.read<{ identifier: string }>("warehouse-read", { warehouseId })}
        labels={screen
          .read<{ items: StorageLocationLabel[] }>("warehouse-label-read", { warehouseId })
          .then((page) => page.items)}
      />
    </PlatformSection>
  );
}
