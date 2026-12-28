import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("finance-page", { path: "/en/finance" });
checkDialogsFit("finance-page", ["Cancel Request", "Refund"], { path: "/en/finance" });
