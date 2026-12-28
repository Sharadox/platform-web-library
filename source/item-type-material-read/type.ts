/** A material an item type usually needs, as the configuration declares it. */
export interface ItemTypeMaterial {
  itemTypeId: string;
  /** The item type's identifier. */
  itemType: string;
  /** Its place in the type's list, from 0. */
  position: number;
  required: boolean;
  /** The catalogue item's SKU it names, if any. */
  sku: string | null;
  /** The catalogue item of that SKU (case aside), once the catalogue has one. */
  stockItemId: string | null;
}
