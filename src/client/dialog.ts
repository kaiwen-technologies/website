/** Opens a modal dialog without letting the page behind it scroll, and returns focus on close. */
export function setUpDialog(dialog: HTMLDialogElement, onOpen?: () => void) {
  let opener: HTMLElement | null = null;
  dialog.addEventListener("close", () => {
    document.documentElement.style.overflow = "";
    opener?.focus();
    opener = null;
  });
  dialog.addEventListener("click", (event) => {
    if (event.target === dialog) dialog.close();
  });
  return (event?: Event) => {
    if (dialog.open) return;
    // Safari does not focus a button that is clicked, so the event names the opener.
    const source = event?.type === "click" ? event.currentTarget : document.activeElement;
    opener = source instanceof HTMLElement ? source : null;
    document.documentElement.style.overflow = "hidden";
    dialog.showModal();
    onOpen?.();
  };
}
