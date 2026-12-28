import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("quotation-page", { path: "/en/work" });
checkDialogsFit("quotation-page", ["Decline"], { path: "/en/work" });
