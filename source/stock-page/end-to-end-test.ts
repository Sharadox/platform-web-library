import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("stock-page", { path: "/en/stock" });
checkDialogsFit("stock-page", ["Add Item", "Record Arrival", "Cancel Order", "New Supplier Order"], {
  path: "/en/stock",
});
