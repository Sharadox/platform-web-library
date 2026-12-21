import { allocateMoney } from "@sharadox/money-web-library/money-allocate";
import { subtractMoney } from "@sharadox/money-web-library/money-subtract";
import { taxFromGross } from "@sharadox/money-web-library/tax-from-gross";
import type { Money } from "@sharadox/money-web-library/money/type";
import type { InvoiceLineInput } from "@sharadox/invoice-web-library/invoice/type";
import type { JobTotals } from "@sharadox/work-web-library/job-total-calculate/type";

/** The providers' longest line description. */
const DESCRIPTION_LENGTH = 200;

/**
 * An invoice's lines for part of a job's total (a payment, a request): the job's lines, each taking its share of the
 * amount in proportion to what the client pays for it (`allocateMoney`, so the shares add up to the amount), one of
 * each at its tax rate. With prices including tax the share is the line's unit amount; without, its net (the tax the
 * provider adds brings it back to the share, within a cent per line). Lines left without a share are left out.
 *
 * @example
 * const lines = shareInvoiceLines(totals, createMoney(37_500, "EUR"));
 */
export function shareInvoiceLines(totals: JobTotals, amount: Money): InvoiceLineInput[] {
  const lines = totals.lines.filter((line) => line.total.amount > 0);
  if (lines.length === 0) return [];
  const shares = allocateMoney(
    amount,
    lines.map((line) => line.total.amount),
  );
  return lines.flatMap((line, index) => {
    const share = shares[index]!;
    if (share.amount <= 0) return [];
    return [
      {
        description: line.description.slice(0, DESCRIPTION_LENGTH),
        quantity: 1,
        unitAmount: totals.pricesIncludeTax ? share : subtractMoney(share, taxFromGross(share, line.taxBasisPoints)),
        taxRateBasisPoints: line.taxBasisPoints,
      },
    ];
  });
}
