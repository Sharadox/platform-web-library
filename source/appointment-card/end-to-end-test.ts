import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("appointment-card", { path: "/en/schedule" });
checkDialogsFit("appointment-card", ["Offer Slots", "Set Time", "Cancel Visit"], { path: "/en/schedule" });
