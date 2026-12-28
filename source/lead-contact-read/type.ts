/** Who a lead is from, as its text says (a booking's lines `Nome:`, `Email:`, `Telefone:`), each null when it doesn't. */
export interface LeadContact {
  name: string | null;
  email: string | null;
  telephone: string | null;
}
