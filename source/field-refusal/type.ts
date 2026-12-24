export interface FieldRefusalProperties {
  /** The refusal about the field (the editing panel's `errorOn(name)`), or null for none. */
  error: string | null;
  /** Its id, for the field's `aria-describedby`. */
  id?: string;
}
