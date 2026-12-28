import type {
  StockItem,
  StorageLocation,
  StorageLocationStock,
  SupplierOrder,
  Warehouse,
} from "@sharadox/stock-web-library/stock/type";

/** Ids that read like UUIDv7s, numbered. */
export const fixtureId = (number: number) => `0193b6f2-0000-7000-8000-${String(number).padStart(12, "0")}`;

const euro = (amount: number) => ({ amount, currency: "EUR" });

export const SUPPLIER = {
  fabric: fixtureId(101),
  foam: fixtureId(102),
};
export const SUPPLIER_NAMES = [
  { id: SUPPLIER.fabric, name: "Tecidos Lusitânia — Fabrics, Linings and Trimmings Wholesale, Lda." },
  { id: SUPPLIER.foam, name: "Espumas do Algarve" },
];

const location = (number: number, warehouse: "workshop" | "showroom", code: string, labelCode: string) => ({
  id: fixtureId(number),
  warehouseId: warehouse === "workshop" ? fixtureId(1) : fixtureId(2),
  warehouseIdentifier: warehouse,
  code,
  position: number,
  labelCode,
});

/** The workshop's shelves and the showroom and office's, like Luis Pires Decor's two connected warehouses. */
export const LOCATIONS: StorageLocation[] = [
  location(11, "workshop", "A-01", "7K3M9QXZ"),
  location(12, "workshop", "A-02", "8D4N2PWR"),
  location(13, "workshop", "F-03", "9E5P3QXS"),
  location(21, "showroom", "S-01", "2A6Q4RYT"),
  location(22, "showroom", "S-02", "3B7R5SZV"),
];
export const WAREHOUSES: Warehouse[] = [
  { id: fixtureId(1), identifier: "workshop", addressId: null, locations: LOCATIONS.slice(0, 3) },
  { id: fixtureId(2), identifier: "showroom", addressId: null, locations: LOCATIONS.slice(3) },
];
export const WAREHOUSE_WORDS = {
  "platform.warehouse.workshop": "Workshop",
  "platform.warehouse.showroom": "Showroom and Office",
};

const place = (index: number, quantity: number) => ({
  storageLocationId: LOCATIONS[index]!.id,
  warehouseId: LOCATIONS[index]!.warehouseId,
  warehouseIdentifier: LOCATIONS[index]!.warehouseIdentifier,
  code: LOCATIONS[index]!.code,
  quantity,
});

export const ITEMS: StockItem[] = [
  {
    id: fixtureId(31),
    name: "Velvet Upholstery Fabric, Emerald Green, 140 cm Wide, Fire Retardant (Crib 5)",
    sku: "TEC-VEL-EME-140",
    unit: "meter",
    minimum: 20,
    suppliers: [{ supplierPartyId: SUPPLIER.fabric, reference: "VL-2231", unitCost: euro(2450) }],
    level: { onHand: 14.5, reserved: 6, free: 8.5, places: [place(2, 12.5), place(3, 2)] },
  },
  {
    id: fixtureId(32),
    name: "High-Resilience Foam 35 kg/m³, 10 cm",
    sku: "ESP-HR35-10",
    unit: "square-meter",
    minimum: 8,
    suppliers: [
      { supplierPartyId: SUPPLIER.foam, reference: "HR35-100", unitCost: euro(1890) },
      { supplierPartyId: SUPPLIER.fabric, reference: "F-35", unitCost: euro(2100) },
    ],
    level: { onHand: 3, reserved: 0, free: 3, places: [place(0, 3)] },
  },
  {
    id: fixtureId(33),
    name: "Brass Curtain Rail Brackets",
    sku: "CAL-SUP-LAT",
    unit: "piece",
    minimum: 30,
    suppliers: [],
    level: { onHand: 12, reserved: 4, free: 8, places: [place(1, 12)] },
  },
  {
    id: fixtureId(34),
    name: "Blackout Lining, White",
    sku: "TEC-FOR-BLK",
    unit: "meter",
    minimum: null,
    suppliers: [{ supplierPartyId: SUPPLIER.fabric, reference: "BL-01", unitCost: euro(690) }],
    level: { onHand: 48, reserved: 12, free: 36, places: [place(2, 40), place(4, 8)] },
  },
];

const day = (date: string) => new Date(`${date}T10:00:00Z`);

export const ORDERS: SupplierOrder[] = [
  {
    id: fixtureId(41),
    number: "PO-2027-0007",
    supplierPartyId: SUPPLIER.fabric,
    state: "partly-arrived",
    reference: "TL-88412",
    expectedOn: "2027-01-15",
    createdAt: day("2027-01-04"),
    placedAt: day("2027-01-05"),
    canceledAt: null,
    lines: [
      {
        id: fixtureId(51),
        supplierOrderId: fixtureId(41),
        stockItemId: ITEMS[0]!.id,
        quantity: 25,
        unitCost: euro(2450),
        arrivedQuantity: 10,
        state: "partly-arrived",
        arrivals: [
          { id: fixtureId(61), quantity: 10, storageLocationId: LOCATIONS[2]!.id, arrivedAt: day("2027-01-10") },
        ],
      },
      {
        id: fixtureId(52),
        supplierOrderId: fixtureId(41),
        stockItemId: ITEMS[3]!.id,
        quantity: 30,
        unitCost: euro(690),
        arrivedQuantity: 0,
        state: "pending",
        arrivals: [],
      },
    ],
    total: euro(81950),
  },
  {
    id: fixtureId(42),
    number: "PO-2027-0008",
    supplierPartyId: SUPPLIER.foam,
    state: "placed",
    reference: null,
    expectedOn: "2027-01-20",
    createdAt: day("2027-01-08"),
    placedAt: day("2027-01-08"),
    canceledAt: null,
    lines: [
      {
        id: fixtureId(53),
        supplierOrderId: fixtureId(42),
        stockItemId: ITEMS[1]!.id,
        quantity: 12,
        unitCost: euro(1890),
        arrivedQuantity: 0,
        state: "pending",
        arrivals: [],
      },
    ],
    total: euro(22680),
  },
];

export const LOCATION_STOCK: StorageLocationStock = {
  ...LOCATIONS[2]!,
  items: [
    { stockItemId: ITEMS[0]!.id, name: ITEMS[0]!.name, sku: ITEMS[0]!.sku, unit: "meter", quantity: 12.5 },
    { stockItemId: ITEMS[3]!.id, name: ITEMS[3]!.name, sku: ITEMS[3]!.sku, unit: "meter", quantity: 40 },
  ],
};
