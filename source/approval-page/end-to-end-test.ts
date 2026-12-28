import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("approval-page", { path: "/en/work" });
checkDialogsFit("approval-page", ["Reject"], { path: "/en/work" });
