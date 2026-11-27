import { DEALS, CHECKED_AT } from "./deals.js";

export const CATEGORIES = ["Electronics", "Home", "Kitchen", "Toys", "Fashion", "Gaming"];

export const VERDICT_LABELS = {
  "new-low": "NEW LOW",
  strong: "STRONG DEAL",
  routine: "ROUTINE SALE",
  inflated: "INFLATED",
};

const TILE_LETTERS = {
  Electronics: "EL",
  Home: "HM",
  Kitchen: "KT",
  Toys: "TY",
  Fashion: "FS",
  Gaming: "GM",
};

export function discountPct(deal) {
  if (!deal.usual || deal.usual <= 0) return 0;
  return Math.round(((deal.usual - deal.sale) / deal.usual) * 100);
}

export function saving(deal) {
  return deal.usual - deal.sale;
}

export function filterDeals(deals, opts = {}) {
  const q = (opts.q || "").trim().toLowerCase();
  const cat = opts.cat || "";
  const store = opts.store || "";
  const minOff = Number(opts.minOff) || 0;
  return deals.filter((d) => {
    if (q) {
      const hay = `${d.name} ${d.store} ${d.category}`.toLowerCase();
      if (!hay.includes(q)) return false;
    }
    if (cat && d.category !== cat) return false;
    if (store && d.store !== store) return false;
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

function cardHtml(d) {
  const pct = discountPct(d);
  const tileClass = "tile-" + d.category.toLowerCase();
  const letters = TILE_LETTERS[d.category] || d.category.slice(0, 2).toUpperCase();
  const verdict = VERDICT_LABELS[d.verdict] || d.verdict.toUpperCase();
  return `
<article class="card">
  <div class="tile ${tileClass}" aria-hidden="true">${letters}</div>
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
    <p class="meta">Checked ${esc(d.checked)} · Source: ${esc(d.source)}</p>
    <a class="view-link" href="${esc(d.link)}" target="_blank" rel="noopener">View at ${esc(d.store)}</a>
  </div>
</article>`;
}

const state = { q: "", cat: "", store: "", minOff: 0, sort: "discount" };

const grid = document.getElementById("deal-grid");
const countEl = document.getElementById("result-count");
const emptyEl = document.getElementById("empty-state");
const searchEl = document.getElementById("search");
const chipsEl = document.getElementById("cat-chips");
const storeEl = document.getElementById("store-filter");
const discountEl = document.getElementById("discount-filter");
const sortEl = document.getElementById("sort-select");

function readUrlState() {
  const p = new URLSearchParams(location.search);
  state.q = p.get("q") || "";
  state.cat = CATEGORIES.includes(p.get("cat") || "") ? p.get("cat") : "";
  state.store = p.get("store") || "";
  state.minOff = ["0", "30", "50"].includes(p.get("minoff") || "") ? Number(p.get("minoff")) : 0;
  state.sort = ["discount", "saving", "price"].includes(p.get("sort") || "") ? p.get("sort") : "discount";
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

function syncControls() {
  searchEl.value = state.q;
  storeEl.value = state.store;
  discountEl.value = String(state.minOff);
  sortEl.value = state.sort;
  chipsEl.querySelectorAll(".chip").forEach((btn) => {
    btn.setAttribute("aria-pressed", String(btn.dataset.cat === state.cat));
  });
}

function syncUrl() {
  const p = new URLSearchParams();
  if (state.q) p.set("q", state.q);
  if (state.cat) p.set("cat", state.cat);
  if (state.store) p.set("store", state.store);
  if (state.minOff) p.set("minoff", String(state.minOff));
  if (state.sort !== "discount") p.set("sort", state.sort);
  const qs = p.toString();
  history.replaceState(null, "", qs ? `?${qs}` : location.pathname);
}

function render() {
  const filtered = sortDeals(filterDeals(DEALS, state), state.sort);
  grid.innerHTML = filtered.map(cardHtml).join("");
  const n = filtered.length;
  countEl.textContent = n === DEALS.length ? `${n} deals` : `${n} deal${n === 1 ? "" : "s"} found`;
  document.getElementById("deal-count").textContent = String(DEALS.length);
  emptyEl.hidden = n !== 0;
  grid.hidden = n === 0;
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
discountEl.addEventListener("change", () => {
  state.minOff = Number(discountEl.value);
  render();
});
sortEl.addEventListener("change", () => {
  state.sort = sortEl.value;
  render();
});

document.getElementById("checked-at").textContent = CHECKED_AT;
document.getElementById("checked-at-footer").textContent = CHECKED_AT;

readUrlState();
buildChips();
buildStoreOptions();
render();
