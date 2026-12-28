import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("client-list-page", { path: "/en/client" });
checkDialogsFit("client-list-page", ["Add Client", "Add Supplier", "Add Referrer"], { path: "/en/client" });
