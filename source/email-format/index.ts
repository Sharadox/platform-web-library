import { formatMoney } from "@sharadox/money-web-library/money-format";
import { writeDocumentDate } from "@sharadox/platform-web-library/document-date-write";
import { readDocumentWords } from "@sharadox/platform-web-library/document-words";
import type { EmailFormat } from "@sharadox/platform-web-library/email-format/type";

/**
 * How an email in `locale` writes amounts (`451,25 €`), days (`10/01/2027`) and times (`10:05`), instants read in the
 * company's time zone.
 *
 * @example
 * const format = createEmailFormat("pt", configuration.company.timeZone);
 * format.money(request.amount);
 */
export function createEmailFormat(locale: string, timeZone: string): EmailFormat {
  const tag = readDocumentWords(locale).locale;
  const clock = new Intl.DateTimeFormat(tag, { hour: "2-digit", minute: "2-digit", hourCycle: "h23", timeZone });
  return {
    money: (money) => formatMoney(money, tag),
    day: (day) => writeDocumentDate(day, tag, timeZone),
    time: (instant) => clock.format(instant),
  };
}
