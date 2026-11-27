// Router and controls for the deal finder. Hash routes:
//   #/                 all deals (search, category chips, sort)
//   #/cat/<category>   the list pre-filtered to one category
//   #/deal/<id>        one deal's detail page
// Everything runs offline: the deals live in data.js, the state lives
// in this page, and no request leaves the browser.

import { CATEGORIES, STORES, deals } from "./data.js";
import { deal, list, missing, setStoresCount } from "./views.js";

const root = document.getElementById("app");
setStoresCount(STORES.length);

const state = {
  query: "",
  category: "All",
  sort: "discount",
  onlyBig: false,
  categories: CATEGORIES,
};

function render() {
  const hash = location.hash || "#/";
  const parts = hash.slice(2).split("/").map(decodeURIComponent);
  if (parts[0] === "deal" && parts[1]) {
    const found = deals.find((d) => d.id === parts[1]);
    root.innerHTML = found ? deal(found) : missing();
    document.title = found ? `${found.title} — DealHound` : "Not found — DealHound";
    window.scrollTo(0, 0);
    return;
  }
  if (parts[0] === "cat" && parts[1]) {
    state.category = CATEGORIES.includes(parts[1]) ? parts[1] : "All";
  } else if (parts[0] === "") {
    state.category = "All";
  }
  root.innerHTML = list(deals, state);
  document.title = "DealHound — Black Friday 2026 deals, verified";
  wireControls();
}

function wireControls() {
  const q = document.getElementById("q");
  if (q) {
    q.addEventListener("input", () => {
      state.query = q.value;
      refreshListOnly();
    });
  }
  const sort = document.getElementById("sort");
  if (sort) {
    sort.addEventListener("change", () => {
      state.sort = sort.value;
      render();
    });
  }
  const big = document.getElementById("bigonly");
  if (big) {
    big.addEventListener("change", () => {
      state.onlyBig = big.checked;
      render();
    });
  }
  document.querySelectorAll(".chip").forEach((chip) => {
    chip.addEventListener("click", () => {
      const cat = chip.dataset.cat;
      state.category = cat;
      if (cat === "All") {
        location.hash = "#/";
      } else {
        location.hash = `#/cat/${encodeURIComponent(cat)}`;
      }
      render();
    });
  });
}

// Re-render the list without losing the search box focus or the caret.
function refreshListOnly() {
  const caret = document.getElementById("q");
  const pos = caret ? caret.selectionStart : 0;
  const hadFocus = document.activeElement === caret;
  render();
  const next = document.getElementById("q");
  if (next && hadFocus) {
    next.focus();
    next.setSelectionRange(pos, pos);
  }
}

window.addEventListener("hashchange", render);
render();
