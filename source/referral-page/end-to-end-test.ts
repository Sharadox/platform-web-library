import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("referral-page", { path: "/en/referral" });
checkDialogsFit("referral-page", ["Cancel Commission"], { path: "/en/referral" });
