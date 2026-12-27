/* 发达国家质量管理数智化观察 · 原生 JS 看板
 * 无框架、无图表库；首屏只加载 ./data/index.json，按筛选条件渲染全部视图。
 */

const CATEGORIES = [
  { key: "标准与法规", cls: "standard", color: "#0f6e63" },
  { key: "监管机制", cls: "regulation", color: "#5b6d8a" },
  { key: "技术趋势", cls: "trend", color: "#8a6d20" },
  { key: "企业案例", cls: "case", color: "#c0392b" },
];

const CHART_FONT = '"SF Mono", ui-monospace, Menlo, Consolas, monospace';
const CHART_COLORS = {
  grid: "#eef1f0",
  axis: "#8a969a",
  benchmark: "#cfd6d5",
  ink: "#12181c",
};

const state = {
  data: null,
  country: "all",
  category: "all",
  dimension: "all",
  range: "12",
  search: "",
  selectedId: null,
  chartModel: null,
};

const el = {};
let buildVersion = "dev";

/* ---------- 基础工具 ---------- */

function esc(value) {
  return String(value == null ? "" : value)
    .replace(/&/g, "&amp;")
    .replace(/</g, "&lt;")
    .replace(/>/g, "&gt;")
    .replace(/"/g, "&quot;")
    .replace(/'/g, "&#39;");
}

function formatMonth(month) {
  if (!month || month.length < 7) return "—";
  return `${month.slice(0, 4)} 年 ${Number(month.slice(5, 7))} 月`;
}

function catMeta(key) {
  return CATEGORIES.find((c) => c.key === key) || { key, cls: "standard", color: "#0f6e63" };
}

async function fetchJson(path) {
  const response = await fetch(`${path}?v=${encodeURIComponent(buildVersion)}`);
  if (!response.ok) throw new Error(`数据请求失败 (${response.status})`);
  return response.json();
}

/* ---------- 初始化 ---------- */

document.addEventListener("DOMContentLoaded", initialize);

async function initialize() {
  cacheElements();
  bindEvents();
  buildVersion = document.documentElement.dataset.buildVersion || "dev";
  el.footerVersion.textContent = buildVersion === "__BUILD_VERSION__" ? "local" : buildVersion;
  try {
    state.data = await fetchJson("./data/index.json");
    validateData(state.data);
    applyUrlState();
    populateSelects();
    renderFacts();
    renderChartLegend();
    renderArchiveIndex();
    // 先显示 dashboard 再渲染 Canvas，否则 hidden 状态下 clientWidth 为 0 导致图表不绘制
    el.status.hidden = true;
    el.dashboard.hidden = false;
    renderAll();
  } catch (error) {
    el.status.classList.add("error");
    el.status.textContent = `暂时无法加载数据：${error.message}。请先运行 python3 scripts/build_site_data.py 生成 site/data/index.json。`;
  }
}

function cacheElements() {
  const ids = [
    "hero-month", "hero-countries", "hero-total", "hero-span",
    "country-select", "category-control", "dimension-select", "range-select", "record-search",
    "page-status", "dashboard", "trend-chart", "chart-tooltip", "chart-subtitle", "chart-note",
    "chart-legend", "latest-content", "matrix-head", "matrix-body",
    "distribution-title", "distribution-count", "distribution-bar", "distribution-legend",
    "records-body", "records-count", "record-detail", "history-grid", "archive-index", "footer-version",
  ];
  for (const id of ids) el[id.replace(/-([a-z])/g, (_, c) => c.toUpperCase())] = document.getElementById(id);
  el.status = el.pageStatus;
}

function validateData(data) {
  if (!data || data.schemaVersion !== 2 || !Array.isArray(data.records) || !Array.isArray(data.months)) {
    throw new Error("index.json 结构不符合 schemaVersion 2");
  }
  if (!data.records.length) throw new Error("没有可发布的已审校记录");
}

function populateSelects() {
  for (const country of state.data.countries) {
    el.countrySelect.add(new Option(country, country));
  }
  for (const dimension of state.data.dimensions) {
    el.dimensionSelect.add(new Option(dimension, dimension));
  }
}

function applyUrlState() {
  const params = new URLSearchParams(window.location.search);
  const country = params.get("country");
  const category = params.get("category");
  const dimension = params.get("dimension");
  const range = params.get("range");
  const q = params.get("q");
  if (country && state.data.countries.includes(country)) state.country = country;
  if (category && (category === "all" || CATEGORIES.some((c) => c.key === category))) state.category = category;
  if (dimension && state.data.dimensions.includes(dimension)) state.dimension = dimension;
  if (range && ["6", "12", "all"].includes(range)) state.range = range;
  if (q) state.search = q.trim();

  el.countrySelect.value = state.country;
  el.dimensionSelect.value = state.dimension;
  el.rangeSelect.value = state.range;
  el.recordSearch.value = state.search;
  setActiveButton(el.categoryControl, state.category);
}

function syncUrl() {
  const params = new URLSearchParams();
  if (state.country !== "all") params.set("country", state.country);
  if (state.category !== "all") params.set("category", state.category);
  if (state.dimension !== "all") params.set("dimension", state.dimension);
  if (state.range !== "12") params.set("range", state.range);
  if (state.search) params.set("q", state.search);
  const query = params.toString();
  window.history.replaceState(null, "", `${window.location.pathname}${query ? `?${query}` : ""}`);
}

function bindEvents() {
  el.countrySelect.addEventListener("change", (e) => {
    state.country = e.target.value;
    renderAll();
    syncUrl();
  });
  el.dimensionSelect.addEventListener("change", (e) => {
    state.dimension = e.target.value;
    renderAll();
    syncUrl();
  });
  el.rangeSelect.addEventListener("change", (e) => {
    state.range = e.target.value;
    renderAll();
    syncUrl();
  });
  el.recordSearch.addEventListener("input", (e) => {
    state.search = e.target.value.trim().toLowerCase();
    const rows = searchFilteredRecords();
    renderRecords(rows);
    renderDistribution(rows);
    syncUrl();
  });
  el.categoryControl.addEventListener("click", (e) => {
    const button = e.target.closest("button[data-value]");
    if (!button) return;
    state.category = button.dataset.value;
    setActiveButton(el.categoryControl, state.category);
    renderAll();
    syncUrl();
  });
  el.matrixBody.addEventListener("click", (e) => {
    const cell = e.target.closest("button[data-country][data-dimension]");
    if (!cell || cell.dataset.count === "0") return;
    state.country = cell.dataset.country;
    state.dimension = cell.dataset.dimension;
    el.countrySelect.value = state.country;
    el.dimensionSelect.value = state.dimension;
    renderAll();
    syncUrl();
    document.querySelector(".control-panel").scrollIntoView({ behavior: "smooth", block: "start" });
  });
  el.recordsBody.addEventListener("click", (e) => {
    const row = e.target.closest("tr[data-id]");
    if (row) showDetail(row.dataset.id);
  });
  el.recordsBody.addEventListener("keydown", (e) => {
    if (e.key !== "Enter" && e.key !== " ") return;
    const row = e.target.closest("tr[data-id]");
    if (row) {
      e.preventDefault();
      showDetail(row.dataset.id);
    }
  });
  el.recordDetail.addEventListener("click", (e) => {
    if (e.target.closest(".detail-close")) el.recordDetail.hidden = true;
  });
  el.trendChart.addEventListener("mousemove", onChartHover);
  el.trendChart.addEventListener("mouseleave", hideChartTooltip);
  el.trendChart.addEventListener("click", onChartClick);
  window.addEventListener("resize", () => window.requestAnimationFrame(renderChart));
}

function setActiveButton(container, value) {
  for (const btn of container.querySelectorAll("button[data-value]")) {
    btn.classList.toggle("active", btn.dataset.value === value);
  }
}

/* ---------- 筛选 ---------- */

function monthCutoff() {
  if (state.range === "all") return null;
  const months = state.data.months;
  const count = Number(state.range);
  return months[Math.max(0, months.length - count)] || null;
}

function baseFilteredRecords() {
  const cutoff = monthCutoff();
  return state.data.records.filter((r) => {
    if (cutoff && r.month < cutoff) return false;
    if (state.country !== "all" && r.country !== state.country) return false;
    if (state.category !== "all" && r.category !== state.category) return false;
    if (state.dimension !== "all" && r.dimension !== state.dimension) return false;
    return true;
  });
}

function searchFilteredRecords() {
  if (!state.search) return baseFilteredRecords();
  const q = state.search;
  return baseFilteredRecords().filter((r) =>
    [r.title, r.summary, r.impact, r.country, r.org, r.dimension, r.category, r.tags, r.metric, r.metric_value]
      .join(" ")
      .toLowerCase()
      .includes(q)
  );
}

/* ---------- 渲染 ---------- */

function renderAll() {
  const rows = baseFilteredRecords();
  renderFacts();
  renderChart();
  renderLatest(rows);
  renderMatrix();
  renderDistribution(rows);
  renderRecords(rows);
  renderHistory();
  el.recordDetail.hidden = true;
}

function renderFacts() {
  const data = state.data;
  el.heroMonth.textContent = formatMonth(data.latestMonth);
  el.heroCountries.textContent = `${data.stats.countries} 个国家/组织`;
  el.heroTotal.textContent = `${data.stats.total} 条`;
  el.heroSpan.textContent = `${data.months[0].slice(0, 4)}–${data.months[data.months.length - 1].slice(0, 4)}`;
}

function renderChartLegend() {
  el.chartLegend.innerHTML = CATEGORIES.map(
    (c) => `<span class="legend-line"><span class="legend-swatch" style="background:${c.color}"></span>${esc(c.key)}</span>`
  ).join("");
}

function renderChart() {
  const canvas = el.trendChart;
  const wrap = canvas.parentElement;
  const width = wrap.clientWidth;
  const height = wrap.clientHeight;
  if (!width || !height) return;

  const ratio = Math.min(window.devicePixelRatio || 1, 2);
  canvas.width = Math.round(width * ratio);
  canvas.height = Math.round(height * ratio);
  const ctx = canvas.getContext("2d");
  ctx.setTransform(ratio, 0, 0, ratio, 0, 0);
  ctx.clearRect(0, 0, width, height);

  const rows = baseFilteredRecords();
  const cutoff = monthCutoff();
  const months = cutoff ? state.data.months.filter((m) => m >= cutoff) : state.data.months;
  const counts = new Map();
  for (const m of months) {
    const perCat = {};
    for (const c of CATEGORIES) perCat[c.key] = 0;
    counts.set(m, perCat);
  }
  for (const r of rows) {
    if (counts.has(r.month)) counts.get(r.month)[r.category] = (counts.get(r.month)[r.category] || 0) + 1;
  }

  const pad = { top: 16, right: 14, bottom: 32, left: 34 };
  const plotW = width - pad.left - pad.right;
  const plotH = height - pad.top - pad.bottom;
  const maxTotal = Math.max(3, ...months.map((m) => Object.values(counts.get(m)).reduce((a, b) => a + b, 0)));
  const step = maxTotal <= 5 ? 1 : maxTotal <= 12 ? 2 : Math.ceil(maxTotal / 6);
  const yMax = Math.ceil(maxTotal / step) * step;

  ctx.font = `10px ${CHART_FONT}`;
  ctx.textBaseline = "middle";
  for (let v = 0; v <= yMax; v += step) {
    const y = pad.top + plotH - (v / yMax) * plotH;
    ctx.strokeStyle = v === 0 ? CHART_COLORS.benchmark : CHART_COLORS.grid;
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(pad.left, Math.round(y) + 0.5);
    ctx.lineTo(pad.left + plotW, Math.round(y) + 0.5);
    ctx.stroke();
    ctx.fillStyle = CHART_COLORS.axis;
    ctx.textAlign = "right";
    ctx.fillText(String(v), pad.left - 7, y);
  }

  const slot = plotW / Math.max(1, months.length);
  const barW = Math.max(8, Math.min(34, slot * 0.62));
  const bars = [];
  months.forEach((m, i) => {
    const cx = pad.left + slot * i + slot / 2;
    const perCat = counts.get(m);
    let acc = 0;
    for (const c of CATEGORIES) {
      const n = perCat[c.key] || 0;
      if (!n) continue;
      const h = (n / yMax) * plotH;
      const y = pad.top + plotH - ((acc + n) / yMax) * plotH;
      ctx.fillStyle = c.color;
      ctx.fillRect(cx - barW / 2, y, barW, h);
      acc += n;
    }
    bars.push({ month: m, x: cx, w: Math.max(slot, 20), total: acc, perCat });
  });

  const labelEvery = Math.max(1, Math.ceil(months.length / 7));
  ctx.textAlign = "center";
  ctx.textBaseline = "top";
  ctx.fillStyle = CHART_COLORS.axis;
  months.forEach((m, i) => {
    if (i % labelEvery !== 0 && i !== months.length - 1) return;
    const cx = pad.left + slot * i + slot / 2;
    ctx.fillText(`${m.slice(2, 4)}.${m.slice(5, 7)}`, cx, pad.top + plotH + 9);
  });

  state.chartModel = { bars, pad, plotW, plotH, width, height };
  el.chartSubtitle.textContent = `${months[0]} — ${months[months.length - 1]} · 共 ${rows.length} 条`;
  canvas.setAttribute(
    "aria-label",
    `月度情报条目数量堆叠柱状图，${months[0]} 至 ${months[months.length - 1]}，当前筛选共 ${rows.length} 条`
  );
}

function onChartHover(event) {
  if (!state.chartModel) return;
  const rect = el.trendChart.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const bar = state.chartModel.bars.find((b) => Math.abs(b.x - x) <= b.w / 2);
  if (!bar) return hideChartTooltip();
  const parts = CATEGORIES.filter((c) => bar.perCat[c.key]).map((c) => `${c.key} ${bar.perCat[c.key]}`);
  el.chartTooltip.innerHTML = `<span>${esc(formatMonth(bar.month))}</span><strong>${bar.total} 条</strong><span>${esc(parts.join(" · ") || "本月无记录")}</span>`;
  el.chartTooltip.hidden = false;
  const left = Math.min(Math.max(8, bar.x - 60), rect.width - 210);
  el.chartTooltip.style.left = `${left}px`;
  el.chartTooltip.style.top = "10px";
}

function hideChartTooltip() {
  el.chartTooltip.hidden = true;
}

function onChartClick(event) {
  if (!state.chartModel) return;
  const rect = el.trendChart.getBoundingClientRect();
  const x = event.clientX - rect.left;
  const bar = state.chartModel.bars.find((b) => Math.abs(b.x - x) <= b.w / 2);
  if (bar) window.location.href = `./monthly/${bar.month}/`;
}

function renderLatest(rows) {
  const latestMonth = state.data.latestMonth;
  const pool = rows.filter((r) => r.month === latestMonth);
  const focus = (pool.length ? pool : rows).slice().sort((a, b) => {
    const da = a.event_date || "0000-00-00";
    const db = b.event_date || "0000-00-00";
    return db.localeCompare(da) || b.record_id.localeCompare(a.record_id);
  })[0];

  if (!focus) {
    el.latestContent.innerHTML = '<p class="latest-explanation">当前筛选条件下无记录。</p>';
    return;
  }
  const metricHtml = focus.metric && focus.metric_value
    ? `<div class="latest-value-row"><strong>${esc(focus.metric_value)}</strong><span class="status-pill">${esc(focus.metric)}</span></div>`
    : `<div class="latest-value-row"><strong>${esc(focus.month.slice(5, 7))} 月</strong><span class="status-pill">${esc(focus.maturity)}</span></div>`;

  el.latestContent.innerHTML = `
    <h2>${esc(focus.title)}</h2>
    <p class="latest-month">${esc(formatMonth(focus.month))} · ${esc(focus.category)} · ${esc(focus.country)}</p>
    ${metricHtml}
    <p class="latest-explanation">${esc(focus.summary)}</p>
    <dl class="latest-details">
      <div><dt>落地启示</dt><dd style="font-family:var(--font-sans);font-size:0.8rem;line-height:1.45">${esc(focus.impact)}</dd></div>
      <div><dt>证据等级 / 成熟度</dt><dd>${esc(focus.evidence_level)} · ${esc(focus.maturity)}</dd></div>
    </dl>
    <a class="latest-link" href="${esc(focus.source_url)}" target="_blank" rel="noopener noreferrer">查看一手来源：${esc(focus.source_name)} ↗</a>
  `;
}

function renderMatrix() {
  const countries = state.data.countries;
  const dimensions = state.data.dimensions;
  const counter = new Map();
  for (const r of baseFilteredRecords()) {
    const key = `${r.country}|${r.dimension}`;
    counter.set(key, (counter.get(key) || 0) + 1);
  }
  el.matrixHead.innerHTML =
    `<tr><th scope="col">国家 / 组织</th>${dimensions.map((d) => `<th scope="col">${esc(d)}</th>`).join("")}<th scope="col">合计</th></tr>`;
  el.matrixBody.innerHTML = countries
    .map((country) => {
      let total = 0;
      const cells = dimensions.map((dim) => {
        const n = counter.get(`${country}|${dim}`) || 0;
        total += n;
        return `<td><button type="button" class="matrix-cell ${n ? "has-value" : ""}" data-country="${esc(country)}" data-dimension="${esc(dim)}" data-count="${n}" aria-label="${esc(country)} ${esc(dim)} ${n} 条">${n || "·"}</button></td>`;
      }).join("");
      return `<tr><td>${esc(country)}</td>${cells}<td class="matrix-total">${total}</td></tr>`;
    })
    .join("");
}

function renderDistribution(rows) {
  const total = rows.length;
  const counts = Object.fromEntries(CATEGORIES.map((c) => [c.key, 0]));
  for (const r of rows) counts[r.category] = (counts[r.category] || 0) + 1;
  el.distributionCount.textContent = total ? `共 ${total} 条` : "无匹配记录";
  el.distributionBar.innerHTML = CATEGORIES.map((c) => {
    const pct = total ? (counts[c.key] / total) * 100 : 0;
    return `<span class="distribution-segment ${c.cls}" style="width:${pct}%" title="${esc(c.key)} ${counts[c.key]} 条"></span>`;
  }).join("");
  el.distributionLegend.innerHTML = CATEGORIES.map((c) => {
    const pct = total ? Math.round((counts[c.key] / total) * 100) : 0;
    return `<div class="legend-item"><dt><span class="legend-swatch" style="background:${c.color}"></span>${esc(c.key)}</dt><dd>${counts[c.key]}<span>${pct}%</span></dd></div>`;
  }).join("");
}

function renderRecords(rows) {
  const sorted = rows.slice().sort((a, b) =>
    b.month.localeCompare(a.month) ||
    (b.event_date || "").localeCompare(a.event_date || "") ||
    b.record_id.localeCompare(a.record_id)
  );
  el.recordsCount.textContent = `${sorted.length} 条已审校 · 按归档月份倒序`;
  if (!sorted.length) {
    el.recordsBody.innerHTML = '<tr><td colspan="6" class="empty-state">没有符合当前筛选条件的记录，请放宽筛选或清空搜索词。</td></tr>';
    return;
  }
  el.recordsBody.innerHTML = sorted.map((r) => {
    const meta = catMeta(r.category);
    const metric = r.metric_value ? `<span class="metric-badge">${esc(r.metric_value)}</span><div class="cell-sub">${esc(r.metric)}</div>` : "—";
    return `<tr data-id="${esc(r.record_id)}" tabindex="0" aria-label="查看 ${esc(r.title)} 详情">
      <td class="cell-num">${esc(r.month)}</td>
      <td><div class="cell-title">${esc(r.title)}</div><div class="cell-sub">${esc(r.summary).slice(0, 72)}${r.summary.length > 72 ? "…" : ""}</div></td>
      <td><span class="cat-pill ${meta.cls}">${esc(r.category)}</span></td>
      <td>${esc(r.country)}<div class="cell-sub">${esc(r.dimension)}</div></td>
      <td>${metric}</td>
      <td class="cell-num">${esc(r.maturity)}</td>
    </tr>`;
  }).join("");
}

function showDetail(id) {
  const row = state.data.records.find((r) => r.record_id === id);
  if (!row) return;
  const meta = catMeta(row.category);
  const tags = (row.tag_list || []).map((t) => `<span class="archive-tag">${esc(t)}</span>`).join(" ");
  el.recordDetail.innerHTML = `
    <div class="detail-head">
      <div>
        <p class="section-kicker">${esc(row.record_id)} · ${esc(formatMonth(row.month))}</p>
        <h3>${esc(row.title)}</h3>
      </div>
      <button class="detail-close" type="button" aria-label="关闭详情">×</button>
    </div>
    <div class="detail-body">
      <div class="detail-block"><h4>事实摘要</h4><p>${esc(row.summary)}</p></div>
      <div class="detail-block"><h4>对质量管理数智化的落地启示</h4><p>${esc(row.impact)}</p></div>
    </div>
    <div class="detail-meta">
      <span class="cat-pill ${meta.cls}">${esc(row.category)}</span>
      <span>${esc(row.country)} · ${esc(row.org)}</span>
      <span>${esc(row.dimension)} · ${esc(row.maturity)} · ${esc(row.evidence_level)}</span>
      ${row.metric_value ? `<span>指标：${esc(row.metric)} ${esc(row.metric_value)}</span>` : ""}
      ${tags}
      <a class="detail-source" href="${esc(row.source_url)}" target="_blank" rel="noopener noreferrer">一手来源：${esc(row.source_name)} ↗</a>
    </div>
  `;
  el.recordDetail.hidden = false;
  el.recordDetail.scrollIntoView({ behavior: "smooth", block: "nearest" });
}

function renderHistory() {
  const months = state.data.months.slice(-12).reverse();
  const byMonth = new Map();
  for (const r of baseFilteredRecords()) byMonth.set(r.month, (byMonth.get(r.month) || 0) + 1);
  el.historyGrid.innerHTML = months.map((m) => {
    const n = byMonth.get(m) || 0;
    return `<a class="history-item" href="./monthly/${encodeURIComponent(m)}/">
      <span>${esc(m)}</span>
      <strong>${n}</strong>
      <em>条记录 · 归档 ↗</em>
    </a>`;
  }).join("");
}

function renderArchiveIndex() {
  const months = state.data.months.slice().reverse();
  el.archiveIndex.innerHTML = months.map(
    (m) => `<a href="./monthly/${encodeURIComponent(m)}/">${esc(m)}</a>`
  ).join("");
}
