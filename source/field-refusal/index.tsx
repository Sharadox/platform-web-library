import styles from "./index.module.scss";
import type { FieldRefusalProperties } from "@sharadox/platform-web-library/field-refusal/type";

/**
 * A refusal said under a field that has no error of its own (a select, a group of checkboxes), as the interface's
 * text fields say theirs; nothing without one.
 *
 * @example
 * <Select name="taxRate" … />
 * <FieldRefusal error={errorOn("taxRate")} />
 */
export function FieldRefusal({ error, id }: FieldRefusalProperties) {
  if (!error) return null;
  return (
    <p id={id} className={styles.error} role="alert">
      {error}
    </p>
  );
}
