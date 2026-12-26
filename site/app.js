import { planCuts, compareStock, piecesAfter } from "../src/planner.js";

const $ = (id) => document.getElementById(id);
const TINTS = ["blue", "green", "bronze", "grey", "frost"];
const STOCK = [
  { id: "3660 × 2440", w: 3660, h: 2440, on: true },
  { id: "3300 × 2140", w: 3300, h: 2140, on: true },
  { id: "3050 × 2140", w: 3050, h: 2140, on: false },
  { id: "2440 × 1830", w: 2440, h: 1830, on: false },
];
let next = 0;
const make = (name, w, h, qty) => ({ id: `p${next}`, tint: TINTS[next++ % TINTS.length], name, w, h, qty });
let panes = [make("Shower door", 760, 2000, 6), make("Fixed panel", 900, 2100, 5), make("Railing", 1200, 1050, 8), make("Shelf", 600, 300, 12)];
let plan = null;
let current = 0;
let cut = 0;
let timer = null;
const still = matchMedia("(prefers-reduced-motion:reduce)").matches;
const trim = () => +$("trim").value;

/* ---------- drawing ---------- */
function drawSheet(sheet, count, { labels = true, gap = 9 } = {}) {
  const { w, h } = sheet.stock;
  const byId = new Map(panes.map((p) => [p.id, p]));
  const pieces = piecesAfter(sheet, count, trim());
  const parts = pieces.map((q) => {
    const pane = sheet.placements.find((p) => p.x === q.x && p.y === q.y && p.w === q.w && p.h === q.h);
    const g = Math.min(gap, q.w / 4, q.h / 4);
    const box = `x="${q.x + g}" y="${q.y + g}" width="${q.w - 2 * g}" height="${q.h - 2 * g}"`;
    if (!pane) {
      const offcut = sheet.offcuts.some((o) => o.x === q.x && o.y === q.y && o.w === q.w && o.h === q.h);
      return `<rect class="piece" ${box} style="fill:${offcut ? "transparent" : "var(--paper)"};${offcut ? "stroke-dasharray:34 26;stroke-opacity:.5" : ""}"/>`;
    }
    const info = byId.get(pane.id);
    const size = Math.min(q.w / 7.4, q.h / 3.4, 130);
    const text = labels && size > 42
      ? `<text x="${q.x + q.w / 2}" y="${q.y + q.h / 2 - size * 0.12}" text-anchor="middle" style="font-size:${size}px">${esc(info.name)}</text><text x="${q.x + q.w / 2}" y="${q.y + q.h / 2 + size * 1.02}" text-anchor="middle" style="font-size:${size * 0.86}px;font-weight:450">${q.w} × ${q.h}</text>`
      : "";
    const shine = `<path d="M${q.x + q.w * 0.62} ${q.y + g}h${q.w * 0.13}L${q.x + q.w * 0.42} ${q.y + q.h - g}h${-q.w * 0.13}z" fill="#fff" opacity=".2"/>`;
    return `<rect class="piece" ${box} style="fill:var(--${info.tint})"/>${labels ? shine : ""}${text}`;
  });
  let line = "";
  if (count > 0 && labels) {
    const c = sheet.cuts[count - 1];
    line = `<path d="M${c.x1} ${c.y1}L${c.x2} ${c.y2}" stroke="var(--amber)" stroke-width="20" stroke-linecap="round"/><circle cx="${c.x2}" cy="${c.y2}" r="34" fill="var(--amber)"/>`;
  }
  return `<svg viewBox="-40 -40 ${w + 80} ${h + 80}" xmlns="http://www.w3.org/2000/svg" role="img" aria-label="Sheet ${sheet.stock.id} after ${count} cuts"><rect width="${w}" height="${h}" fill="none" stroke="var(--ink)" stroke-opacity=".35" stroke-width="5"/>${parts.join("")}${line}</svg>`;
}
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;" })[c]);
const pct = (x) => `${(x * 100).toFixed(1)}%`;
const plural = (n, word) => `${n} ${word}${n === 1 ? "" : "s"}`;

function showSheet() {
  const sheet = plan?.sheets[current];
  if (!sheet) return;
  $("cut").max = sheet.cuts.length;
  $("cut").value = cut;
  $("cutv").textContent = `Cut ${cut} of ${sheet.cuts.length}`;
  $("sheet").innerHTML = drawSheet(sheet, cut);
}

function replan({ keepSheet = false } = {}) {
  stop();
  const stock = STOCK.filter((s) => s.on);
  const order = panes.filter((p) => p.qty > 0 && p.w > 0 && p.h > 0).map((p) => ({ id: p.id, w: p.w, h: p.h, qty: p.qty, rotate: $("turn").checked }));
  try {
    if (!order.length) throw new Error("Add a pane to start.");
    if (!stock.length) throw new Error("Pick at least one sheet size.");
    plan = planCuts({ panes: order, stock, trim: trim() });
  } catch (error) {
    plan = null;
    const pane = panes.find((p) => error.message.includes(`Pane ${p.id} `));
    $("result").innerHTML = `<span class="big">${esc(pane ? `${pane.name} is too big` : error.message)}</span>${pane ? "It does not fit any of the selected sheets. Add a larger sheet or allow rotation." : ""}`;
    $("sheet").innerHTML = $("thumbs").innerHTML = $("cutv").textContent = "";
    return;
  }
  if (!keepSheet || current >= plan.sheets.length) current = 0;
  cut = plan.sheets[current].cuts.length;
  const t = plan.totals;
  $("result").innerHTML = `<span class="big">${pct(t.yield)} of the glass is used</span>${plural(t.panes, "pane")} from ${plural(t.sheets, "sheet")} with ${plural(t.cuts, "cut")}. ${((t.stockArea - t.glassArea) / 1e6).toFixed(1)} m² is left over.`;
  showSheet();
  showThumbs();
}
function showThumbs() {
  $("thumbs").innerHTML = plan.sheets
    .map((s, i) => `<button type="button" data-i="${i}" aria-pressed="${i === current}">${drawSheet(s, s.cuts.length, { labels: false, gap: 0 })}Sheet ${i + 1}, ${Math.round(s.yield * 100)}% used</button>`)
    .join("");
}
$("thumbs").onclick = (e) => {
  const button = e.target.closest("button");
  if (!button) return;
  stop();
  current = +button.dataset.i;
  cut = plan.sheets[current].cuts.length;
  showThumbs();
  showSheet();
};

/* ---------- playing the cuts ---------- */
function stop() {
  clearInterval(timer);
  timer = null;
  $("play").textContent = "Cut it";
}
$("play").onclick = () => {
  if (!plan) return;
  if (timer) return stop();
  const total = plan.sheets[current].cuts.length;
  if (still) { cut = cut < total ? cut + 1 : 0; return showSheet(); }
  if (cut >= total) cut = 0;
  $("play").textContent = "Pause";
  showSheet();
  timer = setInterval(() => {
    cut += 1;
    showSheet();
    if (cut >= total) stop();
  }, 420);
};
$("cut").oninput = (e) => { stop(); cut = +e.target.value; showSheet(); };

/* ---------- the order form ---------- */
function showPanes() {
  $("panes").replaceChildren(...panes.map((pane) => {
    const row = document.createElement("div");
    row.className = "row";
    row.innerHTML = `<div class="name"><i style="--c:var(--${pane.tint})"></i><input value="${esc(pane.name)}" aria-label="Pane name" maxlength="22"></div>
<div class="dim"><input inputmode="numeric" value="${pane.w}" aria-label="Width of ${esc(pane.name)}">×<input inputmode="numeric" value="${pane.h}" aria-label="Height of ${esc(pane.name)}"></div>
<div class="step"><button type="button" aria-label="One fewer ${esc(pane.name)}">−</button><output>${pane.qty}</output><button type="button" aria-label="One more ${esc(pane.name)}">+</button></div>`;
    const [name, w, h] = row.querySelectorAll("input");
    name.oninput = () => { pane.name = name.value || "Pane"; showSheet(); };
    for (const [input, key] of [[w, "w"], [h, "h"]]) input.onchange = () => {
      pane[key] = Math.max(50, Math.min(6000, Math.round(+input.value) || pane[key]));
      input.value = pane[key];
      replan();
    };
    const [less, more] = row.querySelectorAll("button");
    const change = (by) => () => { pane.qty = Math.max(0, Math.min(40, pane.qty + by)); row.querySelector("output").textContent = pane.qty; replan({ keepSheet: true }); };
    less.onclick = change(-1);
    more.onclick = change(1);
    return row;
  }));
}
$("add").onclick = () => {
  if (panes.length >= 9) return;
  panes.push(make("New pane", 800, 1200, 2));
  showPanes();
  replan();
};
$("shuffle").onclick = () => {
  const names = ["Window", "Table top", "Partition", "Balcony glass", "Display case", "Skylight", "Mirror", "Door"];
  const between = (a, b, step) => a + step * Math.floor(Math.random() * ((b - a) / step + 1));
  next = 0;
  panes = names.sort(() => Math.random() - 0.5).slice(0, 4).map((n) => make(n, between(400, 1500, 50), between(400, 2100, 50), between(2, 9, 1)));
  showPanes();
  replan();
  $("play").click();
};
$("stock").append(...STOCK.map((size) => {
  const label = document.createElement("label");
  label.innerHTML = `<input type="checkbox"${size.on ? " checked" : ""}> ${size.id}`;
  label.firstChild.onchange = (e) => { size.on = e.target.checked; replan(); };
  return label;
}));
$("turn").onchange = () => replan();
$("trim").oninput = () => { $("trimv").textContent = trim(); replan({ keepSheet: true }); };

/* ---------- comparing stock mixes ---------- */
$("compare").onclick = () => {
  const order = panes.filter((p) => p.qty > 0).map((p) => ({ id: p.id, w: p.w, h: p.h, qty: p.qty, rotate: $("turn").checked }));
  if (!order.length) return;
  const options = [];
  for (let mask = 1; mask < 1 << STOCK.length; mask++) {
    const stock = STOCK.filter((_, i) => mask & (1 << i));
    options.push({ name: stock.map((s) => s.id).join(" + "), stock });
  }
  // When two mixes tie, the one with fewer sizes wins: less to buy, store and find.
  const ranked = compareStock({ panes: order, options, trim: trim() })
    .filter((o) => o.plan)
    .sort((a, b) => b.plan.totals.yield - a.plan.totals.yield || a.sizes - b.sizes)
    .slice(0, 6);
  $("ranking").innerHTML = ranked.length
    ? ranked.map((o, i) => `<li class="${i ? "" : "top"}"><span>${o.name}</span><span>${pct(o.plan.totals.yield)}</span><i style="--v:${pct(o.plan.totals.yield)}"></i><small>${plural(o.sizes, "size")} to stock, ${plural(o.plan.totals.sheets, "sheet")} used</small></li>`).join("")
    : `<li class="empty">None of the combinations can fit this order. Try reducing the size of the largest pane.</li>`;
};
$("save").onclick = () => {
  if (!plan) return;
  const css = getComputedStyle(document.documentElement);
  const svg = drawSheet(plan.sheets[current], plan.sheets[current].cuts.length).replace(/var\((--[\w-]+)\)/g, (_, v) => css.getPropertyValue(v).trim()).replace("<svg ", '<svg font-family="Arial" ');
  const link = document.createElement("a");
  link.href = URL.createObjectURL(new Blob([svg], { type: "image/svg+xml" }));
  link.download = `sheet-${current + 1}.svg`;
  link.click();
  URL.revokeObjectURL(link.href);
};

showPanes();
replan();
if (!still) setTimeout(() => $("play").click(), 700);
