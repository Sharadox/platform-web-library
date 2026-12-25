"use client";
import { Suspense, use, useMemo } from "react";
import { useRouter } from "next/navigation";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { EmptyState } from "@sharadox/interface-web-library/empty-state";
import { NumberField } from "@sharadox/interface-web-library/number-field";
import { useOptimisticList } from "@sharadox/interface-web-library/optimistic-list";
import { useScreenAction } from "@sharadox/interface-web-library/screen-action";
import { Skeleton } from "@sharadox/interface-web-library/skeleton";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { localeTag, writeRate } from "@sharadox/work-web-library/work-words";
import { configurationWord } from "@sharadox/platform-web-library/configuration-word";
import { panelWords, saveConfiguration } from "@sharadox/platform-web-library/configuration-save";
import { placeRefusal } from "@sharadox/platform-web-library/refusal-place";
import { platformActionWords } from "@sharadox/platform-web-library/platform-action-words";
import { toScreenAnswer } from "@sharadox/platform-web-library/platform-screen-answer";
import { CONFIGURATION_WORDS } from "@sharadox/platform-web-library/configuration-words";
import { PLATFORM_WORDS, say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";
import type { TaxRateViewProperties } from "@sharadox/platform-web-library/tax-rate-view/type";

/** A configuration identifier: lowercase words and digits joined by hyphens. */
const IDENTIFIER = /^[a-z0-9]+(-[a-z0-9]+)*$/;

/** The refusals each field of a rate takes: a percentage the work refuses, or a form it can't read. */
const RATE_REFUSALS = { percentage: ["tax-rate-invalid", "input"] } as const;

/** The rate field, as a percentage (two decimals), read back in basis points, with the refusal about it. */
const rateField = (locale: PlatformLocale, error: string | null, basisPoints?: number) => (
  <NumberField
    name="percentage"
    label={say(CONFIGURATION_WORDS.field.rate, locale)}
    words={{
      decrease: say(CONFIGURATION_WORDS.field.decrease, locale),
      increase: say(CONFIGURATION_WORDS.field.increase, locale),
    }}
    locale={localeTag(locale)}
    min={0}
    max={100}
    step={0.01}
    stepper={false}
    suffix="%"
    defaultValue={basisPoints === undefined ? null : basisPoints / 100}
    error={error}
  />
);
const basisPointsOf = (form: FormData) => Math.round(Number(form.get("percentage") || 0) * 100);

/** The tax rates, once they are there. */
function TaxRateCards({ locale, words, configuration, writable, perform }: TaxRateViewProperties) {
  const router = useRouter();
  const read = use(configuration);
  const may = use(writable);
  const run = useScreenAction(useMemo(() => platformActionWords(locale), [locale]));
  const rates = useOptimisticList(read?.taxRates ?? [], (rate) => rate.identifier);
  if (read === null)
    return (
      <p role="note" className={styles.notice}>
        {say(PLATFORM_WORDS.common.unreadable, locale)}
      </p>
    );
  const { taxRates, defaultTaxRate } = read;
  // Gone at once with a loader on its Delete, back with the refusal in words when refused; the page read again once
  // done.
  const remove = async (identifier: string) => {
    const done = await rates.remove(identifier, () =>
      run(
        () => toScreenAnswer(perform("tax-rate-delete", { identifier })),
        say(CONFIGURATION_WORDS.action.deleted, locale),
      ),
    );
    if (done) router.refresh();
  };
  const save = async (changed: typeof taxRates) => {
    const error = await saveConfiguration(perform, locale, "configuration-update", { taxRates: changed });
    if (error === null) router.refresh();
    return error;
  };
  return (
    <div className={styles.fields}>
      {may && (
        <Card>
          <EditablePanel
            words={panelWords(locale)}
            label={say(CONFIGURATION_WORDS.action.addTaxRate, locale)}
            view={say(CONFIGURATION_WORDS.notice.addTaxRate, locale)}
            editLabel={say(CONFIGURATION_WORDS.action.addTaxRate, locale)}
            refusalField={placeRefusal(locale, {
              identifier: [
                CONFIGURATION_WORDS.notice.identifierInvalid,
                CONFIGURATION_WORDS.notice.taken,
                "identifier-invalid",
                "identifier-duplicate",
              ],
              ...RATE_REFUSALS,
            })}
            fields={(_saved, errorOn) => (
              <div className={styles.fields}>
                <TextField
                  name="identifier"
                  label={say(CONFIGURATION_WORDS.field.identifier, locale)}
                  hint={say(CONFIGURATION_WORDS.field.identifierHint, locale)}
                  autoComplete="off"
                  required
                  error={errorOn("identifier")}
                />
                {rateField(locale, errorOn("percentage"))}
              </div>
            )}
            onSave={async (form) => {
              const identifier = String(form.get("identifier")).trim();
              if (!IDENTIFIER.test(identifier)) return say(CONFIGURATION_WORDS.notice.identifierInvalid, locale);
              if (taxRates.some((rate) => rate.identifier === identifier))
                return say(CONFIGURATION_WORDS.notice.taken, locale);
              return save([...taxRates, { identifier, basisPoints: basisPointsOf(form) }]);
            }}
          />
        </Card>
      )}
      {rates.items.length === 0 ? (
        <EmptyState compact title={say(CONFIGURATION_WORDS.notice.noTaxRates, locale)} />
      ) : (
        <ul className={styles.list}>
          {rates.items.map(({ item: rate, pending }) => (
            <li key={rate.identifier} className={styles.item} aria-busy={pending || undefined}>
              <Card
                title={configurationWord(words, "tax_rate")(rate.identifier)}
                description={null}
                {...(rate.identifier === defaultTaxRate
                  ? {
                      description: (
                        <StatusBadge tone="accent">{say(CONFIGURATION_WORDS.field.default, locale)}</StatusBadge>
                      ),
                    }
                  : {})}
              >
                <EditablePanel
                  words={panelWords(locale)}
                  label={say(CONFIGURATION_WORDS.field.rate, locale)}
                  view={writeRate(rate.basisPoints, locale)}
                  {...(may ? {} : { editButton: () => null })}
                  {...(may && rate.identifier !== defaultTaxRate
                    ? {
                        extra: (
                          <Button
                            look="secondary"
                            icon="trash"
                            pending={pending}
                            pendingLabel={say(CONFIGURATION_WORDS.action.deleting, locale)}
                            onClick={() => void remove(rate.identifier)}
                          >
                            {say(CONFIGURATION_WORDS.action.delete, locale)}
                          </Button>
                        ),
                      }
                    : {})}
                  refusalField={placeRefusal(locale, RATE_REFUSALS)}
                  fields={(_saved, errorOn) => rateField(locale, errorOn("percentage"), rate.basisPoints)}
                  onSave={(form) =>
                    save(taxRates.map((one) => (one === rate ? { ...rate, basisPoints: basisPointsOf(form) } : one)))
                  }
                />
              </Card>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

/**
 * The Configuration area's Tax Rates: Add Tax Rate first (an identifier, its name coming from the configuration's
 * words, and a percentage), then one card per rate (the default one marked) with its percentage read-only, Edit,
 * then Save and Cancel, saved through `configuration-update`; every rate but the default has Delete
 * (`tax-rate-delete`: gone at once, back with the refusal in words while the rate is in use).
 *
 * @example
 * <TaxRateView locale="en" words={screen.words} configuration={configuration} writable={writable} perform={perform} />
 */
export function TaxRateView(properties: TaxRateViewProperties) {
  return (
    <Suspense fallback={<Skeleton shape="card" label={say(PLATFORM_WORDS.common.loading, properties.locale)} />}>
      <TaxRateCards {...properties} />
    </Suspense>
  );
}
