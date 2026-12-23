/** The site's phone menu, as the page has it now (`usePhoneMenu`). */
export interface PhoneMenu {
  /** Whether its toggle (`[data-menu-toggle]`) shows: the bar has folded its links into the menu. */
  shown: boolean;
  /** Its slot (`[data-menu-slot]`), while the menu is open: where a page's own menu goes. */
  slot: Element | null;
  /** Closes the menu (its toggle, while open). */
  close: () => void;
}
