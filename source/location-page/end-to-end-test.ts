import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("location-page", { path: "/en/stock" });
checkDialogsFit("location-page", ["Move Here"], { path: "/en/stock" });
