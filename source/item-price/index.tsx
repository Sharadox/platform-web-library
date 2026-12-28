"use client";
import { use, useState } from "react";
import { Button } from "@sharadox/interface-web-library/button";
import { Card } from "@sharadox/interface-web-library/card";
import { EditablePanel } from "@sharadox/interface-web-library/editable-field";
import { NumberField } from "@sharadox/interface-web-library/number-field";
import { Select } from "@sharadox/interface-web-library/select";
import { StatusBadge } from "@sharadox/interface-web-library/status-badge";
import { TextField } from "@sharadox/interface-web-library/text-field";
import { MoneyField } from "@sharadox/money-web-library/money-field";
import { localeTag, writeMoney, writeQuantity, writeRate } from "@sharadox/work-web-library/work-words";
import { useJobAction, useJobSave } from "@sharadox/platform-web-library/job-action";
import { JOB_WORDS } from "@sharadox/platform-web-library/job-words";
import { MoneySummary } from "@sharadox/platform-web-library/money-summary";
import { say } from "@sharadox/platform-web-library/platform-words";
import styles from "./index.module.scss";
import type { ItemPriceProperties } from "@sharadox/platform-web-library/item-price/type";

/**
 * An item's price and discounts: its line as the client pays it (quantity × unit price, its discounts, its share of
 * the job's discounts, VAT and total, from `job-total-read`); its unit price read-only with Edit (`item-price-set`),
 * marked when typed by staff, with Reset to Base Price (`item-price-reset`); its discounts with Remove (gone at once,
 * back when refused: `discount-delete`) and Add Discount, a percentage or a fixed amount (`discount-create`).
 *
 * @example
 * <ItemPrice locale="en" perform={perform} currency="EUR" item={item} totals={totals} mayWrite={screen.may("price", "write")} />
 */
export function ItemPrice({ locale, perform, currency, item: itemPromise, totals, mayWrite }: ItemPriceProperties) {
  const item = use(itemPromise);
  const line = use(totals)?.lines.find((candidate) => candidate.itemId === item.id);
  const write = use(mayWrite);
  const run = useJobAction(locale);
  const save = useJobSave(locale);
  const [removed, setRemoved] = useState<string[]>([]);
  const [adding, setAdding] = useState(false);
  const [kind, setKind] = useState("percentage");
  const [description, setDescription] = useState("");
  const [value, setValue] = useState<number | null>(null);
  const [pending, setPending] = useState(false);
  const tag = localeTag(locale);
  const remove = async (discountId: string) => {
    setRemoved((known) => [...known, discountId]);
    const done = await run(
      () => perform("discount-delete", { discountId }),
      say(JOB_WORDS.item.discountRemoved, locale),
    );
    if (!done) setRemoved((known) => known.filter((id) => id !== discountId));
  };
  const add = async () => {
    setPending(true);
    const amount =
      kind === "percentage" ? { basisPoints: Math.round(value! * 100) } : { amount: Math.round(value! * 100) };
    const done = await run(
      () => perform("discount-create", { itemId: item.id, description: description.trim(), ...amount }),
      say(JOB_WORDS.item.discountAdded, locale),
    );
    setPending(false);
    if (!done) return;
    setAdding(false);
    setDescription("");
    setValue(null);
  };
  const discounts = item.discounts.filter((discount) => !removed.includes(discount.id));
  return (
    <div className={styles.price}>
      <Card>
        <MoneySummary
          locale={locale}
          caption={say(JOB_WORDS.item.line, locale)}
          empty={say(JOB_WORDS.item.noPrice, locale)}
          lines={
            line
              ? [
                  {
                    key: "line",
                    label: say(JOB_WORDS.item.line, locale),
                    detail: line.unitAmount
                      ? `${writeQuantity(line.quantity, item.unit, locale)} × ${writeMoney(line.unitAmount, locale)}`
                      : writeQuantity(line.quantity, item.unit, locale),
                    amount: line.amount,
                    discounts: line.discounts.map((discount) => ({
                      key: discount.discountId,
                      label: discount.description,
                      amount: discount.amount,
                    })),
                  },
                ]
              : []
          }
          discounts={
            line?.jobDiscount?.amount
              ? [{ key: "job", label: say(JOB_WORDS.money.jobDiscount, locale), amount: line.jobDiscount }]
              : []
          }
          taxes={
            line
              ? [
                  {
                    key: "tax",
                    label: `${say(JOB_WORDS.money.vat, locale)} ${writeRate(line.taxBasisPoints, locale)}`,
                    amount: line.tax,
                  },
                ]
              : []
          }
          totals={
            line ? [{ key: "total", label: say(JOB_WORDS.money.total, locale), amount: line.total, strong: true }] : []
          }
        />
      </Card>
      <EditablePanel
        words={{
          edit: say(JOB_WORDS.common.edit, locale),
          save: say(JOB_WORDS.common.save, locale),
          cancel: say(JOB_WORDS.common.cancel, locale),
          saving: say(JOB_WORDS.common.saving, locale),
          saved: say(JOB_WORDS.item.priceSaved, locale),
        }}
        label={say(JOB_WORDS.item.unitPrice, locale)}
        view={item.unitPrice ? writeMoney(item.unitPrice, locale) : say(JOB_WORDS.item.noPrice, locale)}
        note={
          <StatusBadge tone={item.priceManual ? "warning" : "neutral"}>
            {say(item.priceManual ? JOB_WORDS.item.priceManual : JOB_WORDS.item.priceBase, locale)}
          </StatusBadge>
        }
        editButton={({ onClick, ...button }) => (
          <Button {...button} disabled={!write} onClick={onClick}>
            {say(JOB_WORDS.common.edit, locale)}
          </Button>
        )}
        fields={
          <MoneyField
            label={say(JOB_WORDS.item.unitPrice, locale)}
            name="unitAmount"
            currency={currency}
            locale={tag}
            {...(item.unitPrice ? { defaultValue: item.unitPrice } : {})}
            invalidError={say(JOB_WORDS.item.priceInvalid, locale)}
            required
          />
        }
        onSave={(form) =>
          save([() => perform("item-price-set", { itemId: item.id, unitAmount: Number(form.get("unitAmount")) })])
        }
      />
      {item.priceManual && write && (
        <div className={styles.reset}>
          <Button
            look="secondary"
            icon="refresh"
            onClick={() =>
              void run(() => perform("item-price-reset", { itemId: item.id }), say(JOB_WORDS.item.priceReset, locale))
            }
          >
            {say(JOB_WORDS.item.resetPrice, locale)}
          </Button>
        </div>
      )}
      <Card title={say(JOB_WORDS.item.discounts, locale)} description={say(JOB_WORDS.item.discountsText, locale)}>
        <div className={styles.discounts}>
          {!adding && (
            <div className={styles.top}>
              <Button look="secondary" icon="plus" disabled={!write} onClick={() => setAdding(true)}>
                {say(JOB_WORDS.item.addDiscount, locale)}
              </Button>
            </div>
          )}
          {adding && (
            <div className={styles.form}>
              <TextField
                label={say(JOB_WORDS.item.discountDescription, locale)}
                value={description}
                maxLength={200}
                onChange={(event) => setDescription(event.target.value)}
              />
              <Select
                label={say(JOB_WORDS.item.discountKind, locale)}
                options={[
                  { value: "percentage", label: say(JOB_WORDS.item.percentage, locale) },
                  { value: "amount", label: say(JOB_WORDS.item.fixedAmount, locale) },
                ]}
                value={kind}
                onChange={setKind}
              />
              <NumberField
                label={say(JOB_WORDS.item.discountValue, locale)}
                words={{
                  decrease: say(JOB_WORDS.common.decrease, locale),
                  increase: say(JOB_WORDS.common.increase, locale),
                }}
                value={value}
                onChange={setValue}
                min={0.01}
                step={0.01}
                locale={tag}
                stepper={false}
                suffix={kind === "percentage" ? "%" : currency}
              />
              <div className={styles.buttons}>
                <Button look="secondary" onClick={() => setAdding(false)}>
                  {say(JOB_WORDS.common.cancel, locale)}
                </Button>
                <Button
                  look="primary"
                  icon="plus"
                  disabled={!description.trim() || value === null}
                  pending={pending}
                  pendingLabel={say(JOB_WORDS.common.adding, locale)}
                  onClick={() => void add()}
                >
                  {say(JOB_WORDS.common.add, locale)}
                </Button>
              </div>
            </div>
          )}
          {discounts.length === 0 ? (
            <p className={styles.soft}>{say(JOB_WORDS.item.noDiscounts, locale)}</p>
          ) : (
            <ul aria-label={say(JOB_WORDS.item.discounts, locale)} className={styles.list}>
              {discounts.map((discount) => (
                <li key={discount.id} className={styles.discount}>
                  <span className={styles.words}>{discount.description}</span>
                  <span className={styles.value}>
                    {discount.basisPoints !== null
                      ? writeRate(discount.basisPoints, locale)
                      : discount.amount && writeMoney(discount.amount, locale)}
                  </span>
                  {write && (
                    <Button
                      look="secondary"
                      icon="trash"
                      aria-label={`${say(JOB_WORDS.item.removeDiscount, locale)} ${discount.description}`}
                      onClick={() => void remove(discount.id)}
                    >
                      {say(JOB_WORDS.item.removeDiscount, locale)}
                    </Button>
                  )}
                </li>
              ))}
            </ul>
          )}
        </div>
      </Card>
    </div>
  );
}
