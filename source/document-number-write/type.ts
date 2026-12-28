/**
 * How a document's number is written before the number itself: its full name in the reader's language (`name`:
 * "Orçamento 2027/1", "Quotation 2027/1"), or its code, the same in every language (`code`: "OR 2027/1").
 */
export type NumberingStyle = "name" | "code";

/** The documents the platform numbers itself (an invoice's number is its invoicing provider's, code and all). */
export type DocumentNumberType = "quotation" | "payment-request";
