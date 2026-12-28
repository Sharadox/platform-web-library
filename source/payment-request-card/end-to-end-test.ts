import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("payment-request-card", { path: "/en/finance" });
checkDialogsFit("payment-request-card", ["Cancel Request"], { path: "/en/finance" });
