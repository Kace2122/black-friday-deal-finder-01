// HTML for each page, built from the deal data. Every value is escaped
// before it goes into the page, and every price shown is a real checked
// price from data.js — nothing here invents a deal.

const escape = (s) =>
  String(s).replace(/[&<>"']/g, (c) => `&#${c.charCodeAt(0)};`);
const usd = (n) =>
  `$${n.toLocaleString("en-US", { minimumFractionDigits: Number.isInteger(n) ? 0 : 2, maximumFractionDigits: 2 })}`;
const percentOff = (d) => Math.round((1 - d.price / d.was) * 100);
const saved = (d) => d.was - d.price;
const day = (iso) =>
  new Date(iso).toLocaleString("en-US", {
    dateStyle: "medium",
    timeStyle: "short",
    timeZone: "UTC",
  }) + " UTC";

export function totalSavings(deals) {
  return deals.reduce((sum, d) => sum + saved(d), 0);
}

export function bestDeal(deals) {
  return deals.reduce((best, d) => (percentOff(d) > percentOff(best) ? d : best), deals[0]);
}

function storeChip(store) {
  return `<span class="store store-${store.toLowerCase().replace(/[^a-z]+/g, "-")}">${escape(store)}</span>`;
}

function card(d) {
  return `<article class="card">
  <a class="card-link" href="#/deal/${encodeURIComponent(d.id)}">
    <span class="off-badge">${percentOff(d)}% off</span>
    <h3>${escape(d.title)}</h3>
    <span class="meta">${storeChip(d.store)} <span class="cat">${escape(d.category)}</span></span>
    <span class="prices"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s></span>
    <span class="save">You save ${usd(saved(d))}</span>
  </a>
  <a class="buy" href="${escape(d.url)}" rel="noopener" target="_blank">View at ${escape(d.store)} &rarr;</a>
</article>`;
}

export function statsBar(deals) {
  const best = bestDeal(deals);
  return `<section class="stats" aria-label="Sale summary">
  <div><strong>${deals.length}</strong><span>verified deals</span></div>
  <div><strong>${usd(totalSavings(deals))}</strong><span>total savings if you bought them all</span></div>
  <div><strong>${percentOff(best)}% off</strong><span>deepest cut: ${escape(best.title)}</span></div>
  <div><strong>${STORES_COUNT}</strong><span>stores checked</span></div>
</section>`;
}

// Replaced at render time by main.js with the real store count.
export let STORES_COUNT = 0;
export function setStoresCount(n) {
  STORES_COUNT = n;
}

export function list(deals, state) {
  const q = state.query.trim().toLowerCase();
  const shown = deals
    .filter((d) => state.category === "All" || d.category === state.category)
    .filter((d) => !state.onlyBig || percentOff(d) >= 40)
    .filter(
      (d) =>
        q === "" ||
        `${d.title} ${d.store} ${d.category}`.toLowerCase().includes(q),
    )
    .sort((a, b) => {
      if (state.sort === "discount") return percentOff(b) - percentOff(a);
      if (state.sort === "price-asc") return a.price - b.price;
      if (state.sort === "price-desc") return b.price - a.price;
      if (state.sort === "saving") return saved(b) - saved(a);
      return a.title.localeCompare(b.title);
    });
  const chips = ["All", ...state.categories]
    .map(
      (c) =>
        `<button type="button" class="chip${c === state.category ? " on" : ""}" data-cat="${escape(c)}">${escape(c)}</button>`,
    )
    .join("");
  const body =
    shown.length === 0
      ? `<p class="empty">No deal matches that search. Try clearing the filters — prices change through the day, so check back.</p>`
      : `<div class="grid">${shown.map(card).join("")}</div>`;
  return `${statsBar(deals)}
<h1>Black Friday deals, checked today</h1>
<p class="lede">Real sale prices from real stores, each one verified against live reporting on 27 November 2026. Search, filter by category, or sort by the deepest cut.</p>
<div class="controls">
  <label class="search">Search <input id="q" type="search" placeholder="AirPods, TV, LEGO&hellip;" value="${escape(state.query)}"></label>
  <label class="sort">Sort
    <select id="sort">
      <option value="discount"${state.sort === "discount" ? " selected" : ""}>Biggest discount</option>
      <option value="saving"${state.sort === "saving" ? " selected" : ""}>Most dollars saved</option>
      <option value="price-asc"${state.sort === "price-asc" ? " selected" : ""}>Lowest price</option>
      <option value="price-desc"${state.sort === "price-desc" ? " selected" : ""}>Highest price</option>
      <option value="name"${state.sort === "name" ? " selected" : ""}>Name A&ndash;Z</option>
    </select>
  </label>
  <label class="bigonly"><input id="bigonly" type="checkbox"${state.onlyBig ? " checked" : ""}> 40% off or more</label>
</div>
<div class="chips" role="group" aria-label="Categories">${chips}</div>
<p class="count">${shown.length} of ${deals.length} deals shown</p>
${body}`;
}

export function deal(d) {
  return `<p class="back"><a href="#/">&larr; All deals</a></p>
<article class="detail">
  <span class="off-badge big">${percentOff(d)}% off</span>
  <h1>${escape(d.title)}</h1>
  <p class="meta">${storeChip(d.store)} <span class="cat">${escape(d.category)}</span></p>
  <p class="bigprice"><strong>${usd(d.price)}</strong> <s>${usd(d.was)}</s> <span class="save">you save ${usd(saved(d))}</span></p>
  <p class="why">${escape(d.note)}</p>
  <a class="buy big" href="${escape(d.url)}" rel="noopener" target="_blank">Buy it at ${escape(d.store)} &rarr;</a>
  <dl>
    <dt>Store</dt><dd>${escape(d.store)}</dd>
    <dt>Category</dt><dd>${escape(d.category)}</dd>
    <dt>Sale price</dt><dd>${usd(d.price)}</dd>
    <dt>Usual price</dt><dd>${usd(d.was)}</dd>
    <dt>Discount</dt><dd>${percentOff(d)}% off, ${usd(saved(d))} saved</dd>
    <dt>Price checked</dt><dd>${day(d.checked)}</dd>
    <dt>Reported by</dt><dd>${escape(d.source)}</dd>
  </dl>
  <p class="fineprint">Prices move all day on Black Friday. Confirm the price at checkout before you buy — if it has moved, the deal is gone.</p>
</article>`;
}

export function missing() {
  return `<h1>Not found</h1>
<p>There is no deal at this address. <a href="#/">See all deals</a>.</p>`;
}
