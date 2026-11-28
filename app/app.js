import { DEALS, CHECKED_AT } from "./deals.js";
import { renderCompare, cheapestRow } from "./compare.js";

export const CATEGORIES = ["Electronics", "Home", "Kitchen", "Toys", "Fashion", "Gaming"];

export const VERDICT_LABELS = {
  "new-low": "NEW LOW",
  strong: "STRONG DEAL",
  routine: "ROUTINE SALE",
  inflated: "INFLATED",
};

// Own-art category icons: simple line drawings, one per category, drawn here.
const TILE_ICONS = {
  Electronics:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M12 40v-6a20 20 0 0 1 40 0v6"/><rect x="8" y="38" width="10" height="16" rx="4"/><rect x="46" y="38" width="10" height="16" rx="4"/></svg>',
  Home:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 32 32 12l22 20"/><path d="M16 30v22h32V30"/><path d="M26 52V40h12v12"/></svg>',
  Kitchen:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M10 26h44"/><path d="M14 26v10a12 12 0 0 0 12 12h12a12 12 0 0 0 12-12V26"/><path d="M24 20c0-3 3-3 3-6M36 20c0-3 3-3 3-6"/></svg>',
  Toys:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="10" y="34" width="16" height="16"/><rect x="28" y="34" width="16" height="16"/><rect x="19" y="16" width="16" height="16"/></svg>',
  Fashion:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><path d="M22 8h8v20l12 6c3 2 5 4 5 8v6H22z"/><path d="M22 48h25"/></svg>',
  Gaming:
    '<svg viewBox="0 0 64 64" aria-hidden="true"><rect x="8" y="20" width="48" height="26" rx="12"/><path d="M20 28v8M16 32h8"/><circle cx="42" cy="29" r="2.5"/><circle cx="48" cy="35" r="2.5"/></svg>',
};

export function discountPct(deal) {
  if (!deal.usual || deal.usual <= 0) return 0;
  return Math.round(((deal.usual - deal.sale) / deal.usual) * 100);
}

export function saving(deal) {
  return Math.round((deal.usual - deal.sale) * 100) / 100;
}

export function filterDeals(deals, opts = {}) {
  const q = (opts.q || "").trim().toLowerCase();
  const cat = opts.cat || "";
  const store = opts.store || "";
  const verdict = opts.verdict || "";
  const minOff = Number(opts.minOff) || 0;
  return deals.filter((d) => {
    if (q) {
      const hay = `${d.name} ${d.store} ${d.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (cat && d.category !== cat) return false;
    if (store && d.store !== store) return false;
    if (verdict && d.verdict !== verdict) return false;
    if (minOff > 0 && discountPct(d) < minOff) return false;
    return true;
  });
}

export function sortDeals(deals, key = "discount") {
  const rows = [...deals];
  if (key === "saving") rows.sort((a, b) => saving(b) - saving(a) || discountPct(b) - discountPct(a));
  else if (key === "price") rows.sort((a, b) => a.sale - b.sale || discountPct(b) - discountPct(a));
  else rows.sort((a, b) => discountPct(b) - discountPct(a) || saving(b) - saving(a));
  return rows;
}

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function money(n) {
  return "$" + n.toFixed(2);
}

function crossHtml(d) {
  if (!d.cross || !d.cross.length) return "";
  const { rows, cheapest, weAreCheapest } = cheapestRow(d);
  const others = rows
    .filter((r) => !r.here)
    .map((r) => `${esc(r.store)} ${money(r.price)}${r.note ? ` (${esc(r.note)})` : ""}`)
    .join(" · ");
  const flag = weAreCheapest
    ? "Lowest price here"
    : `Cheaper at ${esc(cheapest.store)} ${money(cheapest.price)}`;
  return `<p class="cross"><strong>${flag}.</strong> Also at ${others}.</p>`;
}

function cardHtml(d) {
  const pct = discountPct(d);
  const tileClass = "tile-" + d.category.toLowerCase();
  const icon = TILE_ICONS[d.category] || "";
  const verdict = VERDICT_LABELS[d.verdict] || d.verdict.toUpperCase();
  return `
<article class="card">
  <div class="tile ${tileClass}" aria-hidden="true">${icon}<span class="tile-label">${esc(d.category)}</span></div>
  <div class="card-body">
    <div class="card-top">
      <span class="store-badge">${esc(d.store)}</span>
      <span class="badge badge-${esc(d.verdict)}">${esc(verdict)}</span>
    </div>
    <h2>${esc(d.name)}</h2>
    <p class="category">${esc(d.category)}</p>
    <div class="price-row">
      <span class="sale">${money(d.sale)}</span>
      <span class="usual">${money(d.usual)}</span>
      <span class="off">${pct}% off</span>
    </div>
    <p class="save">You save ${money(saving(d))}</p>
    <p class="note">${esc(d.note)}</p>
    ${crossHtml(d)}
    <p class="meta">Checked ${esc(d.checked)} · Source: ${esc(d.source)}</p>
    <a class="view-link" href="${esc(d.link)}" target="_blank" rel="noopener">View at ${esc(d.store)}</a>
  </div>
</article>`;
}

const state = { q: "", cat: "", store: "", verdict: "", minOff: 0, sort: "discount", view: "deals" };

const grid = document.getElementById("deal-grid");
const countEl = document.getElementById("result-count");
const emptyEl = document.getElementById("empty-state");
const searchEl = document.getElementById("search");
const chipsEl = document.getElementById("cat-chips");
const storeEl = document.getElementById("store-filter");
const verdictEl = document.getElementById("verdict-filter");
const discountEl = document.getElementById("discount-filter");
const sortEl = document.getElementById("sort-select");
const toolbarEl = document.getElementById("toolbar");
const compareViewEl = document.getElementById("compare-view");
const compareListEl = document.getElementById("compare-list");
const tabDealsEl = document.getElementById("tab-deals");
const tabCompareEl = document.getElementById("tab-compare");

function readUrlState() {
  const p = new URLSearchParams(location.search);
  state.q = p.get("q") || "";
  state.cat = CATEGORIES.includes(p.get("cat") || "") ? p.get("cat") : "";
  state.store = p.get("store") || "";
  state.verdict = Object.keys(VERDICT_LABELS).includes(p.get("verdict") || "") ? p.get("verdict") : "";
  state.minOff = ["0", "30", "50"].includes(p.get("minoff") || "") ? Number(p.get("minoff")) : 0;
  state.sort = ["discount", "saving", "price"].includes(p.get("sort") || "") ? p.get("sort") : "discount";
  state.view = location.hash === "#compare" ? "compare" : "deals";
}

function buildChips() {
  const all = ["", ...CATEGORIES];
  chipsEl.innerHTML = all
    .map(
      (c) =>
        `<button type="button" class="chip" data-cat="${esc(c)}" aria-pressed="${state.cat === c}">${c === "" ? "All" : esc(c)}</button>`,
    )
    .join("");
  chipsEl.querySelectorAll(".chip").forEach((btn) => {
    btn.addEventListener("click", () => {
      state.cat = btn.dataset.cat;
      render();
    });
  });
}

function buildStoreOptions() {
  const stores = [...new Set(DEALS.map((d) => d.store))].sort();
  for (const s of stores) {
    const opt = document.createElement("option");
    opt.value = s;
    opt.textContent = s;
    storeEl.appendChild(opt);
  }
}

function buildVerdictOptions() {
  for (const [value, label] of Object.entries(VERDICT_LABELS)) {
    const opt = document.createElement("option");
    opt.value = value;
    opt.textContent = label;
    verdictEl.appendChild(opt);
  }
}

function syncControls() {
  searchEl.value = state.q;
  storeEl.value = state.store;
  verdictEl.value = state.verdict;
  discountEl.value = String(state.minOff);
  sortEl.value = state.sort;
  chipsEl.querySelectorAll(".chip").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.cat === state.cat));
  });
  tabDealsEl.setAttribute("aria-selected", String(state.view === "deals"));
  tabCompareEl.setAttribute("aria-selected", String(state.view === "compare"));
}

function syncUrl() {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.cat) p.set("cat", state.cat);
  if (state.store) p.set("store", state.store);
  if (state.verdict) p.set("verdict", state.verdict);
  if (state.minOff) p.set("minoff", String(state.minOff));
  if (state.sort !== "discount") p.set("sort", state.sort);
  const qs = p.toString();
  const hash = state.view === "compare" ? "#compare" : "";
  history.replaceState(null, "", qs ? `?${qs}${hash}` : location.pathname + hash);
}

function render() {
  if (state.view === "compare") {
    toolbarEl.hidden = true;
    grid.hidden = true;
    emptyEl.hidden = true;
    compareViewEl.hidden = false;
    renderCompare(DEALS, compareListEl);
    countEl.textContent = `${compareListEl.querySelectorAll(".compare-card").length} products compared across stores`;
  } else {
    toolbarEl.hidden = false;
    compareViewEl.hidden = true;
    const filtered = sortDeals(filterDeals(DEALS, state), state.sort);
    grid.innerHTML = filtered.map(cardHtml).join("");
    const n = filtered.length;
    countEl.textContent = n === DEALS.length ? `${n} deals` : `${n} deal${n === 1 ? "" : "s"} found`;
    emptyEl.hidden = n !== 0;
    grid.hidden = n === 0;
  }
  syncControls();
  syncUrl();
}

searchEl.addEventListener("input", () => {
  state.q = searchEl.value;
  render();
});
storeEl.addEventListener("change", () => {
  state.store = storeEl.value;
  render();
});
verdictEl.addEventListener("change", () => {
  state.verdict = verdictEl.value;
  render();
});
discountEl.addEventListener("change", () => {
  state.minOff = Number(discountEl.value);
  render();
});
sortEl.addEventListener("change", () => {
  state.sort = sortEl.value;
  render();
});
tabDealsEl.addEventListener("click", () => {
  state.view = "deals";
  render();
});
tabCompareEl.addEventListener("click", () => {
  state.view = "compare";
  render();
});
window.addEventListener("hashchange", () => {
  state.view = location.hash === "#compare" ? "compare" : "deals";
  render();
});

document.getElementById("checked-at").textContent = CHECKED_AT;
document.getElementById("checked-at-footer").textContent = CHECKED_AT;
document.getElementById("deal-count").textContent = String(DEALS.length);
document.getElementById("compare-count").textContent = `(${DEALS.filter((d) => (d.cross || []).length > 0).length} products)`;

readUrlState();
buildChips();
buildStoreOptions();
buildVerdictOptions();
render();
