import type { ReactNode } from "react";
import type { PlatformLocale } from "@sharadox/platform-web-library/platform-words/type";

export interface ConfigurationAddProperties {
  locale: PlatformLocale;
  /** The button's words, and the form's title ("Add Tax Rate"). */
  label: string;
  /** What adding one does, under the form's title. */
  note: string;
  /** The form's named fields, each given the refusal placed on it (`errorOn("identifier")`). */
  fields: (errorOn: (field: string) => string | null) => ReactNode;
  /** The field a refusal is about, or null for one about no field (shown under the form). */
  refusalField?: (refusal: string) => string | null;
  /** Adds what the form says: the refusal's words, or null once added. */
  onSave: (form: FormData) => Promise<string | null>;
}
