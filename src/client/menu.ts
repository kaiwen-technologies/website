import { setUpDialog } from "./dialog.ts";

export function setUpMenu() {
  const dialog = document.querySelector<HTMLDialogElement>("[data-menu]");
  if (!dialog) return;
  const open = setUpDialog(dialog);
  document.querySelector("[data-menu-open]")?.addEventListener("click", open);
  dialog.querySelector("[data-menu-close]")?.addEventListener("click", () => dialog.close());
  // The menu button is hidden on wide screens, so an open menu would have no way back.
  matchMedia("(min-width: 64rem)").addEventListener("change", (event) => event.matches && dialog.open && dialog.close());
}
