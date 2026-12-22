/** The fields that are worked out from prices, nulled with them. */
const PRICED_FIELDS: ReadonlySet<string> = new Set(["marginBasisPoints"]);

const isMoney = (value: object) =>
  Object.keys(value).length === 2 &&
  typeof (value as { amount?: unknown }).amount === "number" &&
  typeof (value as { currency?: unknown }).currency === "string";

/**
 * An operation's output without its prices, for a caller without `price:read` (the workshop's Roles): every amount of
 * money (`{ amount, currency }`) becomes null, every margin (`marginBasisPoints`, a ratio of prices that tells them)
 * too, and every `discounts` list is emptied, wherever they are. Dates and everything else stay as they are.
 *
 * @example
 * redactPrices({ unitPrice: { amount: 5000, currency: "EUR" }, quantity: 2 }); // { unitPrice: null, quantity: 2 }
 */
export function redactPrices<Value>(value: Value): Value {
  if (Array.isArray(value)) return value.map(redactPrices) as Value;
  if (value === null || typeof value !== "object" || value instanceof Date) return value;
  if (isMoney(value)) return null as Value;
  return Object.fromEntries(
    Object.entries(value).map(([key, entry]) => [
      key,
      key === "discounts" ? [] : PRICED_FIELDS.has(key) ? null : redactPrices(entry),
    ]),
  ) as Value;
}
