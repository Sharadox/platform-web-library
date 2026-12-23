import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("file-list", { path: "/en/job" });
checkDialogsFit("file-list", ["View Fabric sample 14.png"], { path: "/en/job" });
