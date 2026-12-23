import { checkDialogsFit } from "../test-fixture/visual-harness/dialog-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("schedule-page", { path: "/en/schedule" });
checkDialogsFit("schedule-page", ["Offer Slots", "Set Time", "Cancel Visit"], { path: "/en/schedule" });
