import { LabelView } from "@sharadox/platform-web-library/label-view";
import type { StorageLocationLabel } from "@sharadox/platform-web-library/label-view/type";
import { PlatformSection } from "@sharadox/platform-web-library/platform-section";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import { STOCK_AREA_WORDS } from "@sharadox/platform-web-library/stock-area-words";
import { readAllowed } from "@sharadox/platform-web-library/allowed-read";
import { MayShow } from "@sharadox/platform-web-library/may-show";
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
  // The labels only for an account that may read stock: otherwise hidden, never asked.
  const seen = screen.may("stock", "read");
  return (
    <MayShow allowed={seen} loading={say(PLATFORM_WORDS.common.loading, locale)}>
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
          warehouse={readAllowed(seen, () => screen.read<{ identifier: string }>("warehouse-read", { warehouseId }), {
            identifier: "",
          })}
          labels={readAllowed(
            seen,
            () =>
              screen
                .read<{ items: StorageLocationLabel[] }>("warehouse-label-read", { warehouseId })
                .then((page) => page.items),
            [],
          )}
        />
      </PlatformSection>
    </MayShow>
  );
}
