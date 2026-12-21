/** Which labels to print: items' (by id) and storage locations' (by id), in the order given. */
export interface LabelSelection {
  itemIds?: readonly string[];
  storageLocationIds?: readonly string[];
}
