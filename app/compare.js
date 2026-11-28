// Cross-store comparison for DealHunt: which deals are listed at more than one
// store, and which store is cheapest for each. Pure functions over the deals data.

export function money(n) {
  return "$" + n.toFixed(2);
}

// Every store price known for one deal: its own listing plus its cross entries.
export function allPrices(deal) {
  const rows = [{ store: deal.store, price: deal.sale, link: deal.link, here: true }];
  for (const c of deal.cross || []) {
    rows.push({ store: c.store, price: c.price, link: c.link || "", note: c.note || "", here: false });
  }
  return rows.sort((a, b) => a.price - b.price);
}

// The cheapest price found for a deal, and whether our own listing holds it.
// Our listing is put first before sorting, and the sort is stable, so on a tie
// our listing counts as cheapest: a tie is still the lowest price a shopper pays.
export function cheapestRow(deal) {
  const rows = allPrices(deal);
  return { rows, cheapest: rows[0], weAreCheapest: rows[0].here };
}

// Deals listed at two or more stores, best saving first.
export function crossStoreDeals(deals) {
  return deals
    .filter((d) => (d.cross || []).length > 0)
    .map((d) => ({ deal: d, ...cheapestRow(d) }))
    .sort((a, b) => b.deal.usual - b.deal.sale - (a.deal.usual - a.deal.sale));
}

function esc(text) {
  return String(text)
    .replaceAll("&", "&amp;")
    .replaceAll("<", "&lt;")
    .replaceAll(">", "&gt;")
    .replaceAll('"', "&quot;");
}

function priceCell(row) {
  const label = row.note ? ` <span class="cross-note">${esc(row.note)}</span>` : "";
  const link = row.link
    ? `<a href="${esc(row.link)}" target="_blank" rel="noopener">${esc(row.store)}</a>`
    : esc(row.store);
  return `<td class="${row.here ? "cross-here" : ""}">${link}${label}</td><td class="cross-price ${row.here ? "cross-here" : ""}">${money(row.price)}</td>`;
}

// Renders one comparison block per cross-store product into el.
export function renderCompare(deals, el) {
  const rows = crossStoreDeals(deals);
  if (!rows.length) {
    el.innerHTML = `<p class="empty">No product is listed at more than one store yet.</p>`;
    return;
  }
  el.innerHTML = rows
    .map(({ deal, rows: prices, cheapest, weAreCheapest }) => {
      const verdict = weAreCheapest
        ? `<span class="cross-flag cheapest">Cheapest here at ${esc(deal.store)}</span>`
        : `<span class="cross-flag elsewhere">Cheaper at ${esc(cheapest.store)}: ${money(cheapest.price)}</span>`;
      return `
<article class="compare-card">
  <div class="compare-head">
    <h3>${esc(deal.name)}</h3>
    ${verdict}
  </div>
  <table class="compare-table">
    <thead><tr><th>Store</th><th>Price</th><th>Store</th><th>Price</th></tr></thead>
    <tbody>
      ${prices
        .map((row, i) =>
          i % 2 === 0
            ? `<tr>${priceCell(row)}${prices[i + 1] ? priceCell(prices[i + 1]) : "<td></td><td></td>"}</tr>`
            : "",
        )
        .join("")}
    </tbody>
  </table>
  <p class="compare-meta">Usual price ${money(deal.usual)} · You save ${money(deal.usual - deal.sale)} at ${esc(deal.store)} · Checked ${esc(deal.checked)}</p>
  <a class="view-link" href="${esc(deal.link)}" target="_blank" rel="noopener">View at ${esc(deal.store)}</a>
</article>`;
    })
    .join("");
}
