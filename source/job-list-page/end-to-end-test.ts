import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("job-list-page", { path: "/en/job" });
checkDialogsFit("job-list-page", ["Add Job"], { path: "/en/job" });
