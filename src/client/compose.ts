import { mailto } from "../lib/mailto.ts";

const form = document.querySelector<HTMLFormElement>("[data-compose]");
if (form) {
  const message = form.querySelector("textarea")!;
  const status = form.querySelector<HTMLElement>("[role=status]")!;
  const topic = form.querySelector<HTMLSelectElement>("[name=channel]")!;
  const product = form.querySelector<HTMLSelectElement>("[name=product]")!;

  form.addEventListener("submit", (event) => {
    event.preventDefault();
    const missing = message.value.trim() === "";
    message.setAttribute("aria-invalid", String(missing));
    status.textContent = missing ? form.dataset.missing! : form.dataset.opened!;
    if (missing) message.focus();
    else location.href = mailto(topic.value, product.value || topic.selectedOptions[0]!.text, message.value.trim());
  });
  message.addEventListener("input", () => {
    message.removeAttribute("aria-invalid");
    status.textContent = "";
  });
}
