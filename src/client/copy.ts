export function setUpCopy() {
  document.addEventListener("click", async (event) => {
    const button = event.target instanceof Element ? event.target.closest<HTMLButtonElement>("[data-copy]") : null;
    const label = button?.querySelector<HTMLElement>("[data-copy-label]");
    if (!button || !label) return;
    label.dataset.initial ??= label.textContent ?? "";
    try {
      await navigator.clipboard.writeText(button.dataset.copy!);
      label.textContent = button.dataset.copied!;
    } catch {
      label.textContent = button.dataset.failed!;
    }
    clearTimeout(Number(button.dataset.timer));
    button.dataset.timer = String(setTimeout(() => (label.textContent = label.dataset.initial!), 2000));
  });
}
