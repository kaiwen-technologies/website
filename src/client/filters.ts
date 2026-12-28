/** Product filters. The choice is kept in the address, so a filtered list can be shared. */
const form = document.querySelector<HTMLFormElement>("[data-filters]");
const items = [...document.querySelectorAll<HTMLElement>("[data-product]")];
const empty = document.querySelector<HTMLElement>("[data-filter-empty]");

if (form && empty) {
  const selects = [...form.querySelectorAll("select")];
  const status = form.querySelector<HTMLElement>("[role=status]")!;
  const clear = form.querySelector<HTMLButtonElement>("[type=reset]")!;

  const apply = () => {
    let visible = 0;
    for (const item of items) {
      const matches = selects.every(({ name, value }) => !value || (item.dataset[name] ?? "").split(" ").includes(value));
      item.hidden = !matches;
      if (matches) visible++;
    }
    status.textContent = visible === 0 ? form.dataset.empty! : visible === 1 ? form.dataset.one! : form.dataset.other!.replace("{count}", String(visible));
    empty.hidden = visible > 0;
    clear.hidden = selects.every(({ value }) => !value);
  };
  const remember = () => {
    const url = new URL(location.href);
    for (const { name, value } of selects) {
      if (value) url.searchParams.set(name, value);
      else url.searchParams.delete(name);
    }
    history.replaceState(null, "", url);
  };
  const reset = () => {
    for (const select of selects) select.value = "";
    remember();
    apply();
    selects[0]?.focus();
  };

  const wanted = new URL(location.href).searchParams;
  for (const select of selects) {
    const value = wanted.get(select.name) ?? "";
    select.value = [...select.options].some((option) => option.value === value) ? value : "";
  }
  form.addEventListener("change", () => {
    remember();
    apply();
  });
  form.addEventListener("submit", (event) => event.preventDefault());
  form.addEventListener("reset", (event) => {
    event.preventDefault();
    reset();
  });
  document.querySelector("[data-filter-clear]")?.addEventListener("click", reset);
  apply();
}
