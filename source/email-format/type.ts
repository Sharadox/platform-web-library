import type { Money } from "@sharadox/money-web-library/money/type";

/** How an email writes amounts, days and times in its language and the company's time zone. */
export interface EmailFormat {
  money: (money: Money) => string;
  /** A day (`2027-01-10`) or an instant's day in the company's time zone, `dd/mm/yyyy`. */
  day: (day: string | Date) => string;
  /** An instant's time in the company's time zone, `hh:mm`. */
  time: (instant: Date) => string;
}
