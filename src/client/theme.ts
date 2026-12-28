const choices = ["system", "light", "dark"] as const;
type Choice = (typeof choices)[number];

/** Storage can be blocked. The theme then lasts until the page is closed. */
function read(): Choice {
  try {
    const stored = localStorage.getItem("theme");
    return choices.find((choice) => choice === stored) ?? "system";
  } catch {
    return "system";
  }
}
function write(choice: Choice) {
  try {
    if (choice === "system") localStorage.removeItem("theme");
    else localStorage.setItem("theme", choice);
  } catch {
    // Nothing to do: the class on the root element already holds the choice for this page.
  }
}

export function setUpTheme() {
  const button = document.querySelector<HTMLButtonElement>("[data-theme-toggle]");
  const preference = matchMedia("(prefers-color-scheme: dark)");
  let current = read();

  const apply = () => {
    document.documentElement.classList.toggle("dark", current === "dark" || (current === "system" && preference.matches));
    if (!button) return;
    const label = button.getAttribute(`data-label-${current}`) ?? "";
    button.setAttribute("aria-label", label);
    button.title = label;
    for (const icon of button.querySelectorAll("[data-theme-icon]")) icon.classList.toggle("hidden", icon.getAttribute("data-theme-icon") !== current);
  };

  button?.addEventListener("click", () => {
    current = choices[(choices.indexOf(current) + 1) % choices.length]!;
    write(current);
    apply();
  });
  preference.addEventListener("change", apply);
  addEventListener("storage", (event) => {
    if (event.key !== "theme" && event.key !== null) return;
    current = read();
    apply();
  });
  apply();
}
