import { MaterialLocation } from "@sharadox/platform-web-library/material-location";
import { storageLocationPath } from "@sharadox/platform-web-library/storage-location-path";

/** A material in every state: arrived on a shelf, partly, on its way, in stock and short. */
export default function MaterialLocationFixture() {
  return (
    <>
      <MaterialLocation
        locale="en"
        name="Natural Belgian Linen, Heavyweight Upholstery Grade, Roll 3 of 4"
        quantity="14.5 m"
        state="arrived"
        warehouse="Workshop"
        code="F-03"
        href={storageLocationPath("en", "7K3MQXZ9")}
      />
      <MaterialLocation
        locale="en"
        name="Brass Upholstery Nails"
        quantity="400 pcs"
        state="partly-arrived"
        expectedOn="2027-01-12"
        warehouse="Showroom and Office"
        code="B-12"
        href={storageLocationPath("en", "4HZ2W8PQ")}
      />
      <MaterialLocation locale="en" name="Velvet, Emerald" quantity="6 m" state="pending" expectedOn="2027-01-20" />
      <MaterialLocation
        locale="en"
        name="High-Resilience Foam"
        quantity="2 m²"
        state="in-stock"
        warehouse="Workshop"
        code="A-01"
      />
      <MaterialLocation
        locale="en"
        name="Piping Cord, 6 mm"
        quantity="30 m"
        state="short"
        warehouse="Workshop"
        code="C-07"
      />
    </>
  );
}
