// Team and seminar pages: list filters, the calendar menu and LaTeX
// rendering. Without JavaScript all talks and people are shown and LaTeX
// stays as typed.

// --- Filters: show only the talks of one series, or the people of one group.
// Buttons (data-filter) are hidden in the HTML and offered only when the list
// has two or more kinds. `tags`: the kinds of an item; `section`: groups of
// items hidden when none of theirs is shown; `storage`: remembers the choice
// for the browser tab.
const FILTERS = [
  {
    buttons: ".group-filter", root: ".team", item: ".member", section: ".team-group",
    tags: (el) => (el.dataset.groups || "").split(" "),
  },
  {
    buttons: ".series-filter:not(.group-filter)", root: ".talk-section", item: ".talk",
    tags: (el) => [el.dataset.series], storage: "ceico-series",
  },
];

for (const f of FILTERS) {
  for (const group of document.querySelectorAll(f.buttons)) {
    const root = group.closest(f.root);
    const items = [...root.querySelectorAll(f.item)];
    const sections = f.section ? [...root.querySelectorAll(f.section)].filter((s) => s.querySelector(f.item)) : [];
    const buttons = [...group.querySelectorAll("button")];
    const empty = root.querySelector(".filter-empty");
    if (new Set(items.flatMap(f.tags)).size < 2) continue;
    group.hidden = false;

    const apply = (filter) => {
      for (const b of buttons) b.setAttribute("aria-pressed", String(b.dataset.filter === filter));
      for (const el of items) el.hidden = filter !== "all" && !f.tags(el).includes(filter);
      for (const s of sections) s.hidden = [...s.querySelectorAll(f.item)].every((el) => el.hidden);
      if (empty) empty.hidden = items.some((el) => !el.hidden);
    };
    for (const b of buttons) {
      b.addEventListener("click", () => {
        apply(b.dataset.filter);
        if (f.storage) {
          try {
            sessionStorage.setItem(f.storage, b.dataset.filter);
          } catch {}
        }
      });
    }
    let saved = "all";
    if (f.storage) {
      try {
        saved = sessionStorage.getItem(f.storage) || "all";
      } catch {}
    }
    if (saved !== "all") apply(saved);
  }
}

// --- Calendar feed: copy its address ---------------------------------------
// Some calendar apps (Thunderbird, new Outlook) drop the scheme of webcal://
// links, so the page also shows the https address to paste.
for (const button of document.querySelectorAll(".feed-url .copy-button")) {
  if (!navigator.clipboard) continue;
  const url = button.parentElement.querySelector("code").textContent;
  button.hidden = false;
  button.addEventListener("click", () => {
    navigator.clipboard.writeText(url).then(
      () => (button.textContent = "Copied"),
      () => (button.textContent = "Copy failed"),
    );
  });
}

// --- Calendar menu: close on Escape or a click elsewhere ------------------
for (const menu of document.querySelectorAll(".calendar-menu")) {
  document.addEventListener("click", (e) => {
    if (menu.open && !menu.contains(e.target)) menu.open = false;
  });
  menu.addEventListener("keydown", (e) => {
    if (e.key === "Escape" && menu.open) {
      menu.open = false;
      menu.querySelector("summary").focus();
    }
  });
}

// --- LaTeX in titles and abstracts (KaTeX, loaded only when needed) --------
const mathBlocks = [...document.querySelectorAll(".talk__title, .talk__abstract-text, .pub__title")].filter((el) =>
  /\$[^$]+\$|\\\(|\\\[/.test(el.textContent),
);

if (mathBlocks.length) {
  const load = (tag, attrs) =>
    new Promise((resolve, reject) => {
      const el = Object.assign(document.createElement(tag), attrs);
      el.onload = resolve;
      el.onerror = reject;
      document.head.append(el);
    });
  load("link", { rel: "stylesheet", href: "/assets/katex/katex.min.css" })
    .then(() => load("script", { src: "/assets/katex/katex.min.js" }))
    .then(() => load("script", { src: "/assets/katex/auto-render.min.js" }))
    .then(() => {
      for (const el of mathBlocks) {
        window.renderMathInElement(el, {
          delimiters: [
            { left: "$$", right: "$$", display: true },
            { left: "\\[", right: "\\]", display: true },
            { left: "$", right: "$", display: false },
            { left: "\\(", right: "\\)", display: false },
          ],
          throwOnError: false,
        });
      }
    })
    .catch(() => {}); // LaTeX stays readable as plain text
}
