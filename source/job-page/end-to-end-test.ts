import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("job-page", { path: "/en/job" });
checkDialogsFit("job-page", ["Cancel Request", "Refund"], { path: "/en/job" });
