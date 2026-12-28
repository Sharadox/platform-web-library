import { LOCATIONS, WAREHOUSES } from "../../test-fixture/stock-fixture";

/** The workshop's labels, as `warehouse-label-read` answers them. */
export const LABEL_RESULTS = {
  "warehouse-read": WAREHOUSES[0],
  "warehouse-label-read": {
    items: LOCATIONS.filter((location) => location.warehouseIdentifier === "workshop").map((location) => ({
      storageLocationId: location.id,
      labelCode: location.labelCode,
      address: `https://platform.luispiresdecor.com/s/${location.labelCode}`,
      code: location.code,
      warehouseIdentifier: location.warehouseIdentifier,
      svg: "",
    })),
  },
};
