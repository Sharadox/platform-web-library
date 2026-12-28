"use client";
import { Suspense, use } from "react";
import { useRouter } from "next/navigation";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { Select } from "@sharadox/interface-web-library/select";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { MoneyField } from "@sharadox/money-web-library/money-field";
import { localeTag, writeMoney, writeRate } from "@sharadox/work-web-library/work-words";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { panelWords, saveConfiguration } from "@sharadox/platform-web-library/configuration-save";
import { FieldRefusal } from "@sharadox/platform-web-library/field-refusal";
import { placeRefusal } from "@sharadox/platform-web-library/refusal-place";
import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ItemTypeConfiguration } from "@sharadox/work-web-library/work-configuration-write/type";
import type { ItemTypeViewProperties } from "@sharadox/platform-web-library/item-type-view/type";

/** A base price as shown: its amount, "Priced by Hand" when it has none, nothing when hidden (null). */
const priceText = (type: ItemTypeConfiguration, locale: ItemTypeViewProperties["locale"]) => {
  const price = type.basePrice as ItemTypeConfiguration["basePrice"] | null;
  if (price === null) return "";
  return price ? writeMoney(price, locale) : say(CONFIGURATION_WORDS.field.noBasePrice, locale);
};

/** The item types, once they are there. */
function ItemTypeCards({ locale, words, configuration, writable, perform, currency }: ItemTypeViewProperties) {
  const router = useRouter();
  const read = use(configuration);
  const may = use(writable);
  if (read === null)
    return (
      <p role="note" className={styles.notice}>
        {say(PLATFORM_WORDS.common.unreadable, locale)}
      </p>
    );
  const { itemTypes, taxRates, defaultTaxRate } = read;
  if (itemTypes.length === 0) return <EmptyState compact title={say(CONFIGURATION_WORDS.notice.noItemTypes, locale)} />;
  const chosenRate = (type: ItemTypeConfiguration) => type.taxRate ?? defaultTaxRate;
  const rateName = (type: ItemTypeConfiguration) => {
    const rate = taxRates.find((one) => one.identifier === chosenRate(type));
    return rate
      ? `${configurationWord(words, "tax_rate")(rate.identifier)} (${writeRate(rate.basisPoints, locale)})`
      : "";
  };
  return (
    <ul className={styles.list}>
      {itemTypes.map((type) => (
        <li key={type.identifier} className={styles.item}>
          <Card
            title={configurationWord(words, "item_type")(type.identifier)}
            description={[
              say(CONFIGURATION_WORDS.unit[type.unit ?? "unit"], locale),
              say(CONFIGURATION_WORDS.withdrawal[type.withdrawal], locale),
            ].join(" · ")}
          >
            <EditablePanel
              words={panelWords(locale)}
              label={say(CONFIGURATION_WORDS.field.basePrice, locale)}
              view={[priceText(type, locale), rateName(type)].filter(Boolean).join(" · ")}
              {...(may && (type.basePrice as unknown) !== null ? {} : { editButton: () => null })}
              refusalField={placeRefusal(locale, {
                basePrice: ["price-invalid", "input"],
                taxRate: ["tax-rate-unknown"],
              })}
              fields={(_saved, errorOn) => (
                <div className={styles.fields}>
                  <MoneyField
                    name="basePrice"
                    label={say(CONFIGURATION_WORDS.field.basePrice, locale)}
                    hint={say(CONFIGURATION_WORDS.field.noBasePrice, locale)}
                    currency={currency}
                    locale={localeTag(locale)}
                    invalidError={say(PLATFORM_WORDS.refusal.input, locale)}
                    error={errorOn("basePrice")}
                    {...(type.basePrice ? { defaultValue: type.basePrice } : {})}
                  />
                  <Select
                    name="taxRate"
                    label={say(CONFIGURATION_WORDS.field.taxRate, locale)}
                    defaultValue={chosenRate(type) ?? ""}
                    options={taxRates.map((rate) => ({
                      value: rate.identifier,
                      label: `${configurationWord(words, "tax_rate")(rate.identifier)} (${writeRate(rate.basisPoints, locale)})`,
                    }))}
                  />
                  <FieldRefusal error={errorOn("taxRate")} />
                </div>
              )}
              onSave={async (form) => {
                const amount = String(form.get("basePrice"));
                const taxRate = String(form.get("taxRate"));
                const changed: ItemTypeConfiguration = {
                  identifier: type.identifier,
                  withdrawal: type.withdrawal,
                  tasks: type.tasks,
                  ...(type.unit ? { unit: type.unit } : {}),
                  ...(amount ? { basePrice: { amount: Number(amount), currency } } : {}),
                  ...(taxRate ? { taxRate } : {}),
                };
                const error = await saveConfiguration(perform, locale, "configuration-update", {
                  itemTypes: itemTypes.map((one) => (one === type ? changed : one)),
                });
                if (error === null) router.refresh();
                return error;
              }}
            />
          </Card>
        </li>
      ))}
    </ul>
  );
}

/**
 * The Configuration area's Item Types and Base Prices: one card per item type (its unit and right of withdrawal),
 * its base price (or Priced by Hand) and tax rate read-only with Edit, then Save and Cancel, saved through
 * `configuration-update` (the platform marks it edited, so preparing the platform again keeps it). A base price the
 * account may not see is drawn as nothing and isn't editable.
 *
 * @example
 * <ItemTypeView locale="en" words={screen.words} currency="EUR" configuration={configuration} writable={writable} perform={perform} />
 */
export function ItemTypeView(properties: ItemTypeViewProperties) {
  return (
    <Suspense fallback={<Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, properties.locale)} />}>
      <ItemTypeCards {...properties} />
    </Suspense>
  );
}
