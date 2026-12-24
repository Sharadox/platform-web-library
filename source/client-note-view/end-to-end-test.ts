import { checkNothingCut } from "../test-fixture/visual-harness/cut-check";
import { checkScreenLook } from "../test-fixture/visual-harness/look-check";

checkScreenLook("client-note-view", { path: "/pt/client/0193f0a0-0000-7000-8000-0000000000a1" });
checkNothingCut("client-note-view", { path: "/pt/client/0193f0a0-0000-7000-8000-0000000000a1" });
