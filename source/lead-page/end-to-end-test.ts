import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("lead-page", { path: "/en/lead" });
checkDialogsFit("lead-page", ["Add Lead", "Follow Up", "Mark as Lost"], { path: "/en/lead" });
