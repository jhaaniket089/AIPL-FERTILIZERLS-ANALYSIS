const API = "/api";
let fertilizers = [];
let countries = [];
let fxRates = {};
let chart;

const el = (id) => document.getElementById(id);

async function loadMeta() {
  fertilizers = await fetch(`${API}/meta/fertilizers`).then((r) => r.json());
  countries = await fetch(`${API}/meta/countries`).then((r) => r.json());
  const fxList = await fetch(`${API}/fx`).then((r) => r.json());
  fxRates = Object.fromEntries(fxList.map((f) => [f.currency, f.rate_to_inr]));

  el("fertilizerSelect").innerHTML = fertilizers
    .map((f) => `<option value="${f.id}">${f.name} (${f.code})</option>`)
    .join("");
  el("countrySelect").innerHTML = countries
    .map((c) => `<option value="${c.id}">${c.name}</option>`)
    .join("");

  updateGradeOptions();
}

function updateGradeOptions() {
  const fid = parseInt(el("fertilizerSelect").value);
  const fert = fertilizers.find((f) => f.id === fid);
  const grades = fert ? fert.grades : [];
  el("gradeSelect").innerHTML =
    `<option value="">All grades</option>` +
    grades.map((g) => `<option value="${g.id}">${g.name}</option>`).join("");
}

function convert(price, fromCurrency, toCurrency) {
  if (fromCurrency === toCurrency) return price;
  const inInr = price * (fxRates[fromCurrency] || 1);
  return inInr / (fxRates[toCurrency] || 1);
}

const symbols = { INR: "₹", USD: "$", EUR: "€" };

async function refresh() {
  const fertilizer_id = el("fertilizerSelect").value;
  const grade_id = el("gradeSelect").value;
  const country_id = el("countrySelect").value;
  const currency = el("currencySelect").value;
  const sourceFilter = el("sourceSelect").value;

  if (!fertilizer_id || !country_id) return;

  const params = new URLSearchParams({ fertilizer_id, country_id });
  if (grade_id) params.set("grade_id", grade_id);
  const all = await fetch(`${API}/prices?${params}`).then((r) => r.json());

  const company = all.filter((r) => r.source_type === "COMPANY");
  const market = all.filter((r) => r.source_type === "MARKET_REFERENCE");
  const chartRows =
    sourceFilter === "ALL" ? all : sourceFilter === "COMPANY" ? company : market;

  renderChart(chartRows, currency);
  renderTable("companyTable", company, currency);
  renderTable("marketTable", market, currency);

  const fert = fertilizers.find((f) => f.id == fertilizer_id);
  el("chartTitle").textContent = `${fert ? fert.name : ""} — Price History`;
  if (chartRows.length) {
    const lastRow = chartRows[chartRows.length - 1];
    el("lastPoint").textContent = `Latest: ${symbols[currency]}${Math.round(
      convert(lastRow.price, lastRow.currency, currency)
    ).toLocaleString("en-IN")} / ${lastRow.unit} on ${lastRow.entry_date}`;
  } else {
    el("lastPoint").textContent = "No data yet for this selection — add some in Admin.";
  }

  const trades = await fetch(`${API}/trade?fertilizer_id=${fertilizer_id}`).then((r) => r.json());
  renderTrade(trades);
}

function renderChart(rows, currency) {
  const labels = rows.map((r) => r.entry_date);
  const prices = rows.map((r) => Math.round(convert(r.price, r.currency, currency)));
  const volumes = rows.map((r) => r.volume_tons || 0);

  if (chart) chart.destroy();
  const ctx = el("priceChart").getContext("2d");
  chart = new Chart(ctx, {
    data: {
      labels,
      datasets: [
        {
          type: "line",
          label: `Price (${currency})`,
          data: prices,
          borderColor: "#E8A33D",
          backgroundColor: "#E8A33D",
          yAxisID: "y",
          tension: 0.25,
          pointRadius: 2,
        },
        {
          type: "bar",
          label: "Volume (t)",
          data: volumes,
          backgroundColor: "#1B372F",
          yAxisID: "y1",
        },
      ],
    },
    options: {
      responsive: true,
      interaction: { mode: "index", intersect: false },
      scales: {
        x: { ticks: { color: "#5E7267", font: { size: 10 } }, grid: { color: "#1D2E27" } },
        y: { position: "left", ticks: { color: "#5E7267", font: { size: 10 } }, grid: { color: "#1D2E27" } },
        y1: { position: "right", ticks: { color: "#5E7267", font: { size: 10 } }, grid: { display: false } },
      },
      plugins: { legend: { labels: { color: "#9FB0A7", font: { size: 11 } } } },
    },
  });
}

function renderTable(tableId, rows, currency) {
  const tbody = document.querySelector(`#${tableId} tbody`);
  if (!rows.length) {
    tbody.innerHTML = `<tr><td colspan="5" class="muted">No entries yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = rows
    .slice()
    .reverse()
    .map(
      (r) => `<tr>
        <td>${r.entry_date}</td>
        <td>${symbols[currency]}${Math.round(convert(r.price, r.currency, currency)).toLocaleString("en-IN")}</td>
        <td>${r.volume_tons ?? "-"}</td>
        <td>${r.source_name || "-"}</td>
        <td>${r.notes || "-"}</td>
      </tr>`
    )
    .join("");
}

function renderTrade(trades) {
  const tbody = document.querySelector("#tradeTable tbody");
  if (!trades.length) {
    tbody.innerHTML = `<tr><td colspan="8" class="muted">No shipment records yet.</td></tr>`;
    return;
  }
  tbody.innerHTML = trades
    .map(
      (t) => `<tr>
        <td>${t.shipment_date}</td>
        <td>${t.direction}</td>
        <td>${t.buyer_name || "-"}</td>
        <td>${t.seller_name || "-"}</td>
        <td>${t.origin_port || "-"}</td>
        <td>${t.destination_port || "-"}</td>
        <td>${t.quantity_tons.toLocaleString("en-IN")}</td>
        <td>${t.price ? t.currency + " " + t.price.toLocaleString("en-IN") : "-"}</td>
      </tr>`
    )
    .join("");
}

["fertilizerSelect", "gradeSelect", "countrySelect", "currencySelect", "sourceSelect"].forEach((id) =>
  el(id).addEventListener("change", refresh)
);
el("fertilizerSelect").addEventListener("change", updateGradeOptions);

(async function init() {
  await loadMeta();
  await refresh();
})();
