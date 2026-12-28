import { setUpDialog } from "./dialog.ts";

interface Hit {
  url: string;
  excerpt: string;
  meta: Record<string, string>;
}
interface Pagefind {
  options(options: Record<string, unknown>): Promise<void>;
  debouncedSearch(query: string): Promise<{ results: { data(): Promise<Hit> }[] } | null>;
}
interface Messages {
  hint: string;
  none: string;
  one: string;
  other: string;
  loading: string;
  error: string;
  groups: Record<string, string>;
}

const maxResults = 12;

/** Pagefind returns escaped text with <mark> around matches. Everything else stays text. */
function highlighted(excerpt: string): Node[] {
  const parsed = new DOMParser().parseFromString(excerpt, "text/html").body;
  return [...parsed.childNodes].map((node) => {
    if (node.nodeName !== "MARK") return document.createTextNode(node.textContent ?? "");
    const mark = document.createElement("mark");
    mark.textContent = node.textContent;
    return mark;
  });
}

export function setUpSearch() {
  const dialog = document.querySelector<HTMLDialogElement>("[data-search]");
  const input = dialog?.querySelector<HTMLInputElement>("[data-search-input]");
  const status = dialog?.querySelector<HTMLElement>("[data-search-status]");
  const list = dialog?.querySelector<HTMLElement>("[data-search-results]");
  if (!dialog || !input || !status || !list) return;

  const messages = JSON.parse(dialog.dataset.messages!) as Messages;
  const bundle = dialog.dataset.bundle!;
  let index: Promise<Pagefind> | undefined;
  let options: HTMLAnchorElement[] = [];
  let selected = -1;
  let latest = 0;

  const load = () => {
    index ??= (async () => {
      const module = (await import(/* @vite-ignore */ `${bundle}pagefind.js`)) as Pagefind;
      await module.options({ baseUrl: bundle.replace(/pagefind\/$/, ""), excerptLength: 22 });
      return module;
    })();
    // A failed download can be tried again on the next key press.
    index.catch(() => (index = undefined));
    return index;
  };

  const select = (next: number) => {
    options[selected]?.setAttribute("aria-selected", "false");
    selected = next;
    const option = options[selected];
    option?.setAttribute("aria-selected", "true");
    option?.scrollIntoView({ block: "nearest" });
    if (option) input.setAttribute("aria-activedescendant", option.id);
    else input.removeAttribute("aria-activedescendant");
  };

  const show = (hits: Hit[]) => {
    list.replaceChildren();
    options = [];
    for (const [group, title] of Object.entries(messages.groups)) {
      const members = hits.filter((hit) => (hit.meta.group ?? "page") === group);
      if (members.length === 0) continue;
      const section = document.createElement("div");
      section.setAttribute("role", "group");
      section.setAttribute("aria-label", title);
      const heading = document.createElement("p");
      heading.className = "search-group";
      heading.setAttribute("aria-hidden", "true");
      heading.textContent = title;
      section.append(heading);
      for (const hit of members) {
        const link = document.createElement("a");
        link.className = "search-result";
        link.href = hit.url;
        link.id = `search-result-${options.length}`;
        link.setAttribute("role", "option");
        link.setAttribute("aria-selected", "false");
        link.tabIndex = -1;
        const name = document.createElement("strong");
        name.textContent = hit.meta.title ?? hit.url;
        const text = document.createElement("span");
        text.append(...highlighted(hit.excerpt));
        link.append(name, text);
        section.append(link);
        options.push(link);
      }
      list.append(section);
    }
    input.setAttribute("aria-expanded", String(options.length > 0));
    select(options.length > 0 ? 0 : -1);
  };

  const run = async () => {
    const query = input.value.trim();
    const request = ++latest;
    if (query.length < 2) {
      show([]);
      status.textContent = messages.hint;
      return;
    }
    if (options.length === 0) status.textContent = messages.loading;
    try {
      const found = await (await load()).debouncedSearch(query);
      if (!found || request !== latest) return;
      const hits = await Promise.all(found.results.slice(0, maxResults).map((result) => result.data()));
      if (request !== latest) return;
      show(hits);
      status.textContent =
        hits.length === 0 ? messages.none.replace("{query}", query) : hits.length === 1 ? messages.one : messages.other.replace("{count}", String(hits.length));
    } catch {
      if (request !== latest) return;
      show([]);
      status.textContent = messages.error;
    }
  };

  const open = setUpDialog(dialog, () => {
    input.select();
    void load().catch(() => {});
  });

  for (const button of document.querySelectorAll("[data-search-open]")) button.addEventListener("click", open);
  dialog.querySelector("[data-search-close]")?.addEventListener("click", () => dialog.close());
  input.addEventListener("input", () => void run());
  input.addEventListener("keydown", (event) => {
    if (event.isComposing) return;
    if (event.key === "Escape") {
      // A search field with text would only be emptied by the first Escape.
      event.preventDefault();
      dialog.close();
      return;
    }
    if (options.length === 0) return;
    if (event.key === "ArrowDown") select((selected + 1) % options.length);
    else if (event.key === "ArrowUp") select((selected - 1 + options.length) % options.length);
    else if (event.key === "Enter") options[selected]?.click();
    else return;
    event.preventDefault();
  });
  addEventListener("keydown", (event) => {
    if ((event.ctrlKey || event.metaKey) && !event.altKey && !event.shiftKey && event.key.toLowerCase() === "k") {
      event.preventDefault();
      if (dialog.open) dialog.close();
      else open();
    }
  });
}
