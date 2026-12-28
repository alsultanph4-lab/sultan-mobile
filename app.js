'use strict';
/* PharmaDash — لوحة تحكم الصيدلية — تقرأ بيانات أوريجا سوفت (قراءة فقط) */
const $ = s => document.querySelector(s), $$ = s => [...document.querySelectorAll(s)];
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const fin = n => typeof n === 'number' && isFinite(n);
const fm = (n, d = 0) => fin(n) ? n.toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d }) : '—';
const f2 = n => fin(n) ? n.toLocaleString('en-US', { maximumFractionDigits: 2 }) : '—';
const pc = n => fin(n) ? (n * 100).toFixed(1) + '%' : '—';
const sum = (a, f) => a.reduce((s, x) => s + (f ? f(x) : x), 0);
const pad = n => String(n).padStart(2, '0');
const ds = d => `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}`;
const pd = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const addD = (s, n) => { const d = pd(s); d.setDate(d.getDate() + n); return ds(d); };
const days = (a, b) => Math.round((pd(b) - pd(a)) / 864e5);
const TODAY = ds(new Date());
const WD = ['الأحد', 'الاثنين', 'الثلاثاء', 'الأربعاء', 'الخميس', 'الجمعة', 'السبت'];
let NAVY = '#1A2D5A', SKY = '#2EB6E8', GOLD = '#C9A227';
const COLORS = [NAVY, SKY, GOLD, '#12805a', '#c0392b', '#6b46c1', '#e67e22', '#16a085', '#7f8c8d', '#d35400', '#2c3e50', '#8e44ad'];
const toast = (t, ms = 2600) => { const e = $('#toast'); e.textContent = t; e.style.display = 'block'; clearTimeout(toast.t); toast.t = setTimeout(() => e.style.display = 'none', ms); };

const S = { raw: null, set: {}, market: {}, est: window.MARKET_EST || {}, lic: { active: true }, contacts: [], sent: {}, page: 'overview', mode: 'real', from: '', to: '', charts: {}, tables: {}, cache: {}, sub: {} };

/* ================= فهرسة البيانات ================= */
function indexData() {
  const R = S.raw, P = {}, set = S.set;
  for (const id in R.prods) { const p = R.prods[id]; P[id] = { id: +id, name: p[0], code: p[1], g: p[2], gname: R.groups[p[2]] || 'غير مصنف', price: p[3], cost: p[4], lastCost: p[5], min: p[6], max: p[7], taxp: p[8], created: p[9], st: 0, stCost: 0, sold: 0, soldAll: 0, lastSale: '', lastBuy: '' }; }
  const prod = id => P[id] || (P[id] = { id, name: 'صنف #' + id, code: '', g: 0, gname: 'غير مصنف', price: 0, cost: 0, lastCost: 0, min: 0, max: 0, taxp: 0, st: 0, stCost: 0, lastSale: '', lastBuy: '' });
  for (const id in R.stock) { const p = prod(+id); p.st = R.stock[id][0]; p.stCost = R.stock[id][1]; }
  const SH = R.sh.map(r => ({ id: r[0], d: r[1], h: r[2], tot: r[3], cost: r[4], tax: r[5], dis: r[6], u: r[7] || '—', acc: r[8], w: r[9], ty: r[10], cl: r[11], m: r[12] ?? -1, gr: r[13] ?? (r[3] + (r[6] || 0)), inc: r[14] ?? null, card: r[15] || 0, aid: r[16] || 0, note: r[17] || '', lines: [] }));
  const HM = new Map(SH.map(h => [h.id, h]));
  for (const l of R.sd) { const h = HM.get(l[0]); if (!h) continue; const o = { h, p: l[1], q: l[2], tot: l[3], cost: l[4], tax: l[5], e: l[6] }; h.lines.push(o); const p = prod(l[1]); if (h.d > p.lastSale) p.lastSale = h.d; }
  const RH = R.rh.map(r => ({ id: r[0], d: r[1], tot: r[2], cost: r[3], tax: r[4], u: r[5] || '—', acc: r[6], w: r[7], oh: r[8], gr: r[9] ?? r[2], inc: r[10] ?? null, ty: r[11] ?? 0, aid: r[12] || 0, lines: [] }));
  const RM = new Map(RH.map(h => [h.id, h]));
  for (const l of R.rd) { const h = RM.get(l[0]); if (h) h.lines.push({ h, p: l[1], q: l[2], tot: l[3], cost: l[4], tax: l[5] }); }
  const PH = R.ph.map(r => ({ id: r[0], d: r[1], sup: r[2], gross: r[3], dis: r[4], net: r[5], tax: r[6], tot: r[7], cnt: r[8], u: r[9], ty: r[10], aid: r[11] || 0, lines: [] }));
  const PM = new Map(PH.map(h => [h.id, h]));
  for (const l of R.pd) { const h = PM.get(l[0]); if (!h) continue; h.lines.push({ h, p: l[1], q: l[2], b: l[3], net: l[4], tax: l[5], tot: l[6], pr: l[7], dp: l[8], e: l[9] }); const p = prod(l[1]); if (h.d > p.lastBuy) p.lastBuy = h.d; }
  const PRH = R.prh.map(r => ({ id: r[0], d: r[1], sup: r[2], gross: r[3], net: r[4], tax: r[5], tot: r[6], cnt: r[7], u: r[8], lines: [] }));
  const PRM = new Map(PRH.map(h => [h.id, h]));
  for (const l of R.prd) { const h = PRM.get(l[0]); if (h) h.lines.push({ h, p: l[1], q: l[2], net: l[3], tax: l[4], tot: l[5], e: l[6] }); }
  const dates = [...SH.map(h => h.d), ...PH.map(h => h.d)].filter(Boolean).sort();
  const minD = dates[0] || TODAY, maxD = dates[dates.length - 1] || TODAY;
  // سرعة الدوران (كل الخروج من المخزون بما فيه وصفتي) لآخر N يوم
  const N = +set.velocityDays || 30, vFrom = addD(maxD, -(N - 1)), span = Math.min(N, days(minD, maxD) + 1);
  const outQ = {};
  for (const h of SH) if (h.d >= vFrom) for (const l of h.lines) outQ[l.p] = (outQ[l.p] || 0) + l.q;
  for (const h of RH) if (h.d >= vFrom) for (const l of h.lines) outQ[l.p] = (outQ[l.p] || 0) - l.q;
  for (const id in P) { const p = P[id]; p.vel = Math.max(0, (outQ[id] || 0) / span); p.cover = p.vel > 0 ? p.st / p.vel : (p.st > 0 ? Infinity : NaN); p.margin0 = p.price ? (p.price / (1 + (p.taxp || 0) / 100) - p.cost) / (p.price / (1 + (p.taxp || 0) / 100)) : NaN; }
  const vels = Object.values(P).map(p => p.vel).filter(v => v > 0).sort((a, b) => b - a);
  const fastCut = vels[Math.floor(vels.length * 0.1)] || Infinity;
  const lead = +set.leadDays || 7, deadN = +set.deadDays || 30;
  for (const id in P) {
    const p = P[id], f = [];
    if (p.st <= 0 && p.vel * span >= 2) f.push('out');
    else if (p.vel > 0 && p.cover < lead) f.push('low');
    if (p.st > 0 && (!p.lastSale || days(p.lastSale, maxD) >= deadN)) f.push('dead');
    else if (p.st > 0 && p.vel > 0 && p.cover > 90) f.push('over');
    if (p.vel > 0 && p.vel >= fastCut) f.push('fast');
    if (p.max > 0 && p.st > p.max * 1.5 && !f.includes('dead')) f.push('abovemax');
    p.flags = f;
  }
  // الصلاحية
  const B = R.batches.map(b => { const p = prod(b[0]); const dl = b[2] ? days(TODAY, b[2]) : null; return { p, q: b[1], e: b[2], src: b[3], dl, val: b[1] * (p.cost || 0) }; });
  for (const b of B) { if (b.e && b.dl !== null) { if (!b.p.nextExp || b.e < b.p.nextExp) b.p.nextExp = b.e; } }
  S.D = { P, SH, RH, PH, PRH, B, minD, maxD, vFrom, span, fastCut };
  try { trackProdChanges(); } catch (e) { /* */ }
  S.cache = {};
}
const FL = { out: ['نافد', 't-bad'], low: ['نفاد وشيك', 't-bad'], dead: ['راكد', 't-warn'], over: ['مخزون زائد', 't-warn'], fast: ['سريع الدوران', 't-ok'], abovemax: ['فوق الحد الأعلى', 't-pur'] };
const flagTags = p => (p.flags || []).map(f => `<span class="tag ${FL[f][1]}">${FL[f][0]}</span>`).join(' ');

/* ================= الحساب حسب الفترة والوضع ================= */
const inP = d => d >= S.from && d <= S.to;
const inMode = w => S.mode === 'all' || (S.mode === 'real' ? !w : !!w);
const MODE_N = { real: 'المبيعات الحقيقية (بدون وصفتي)', wasfaty: 'وصفتي فقط', all: 'كل المبيعات (حقيقية + وصفتي)' };
function C() {
  const key = S.from + S.to + S.mode;
  if (S.cache.key === key) return S.cache.v;
  const D = S.D;
  const sh = D.SH.filter(h => inP(h.d) && inMode(h.w)), rh = D.RH.filter(h => inP(h.d) && inMode(h.w));
  const ph = D.PH.filter(h => inP(h.d)), prh = D.PRH.filter(h => inP(h.d));
  const shAll = D.SH.filter(h => inP(h.d)), rhAll = D.RH.filter(h => inP(h.d));
  const tot = h => h.tot, ex = h => h.tot - h.tax;
  const v = {
    sh, rh, ph, prh, shAll, rhAll,
    sales: sum(sh, tot), salesEx: sum(sh, ex), cost: sum(sh, h => h.cost), tax: sum(sh, h => h.tax), n: sh.filter(h => h.tot > 0).length, dis: sum(sh, h => h.dis),
    ret: sum(rh, tot), retEx: sum(rh, ex), retCost: sum(rh, h => h.cost), retTax: sum(rh, h => h.tax), rn: rh.length,
    pur: sum(ph, h => h.tot), purNet: sum(ph, h => h.net), purTax: sum(ph, h => h.tax), purGross: sum(ph, h => h.gross), purDis: sum(ph, h => h.dis), pn: ph.length,
    pret: sum(prh, h => h.tot), pretNet: sum(prh, h => h.net), pretTax: sum(prh, h => h.tax), prn: prh.length
  };
  v.netSales = v.sales - v.ret; v.netEx = v.salesEx - v.retEx; v.profit = (v.salesEx - v.cost) - (v.retEx - v.retCost); v.margin = v.netEx ? v.profit / v.netEx : NaN; v.basket = v.n ? v.sales / v.n : NaN;
  // الأصناف
  const it = new Map();
  const g = p => it.get(p) || (it.set(p, { p: S.D.P[p], q: 0, s: 0, sx: 0, c: 0, t: 0, n: 0, rq: 0, rs: 0, rc: 0 }), it.get(p));
  for (const h of sh) for (const l of h.lines) { const o = g(l.p); o.q += l.q; o.s += l.tot; o.sx += l.tot - l.tax; o.c += l.cost; o.t += l.tax; o.n++; }
  for (const h of rh) for (const l of h.lines) { const o = g(l.p); o.rq += l.q; o.rs += l.tot; o.rc += l.cost; }
  const items = [...it.values()].filter(o => o.p);
  const tsx = sum(items, o => o.sx - (o.rs)) || 1;
  for (const o of items) { o.netQ = o.q - o.rq; o.netS = o.s - o.rs; o.profit = (o.sx - o.c) - (o.rs - o.rc); o.margin = (o.sx - o.rs) ? o.profit / (o.sx - o.rs) : NaN; o.share = (o.sx - o.rs) / tsx; }
  items.sort((a, b) => b.netS - a.netS); let cum = 0; for (const o of items) { cum += Math.max(0, o.share); o.abc = cum <= .8 ? 'A' : cum <= .95 ? 'B' : 'C'; }
  v.items = items;
  S.cache = { key, v };
  return v;
}

/* ================= أدوات العرض ================= */
const kpi = (l, val, cls = '', sub = '') => `<div class="kpi ${cls}"><span>${l}</span><b>${val}</b>${sub ? `<i>${sub}</i>` : ''}</div>`;
const card = (title, body, tools = '') => `<div class="card"><h3>${title}${tools ? `<span class="r">${tools}</span>` : ''}</h3>${body}</div>`;
const cv = (id, cls = '') => `<div class="chart ${cls}"><canvas id="${id}"></canvas></div>`;
const chg = (a, b) => !fin(b) || !b ? '' : `<span class="${a >= b ? 'up' : 'down'}">${a >= b ? '▲' : '▼'} ${Math.abs((a - b) / b * 100).toFixed(0)}%</span> عن الفترة السابقة`;
Chart.defaults.font.family = 'Cairo'; Chart.defaults.font.size = 12; Chart.defaults.color = '#5b6b86';
function chart(id, type, data, opts = {}) {
  if (S.charts[id]) { S.charts[id].destroy(); delete S.charts[id]; }
  const el = document.getElementById(id); if (!el) return;
  const base = { responsive: true, maintainAspectRatio: false, animation: { duration: 300 }, locale: 'en-US', plugins: { legend: { rtl: true, position: 'bottom', labels: { boxWidth: 12, usePointStyle: true } }, tooltip: { rtl: true, textDirection: 'rtl', callbacks: { label: c => ` ${c.dataset.label || c.label}: ${c.formattedValue}` } } } };
  if (type === 'bar' || type === 'line') base.scales = { x: { grid: { display: false }, ticks: { maxRotation: 0, autoSkipPadding: 8 } }, y: { beginAtZero: true, grid: { color: '#eef2f7' }, ticks: { callback: v => fm(v) } } };
  if (opts.indexAxis === 'y') base.scales = { y: { grid: { display: false }, ticks: { autoSkip: false, font: { size: 11 } } }, x: { beginAtZero: true, grid: { color: '#eef2f7' }, ticks: { callback: v => fm(v) } } };
  const o = deepMerge(base, opts);
  S.charts[id] = new Chart(el, { type, data, options: o });
}
function deepMerge(a, b) { for (const k in b) { if (b[k] && typeof b[k] === 'object' && !Array.isArray(b[k]) && a[k] && typeof a[k] === 'object') deepMerge(a[k], b[k]); else a[k] = b[k]; } return a; }
const short = (s, n = 34) => (s = String(s || '')).length > n ? s.slice(0, n - 1) + '…' : s;

/* ---------- رصد تغييرات كروت الأصناف (قبل/بعد) ---------- */
// حقول كارت الصنف المتتبّعة: الاسم، الباركود، سعر البيع، الضريبة، التصنيف، الحدّان
const PLOG_FIELDS = [['n', 'الاسم', p => p.name || ''], ['c', 'الباركود', p => p.code || ''], ['p', 'سعر البيع', p => +p.price || 0], ['tx', 'الضريبة', p => +p.taxp || 0], ['g', 'التصنيف', p => p.gname || ''], ['mn', 'الحد الأدنى', p => +p.min || 0], ['mx', 'الحد الأعلى', p => +p.max || 0]];
async function trackProdChanges() {
  try {
    if (window.__MOBILE) return;                 // التتبّع على المكتبي فقط؛ الجوال يعرض ما وصله
    if (!S.D || !S.D.P || !window.api || !window.api.storeGet) return;
    const cur = {};
    for (const id in S.D.P) { const p = S.D.P[id], o = {}; for (const [k, , g] of PLOG_FIELDS) o[k] = g(p); cur[id] = o; }
    const snap = await window.api.storeGet('prodsnap', null);
    if (!snap || typeof snap !== 'object') { await window.api.storeSet('prodsnap', cur); return; } // أول مرة: خط أساس بلا سجل
    const t = (S.raw && S.raw.meta && S.raw.meta.fileTime) || new Date().toISOString();
    let log = await window.api.storeGet('prodlog', []); if (!Array.isArray(log)) log = [];
    const add = [];
    for (const id in cur) {
      const a = snap[id]; if (!a) continue;      // صنف جديد ليس تغييراً
      const b = cur[id], p = S.D.P[id];
      for (const [k, lbl] of PLOG_FIELDS) {
        const ov = a[k], nv = b[k]; if (ov === undefined) continue;
        const num = typeof nv === 'number' || typeof ov === 'number';
        const changed = num ? Math.abs((+nv || 0) - (+ov || 0)) > 0.0001 : String(ov) !== String(nv);
        if (changed) add.push({ t, id: +id, name: p.name, code: p.code || '', f: k, fn: lbl, o: ov, n: nv });
      }
    }
    if (add.length) { log = log.concat(add); if (log.length > 8000) log = log.slice(log.length - 8000); await window.api.storeSet('prodlog', log); S.prodlog = log; }
    await window.api.storeSet('prodsnap', cur);
    if (add.length && (S.page === 'changelog' || S.page === 'inquiry')) render();
  } catch (e) { try { window.api.log && window.api.log('track ' + e.message); } catch (_) { } }
}

/* ---------- الجداول ---------- */
// spec: {title, sheet, cols:[{k,h,t,sum,html,w}], rows, sort:{k,dir}}
function table(id, spec) {
  S.tables[id] = { pg: 0, q: '', sort: spec.sort || null, ...spec };
  return `<div class="tbl-tools"><input placeholder="بحث في الجدول…" data-tq="${id}"><span class="mut small" id="${id}-cnt"></span><span style="margin-inline-start:auto"></span><button class="sm" data-pdf="${id}">🖨 طباعة PDF</button> <button class="sm" data-tx="${id}">تصدير Excel</button></div><div class="tw"><table id="${id}"></table></div><div class="pager" id="${id}-pg"></div>`;
}
const cellVal = (c, r) => typeof c.k === 'function' ? c.k(r) : r[c.k];
function drawTable(id) {
  const T = S.tables[id], el = document.getElementById(id); if (!T || !el) return;
  let rows = T.rows;
  if (T.q) { const q = T.q.toLowerCase(); rows = rows.filter(r => T.cols.some(c => String(cellVal(c, r) ?? '').toLowerCase().includes(q))); }
  if (T.sort) { const c = T.cols.find(c => c.h === T.sort.k) || T.cols[0], dir = T.sort.dir; rows = [...rows].sort((a, b) => { const x = cellVal(c, a), y = cellVal(c, b); const nx = typeof x === 'number', ny = typeof y === 'number'; if (nx || ny) { const fx = fin(x), fy = fin(y); if (!fx && !fy) return 0; if (!fx) return 1; if (!fy) return -1; return (x - y) * dir; } return String(x ?? '').localeCompare(String(y ?? ''), 'ar') * dir; }); }
  T.view = rows;
  const PS = 150, pages = Math.max(1, Math.ceil(rows.length / PS)); if (T.pg >= pages) T.pg = 0;
  const slice = rows.slice(T.pg * PS, T.pg * PS + PS);
  const fmtC = (c, v) => c.t === 'money' ? fm(v, 2) : c.t === 'int' ? fm(v) : c.t === 'num' ? f2(v) : c.t === 'pct' ? pc(v) : esc(v ?? '');
  el.innerHTML = `<thead><tr>${T.cols.map(c => `<th data-th="${id}" data-h="${esc(c.h)}" class="${T.sort && T.sort.k === c.h ? 'sorted' + (T.sort.dir > 0 ? ' asc' : '') : ''}">${esc(c.h)}</th>`).join('')}</tr></thead><tbody>${slice.map(r => `<tr>${T.cols.map(c => { const v = cellVal(c, r); return `<td class="${c.t && c.t !== 'text' ? 'n' : ''} ${c.wrap ? 'w' : ''}">${c.html ? c.html(r) : fmtC(c, v)}</td>`; }).join('')}</tr>`).join('') || `<tr><td colspan="${T.cols.length}" class="empty">لا توجد بيانات في هذه الفترة</td></tr>`}</tbody>${T.cols.some(c => c.sum) && rows.length ? `<tfoot><tr>${T.cols.map((c, i) => `<td class="n">${i === 0 ? 'الإجمالي' : c.sum ? fmtC(c, sum(rows, r => +cellVal(c, r) || 0)) : ''}</td>`).join('')}</tr></tfoot>` : ''}`;
  $(`#${id}-cnt`).textContent = `${fm(rows.length)} سجل`;
  $(`#${id}-pg`).innerHTML = pages > 1 ? `<button class="sm" data-pg="${id}" data-d="-1">السابق</button> صفحة ${T.pg + 1} من ${pages} <button class="sm" data-pg="${id}" data-d="1">التالي</button>` : '';
}
function sheetOf(T) {
  const rows = T.view || T.rows;
  return { name: T.sheet || T.title, title: T.title, subtitle: periodText(), columns: T.cols.map(c => ({ h: c.h, t: c.t || 'text', sum: !!c.sum, w: c.w })), rows: rows.map(r => T.cols.map(c => { const v = c.x ? c.x(r) : cellVal(c, r); return c.t === 'pct' && fin(v) ? v : v; })) };
}
const periodText = () => `الفترة: ${S.from} إلى ${S.to} — ${MODE_N[S.mode]} — المصدر: أوريجا سوفت (${S.raw?.meta?.source === 'live' ? 'القاعدة الحية' : 'النسخة الاحتياطية'} ${S.raw?.meta?.fileTime ? new Date(S.raw.meta.fileTime).toLocaleString('ar-SA-u-nu-latn') : ''})`;
async function exportSheets(filename, sheets) {
  try { const f = await window.api.saveExcel({ filename, pharmacy: S.set.pharmacy, subtitle: periodText(), sheets }); if (f) { toast('تم الحفظ: ' + f, 4000); window.api.openFile(f); } }
  catch (e) { toast('تعذّر التصدير: ' + e.message, 5000); }
}

/* ---------- طباعة PDF لأي جدول: معاينة + اختيار الأعمدة + خيارات الطباعة ---------- */
function ensurePrintInfra() {
  if (document.getElementById('printArea')) return;
  document.body.appendChild(Object.assign(document.createElement('div'), { id: 'printArea' }));
  document.head.appendChild(Object.assign(document.createElement('style'), { id: 'prPage', textContent: '@page{size:A4 landscape;margin:10mm}' }));
  const css = document.createElement('style'); css.id = 'prCss';
  css.textContent = `#printArea{display:none}
  .pr-paper{background:#fff;color:#111;direction:rtl}
  .pr-hdr{margin-bottom:10px;border-bottom:2px solid #1A2D5A;padding-bottom:6px}
  .pr-ttl{font-size:18px;font-weight:800;color:#1A2D5A}
  .pr-ph{font-weight:700;font-size:13px}.pr-sub,.pr-meta{font-size:11px;color:#555;margin-top:2px}
  .pr-tbl{width:100%;border-collapse:collapse;direction:rtl}
  .pr-tbl th,.pr-tbl td{border:1px solid #cfd6e4;padding:4px 6px;text-align:right}
  .pr-tbl th{background:#1A2D5A;color:#fff;font-weight:700}
  .pr-tbl tbody tr:nth-child(even){background:#f4f7fb}
  .pr-tbl tfoot td{background:#eaf0f7;font-weight:800}
  .pr-tbl .n{text-align:center}.pr-tbl thead{display:table-header-group}
  @media print{body>*:not(#printArea){display:none !important}#printArea{display:block !important}.prv-ov{display:none !important}}
  .prv-ov{position:fixed;inset:0;z-index:9300;display:none}.prv-ov.on{display:block}
  .prv-bk{position:absolute;inset:0;background:rgba(10,20,45,.55)}
  .prv-box{position:absolute;inset:3% 4%;background:#f5f7fb;border-radius:16px;box-shadow:0 24px 70px rgba(0,0,0,.4);display:flex;flex-direction:column;overflow:hidden}
  .prv-top{display:flex;align-items:center;gap:10px;padding:12px 16px;background:#1A2D5A;color:#fff;flex:none}
  .prv-top b{font-size:16px}.prv-sp{margin-inline-start:auto}
  .prv-btn{min-height:40px;border:0;border-radius:10px;padding:0 16px;font-weight:800;cursor:pointer;font-family:inherit}
  .prv-print{background:#C9A227;color:#1A2D5A}.prv-x{background:rgba(255,255,255,.16);color:#fff}
  .prv-main{display:flex;gap:14px;padding:14px;overflow:auto;flex:1}
  .prv-opt{flex:none;width:260px;background:#fff;border-radius:12px;padding:14px;overflow:auto;max-height:100%}
  .prv-opt h4{margin:10px 0 6px;font-size:13px;color:#1A2D5A}.prv-opt h4:first-child{margin-top:0}
  .prv-opt .row{display:flex;flex-wrap:wrap;gap:6px}
  .prv-opt label.ck{display:flex;align-items:center;gap:6px;font-size:12px;width:100%;padding:3px 0;cursor:pointer}
  .prv-opt input[type=text],.prv-opt select{width:100%;min-height:38px;border:1px solid #dde4ef;border-radius:8px;padding:0 8px;font-family:inherit;font-size:13px}
  .prv-opt .seg{display:flex;gap:4px;width:100%}
  .prv-opt .seg button{flex:1;min-height:36px;border:1px solid #dde4ef;background:#fff;border-radius:8px;cursor:pointer;font-family:inherit;font-size:12px}
  .prv-opt .seg button.on{background:#1A2D5A;color:#fff;border-color:#1A2D5A}
  .prv-pv{flex:1;overflow:auto;background:#9aa7bd;border-radius:12px;padding:16px;display:flex;justify-content:center}
  .prv-pv .pr-paper{width:100%;max-width:1000px;padding:20px;box-shadow:0 6px 24px rgba(0,0,0,.25);border-radius:4px;height:fit-content}
  @media(max-width:760px){.prv-main{flex-direction:column}.prv-opt{width:auto}.prv-box{inset:0;border-radius:0}}`;
  document.head.appendChild(css);
}
const stripTags = s => String(s == null ? '' : s).replace(/<[^>]*>/g, '');
const fmtCellP = (c, v) => c.t === 'money' ? fm(v, 2) : c.t === 'int' ? fm(v) : c.t === 'num' ? f2(v) : c.t === 'pct' ? pc(v) : esc(v == null ? '' : v);
function buildPrintHtml(T, o, lim) {
  const cols = o.cols, all = o.rows, capped = lim && all.length > lim, rows = capped ? all.slice(0, lim) : all;
  const head = `<tr>${cols.map(c => `<th>${esc(c.h)}</th>`).join('')}</tr>`;
  const body = all.length ? rows.map(r => `<tr>${cols.map(c => { const v = cellVal(c, r); const t = c.html ? stripTags(c.html(r)) : fmtCellP(c, v); return `<td class="${c.t && c.t !== 'text' ? 'n' : ''}">${t}</td>`; }).join('')}</tr>`).join('') : `<tr><td colspan="${cols.length}" style="text-align:center;padding:14px">لا توجد بيانات</td></tr>`;
  const foot = o.totals && cols.some(c => c.sum) && all.length ? `<tfoot><tr>${cols.map((c, i) => `<td class="n">${i === 0 ? 'الإجمالي' : c.sum ? fmtCellP(c, sum(all, r => +cellVal(c, r) || 0)) : ''}</td>`).join('')}</tr></tfoot>` : '';
  const hdr = o.headerInfo
    ? `<div class="pr-hdr"><div class="pr-ph">${esc(S.set.pharmacy || '')}</div><div class="pr-ttl">${esc(o.title)}</div><div class="pr-sub">${esc(periodText())}</div><div class="pr-meta">عدد السجلات: ${fm(all.length)} — طُبع: ${new Date().toLocaleString('ar-SA-u-nu-latn')}</div></div>`
    : `<div class="pr-hdr"><div class="pr-ttl">${esc(o.title)}</div></div>`;
  const note = capped ? `<div class="pr-meta" style="margin-top:8px">↑ المعاينة تعرض أول ${fm(lim)} من ${fm(all.length)} صفاً — الطباعة تشمل الجميع.</div>` : '';
  return `<div class="pr-paper"><style>@media print{.pr-tbl{font-size:${o.fontPx}px}}</style>${hdr}<table class="pr-tbl" style="font-size:${o.fontPx}px"><thead>${head}</thead><tbody>${body}</tbody>${foot}</table>${note}</div>`;
}
function openPrint(id) {
  const T = S.tables[id]; if (!T) return; ensurePrintInfra();
  const st = { title: T.title || 'قائمة', cols: T.cols.map(() => true), orient: T.cols.length > 6 ? 'landscape' : 'portrait', paper: 'A4', fontPx: 11, scope: 'view', totals: true, headerInfo: true };
  let ov = document.getElementById('prvOv');
  if (!ov) { ov = document.createElement('div'); ov.id = 'prvOv'; ov.className = 'prv-ov'; document.body.appendChild(ov); }
  const rowsOf = () => st.scope === 'all' ? T.rows : (T.view || T.rows);
  const selCols = () => T.cols.filter((c, i) => st.cols[i]);
  const opts = () => ({ title: st.title, cols: selCols(), rows: rowsOf(), totals: st.totals, headerInfo: st.headerInfo, fontPx: st.fontPx });
  const renderPv = () => { const pv = ov.querySelector('.prv-pv'); if (pv) pv.innerHTML = selCols().length ? buildPrintHtml(T, opts(), 200) : '<div style="color:#fff;padding:20px">اختر عموداً واحداً على الأقل</div>'; };
  ov.innerHTML = `<div class="prv-bk"></div><div class="prv-box">
    <div class="prv-top"><b>معاينة الطباعة — ${esc(T.title || '')}</b><span class="prv-sp"></span>
      <button class="prv-btn prv-print">🖨 طباعة / حفظ PDF</button><button class="prv-btn prv-x">إغلاق</button></div>
    <div class="prv-main"><div class="prv-opt">
      <h4>العنوان</h4><div class="row"><input type="text" id="prTitle" value="${esc(st.title)}"></div>
      <h4>الأعمدة المطبوعة</h4><div class="row" id="prCols">${T.cols.map((c, i) => `<label class="ck"><input type="checkbox" data-col="${i}" checked> ${esc(c.h)}</label>`).join('')}</div>
      <h4>الاتجاه</h4><div class="row"><div class="seg" id="prOrient"><button data-o="portrait" class="${st.orient === 'portrait' ? 'on' : ''}">عمودي</button><button data-o="landscape" class="${st.orient === 'landscape' ? 'on' : ''}">أفقي</button></div></div>
      <h4>حجم الورق</h4><div class="row"><select id="prPaper"><option>A4</option><option>A3</option><option>Letter</option></select></div>
      <h4>حجم الخط</h4><div class="row"><div class="seg" id="prFont"><button data-f="9">صغير</button><button data-f="11" class="on">متوسط</button><button data-f="13">كبير</button></div></div>
      <h4>الصفوف</h4><div class="row"><div class="seg" id="prScope"><button data-s="view" class="on">المعروضة</button><button data-s="all">كل الصفوف</button></div></div>
      <h4>خيارات</h4>
      <label class="ck"><input type="checkbox" id="prTot" checked> إظهار صف الإجمالي</label>
      <label class="ck"><input type="checkbox" id="prHdr" checked> ترويسة (الصيدلية + الفترة)</label>
    </div><div class="prv-pv"></div></div></div>`;
  ov.classList.add('on'); renderPv();
  const close = () => ov.classList.remove('on');
  const seg = (sel, key, cb) => { ov.querySelector(sel).onclick = e => { const b = e.target.closest('[data-' + key + ']'); if (!b) return;[...e.currentTarget.children].forEach(x => x.classList.toggle('on', x === b)); cb(b.dataset[key]); }; };
  ov.querySelector('.prv-bk').onclick = close; ov.querySelector('.prv-x').onclick = close;
  ov.querySelector('#prTitle').oninput = e => { st.title = e.target.value; renderPv(); };
  ov.querySelector('#prCols').onchange = e => { const i = e.target.dataset.col; if (i != null) { st.cols[+i] = e.target.checked; renderPv(); } };
  seg('#prOrient', 'o', v => st.orient = v);
  ov.querySelector('#prPaper').onchange = e => st.paper = e.target.value;
  seg('#prFont', 'f', v => { st.fontPx = +v; renderPv(); });
  seg('#prScope', 's', v => { st.scope = v; renderPv(); });
  ov.querySelector('#prTot').onchange = e => { st.totals = e.target.checked; renderPv(); };
  ov.querySelector('#prHdr').onchange = e => { st.headerInfo = e.target.checked; renderPv(); };
  ov.querySelector('.prv-print').onclick = () => {
    if (!selCols().length) return toast('اختر عموداً واحداً على الأقل');
    document.getElementById('prPage').textContent = `@page{size:${st.paper} ${st.orient};margin:10mm}`;
    document.getElementById('printArea').innerHTML = buildPrintHtml(T, opts());
    close(); setTimeout(() => window.print(), 180);
  };
}

/* ================= تقارير قابلة لإعادة الاستخدام (للصفحات والتصدير) ================= */
const colItem = [{ h: 'الباركود', k: r => r.p.code }, { h: 'الصنف', k: r => r.p.name, wrap: 1 }, { h: 'القسم', k: r => r.p.gname }];
const RPT = {
  salesInv: () => ({ title: 'فواتير المبيعات — إجماليات', sheet: 'فواتير المبيعات', rows: C().sh, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'رقم الفاتورة', k: 'id', t: 'int', html: r => `<a class="iq-lnk" data-sxinv="${r.id}" title="عرض تفاصيل الفاتورة">${r.id}</a>` }, { h: 'التاريخ', k: 'd', t: 'date' }, { h: 'الساعة', k: r => r.h >= 0 ? r.h : '', t: 'int' }, { h: 'النوع', k: r => r.w ? 'وصفتي' : 'حقيقية', html: r => r.w ? '<span class="tag t-pur">وصفتي</span>' : '<span class="tag t-info">حقيقية</span>' }, { h: 'الموظف', k: 'u' }, { h: 'العميل', k: 'acc' }, { h: 'عدد الأصناف', k: r => r.lines.length, t: 'int', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }, { h: 'الضريبة', k: 'tax', t: 'money', sum: 1 }, { h: 'التكلفة', k: 'cost', t: 'money', sum: 1 }, { h: 'الربح', k: r => r.tot - r.tax - r.cost, t: 'money', sum: 1 }, { h: 'الهامش', k: r => (r.tot - r.tax) ? (r.tot - r.tax - r.cost) / (r.tot - r.tax) : NaN, t: 'pct' }] }),
  salesDaily: () => { const m = {}; const c = C(); for (const h of c.sh) { const o = m[h.d] || (m[h.d] = { d: h.d, n: 0, s: 0, t: 0, c: 0, r: 0, rc: 0, rt: 0 }); o.n++; o.s += h.tot; o.t += h.tax; o.c += h.cost; } for (const h of c.rh) { const o = m[h.d] || (m[h.d] = { d: h.d, n: 0, s: 0, t: 0, c: 0, r: 0, rc: 0, rt: 0 }); o.r += h.tot; o.rc += h.cost; o.rt += h.tax; } const rows = Object.values(m).sort((a, b) => a.d < b.d ? -1 : 1); for (const o of rows) { o.net = o.s - o.r; o.pr = (o.s - o.t - o.c) - (o.r - o.rt - o.rc); o.mg = (o.s - o.t - o.r + o.rt) ? o.pr / (o.s - o.t - o.r + o.rt) : NaN; o.b = o.n ? o.s / o.n : NaN; } return { title: 'المبيعات اليومية', sheet: 'المبيعات اليومية', rows, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'اليوم', k: r => WD[pd(r.d).getDay()] }, { h: 'الفواتير', k: 'n', t: 'int', sum: 1 }, { h: 'المبيعات', k: 's', t: 'money', sum: 1 }, { h: 'المرتجعات', k: 'r', t: 'money', sum: 1 }, { h: 'صافي المبيعات', k: 'net', t: 'money', sum: 1 }, { h: 'الضريبة', k: 't', t: 'money', sum: 1 }, { h: 'مجمل الربح', k: 'pr', t: 'money', sum: 1 }, { h: 'الهامش', k: 'mg', t: 'pct' }, { h: 'متوسط الفاتورة', k: 'b', t: 'money' }] }; },
  salesItems: () => ({ title: 'أصناف المبيعات — الكمية والتكلفة والربح', sheet: 'أصناف المبيعات', rows: C().items, sort: { k: 'صافي المبيعات', dir: -1 }, cols: [...colItem, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'مرتجع', k: 'rq', t: 'num', sum: 1 }, { h: 'صافي المبيعات', k: 'netS', t: 'money', sum: 1 }, { h: 'التكلفة', k: r => r.c - r.rc, t: 'money', sum: 1 }, { h: 'الربح', k: 'profit', t: 'money', sum: 1 }, { h: 'الهامش', k: 'margin', t: 'pct' }, { h: 'الحصة', k: 'share', t: 'pct' }, { h: 'ABC', k: 'abc' }, { h: 'متوسط سعر البيع', k: r => r.q ? r.s / r.q : NaN, t: 'money' }, { h: 'الرصيد', k: r => r.p.st, t: 'num' }] }),
  groups: () => { const m = {}; for (const o of C().items) { const g = m[o.p.gname] || (m[o.p.gname] = { g: o.p.gname, n: 0, q: 0, s: 0, c: 0, pr: 0 }); g.n++; g.q += o.netQ; g.s += o.netS; g.c += o.c - o.rc; g.pr += o.profit; } const rows = Object.values(m).sort((a, b) => b.s - a.s); const t = sum(rows, r => r.s) || 1; for (const r of rows) { r.sh = r.s / t; r.mg = r.s ? r.pr / (r.s) : NaN; } return { title: 'تجميعات المبيعات حسب القسم', sheet: 'تجميعات الأقسام', rows, cols: [{ h: 'القسم', k: 'g' }, { h: 'عدد الأصناف', k: 'n', t: 'int', sum: 1 }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'صافي المبيعات', k: 's', t: 'money', sum: 1 }, { h: 'التكلفة', k: 'c', t: 'money', sum: 1 }, { h: 'الربح', k: 'pr', t: 'money', sum: 1 }, { h: 'الهامش (من المبيعات شامل الضريبة)', k: 'mg', t: 'pct' }, { h: 'الحصة', k: 'sh', t: 'pct' }] }; },
  employees: () => { const m = {}; for (const h of C().sh) { const o = m[h.u] || (m[h.u] = { u: h.u, n: 0, s: 0, pr: 0, items: 0 }); o.n++; o.s += h.tot; o.pr += h.tot - h.tax - h.cost; o.items += h.lines.length; } const rows = Object.values(m).sort((a, b) => b.s - a.s); for (const r of rows) { r.b = r.n ? r.s / r.n : NaN; r.ipb = r.n ? r.items / r.n : NaN; } return { title: 'أداء الموظفين', sheet: 'الموظفون', rows, cols: [{ h: 'الموظف', k: 'u' }, { h: 'الفواتير', k: 'n', t: 'int', sum: 1 }, { h: 'المبيعات', k: 's', t: 'money', sum: 1 }, { h: 'الربح', k: 'pr', t: 'money', sum: 1 }, { h: 'متوسط الفاتورة', k: 'b', t: 'money' }, { h: 'أصناف/فاتورة', k: 'ipb', t: 'num' }] }; },
  retInv: () => ({ title: 'فواتير مردود المبيعات — إجماليات', sheet: 'مردود المبيعات', rows: C().rh, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'رقم المرتجع', k: 'id', t: 'int' }, { h: 'التاريخ', k: 'd', t: 'date' }, { h: 'فاتورة البيع', k: 'oh', t: 'int' }, { h: 'النوع', k: r => r.w ? 'وصفتي' : 'حقيقية' }, { h: 'الموظف', k: 'u' }, { h: 'العميل', k: 'acc' }, { h: 'عدد الأصناف', k: r => r.lines.length, t: 'int', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }, { h: 'الضريبة', k: 'tax', t: 'money', sum: 1 }, { h: 'التكلفة', k: 'cost', t: 'money', sum: 1 }] }),
  retItems: () => { const m = new Map(); for (const h of C().rh) for (const l of h.lines) { const o = m.get(l.p) || (m.set(l.p, { p: S.D.P[l.p], q: 0, s: 0, c: 0, n: 0 }), m.get(l.p)); o.q += l.q; o.s += l.tot; o.c += l.cost; o.n++; } return { title: 'أصناف مردود المبيعات', sheet: 'أصناف المرتجعات', rows: [...m.values()].filter(o => o.p), sort: { k: 'القيمة', dir: -1 }, cols: [...colItem, { h: 'عدد المرات', k: 'n', t: 'int', sum: 1 }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'القيمة', k: 's', t: 'money', sum: 1 }, { h: 'التكلفة', k: 'c', t: 'money', sum: 1 }] }; },
  wasfaty: () => { const m = new Map(); for (const h of S.D.SH) if (h.w && inP(h.d)) for (const l of h.lines) { const o = m.get(l.p) || (m.set(l.p, { p: S.D.P[l.p], q: 0, s: 0, c: 0, n: 0 }), m.get(l.p)); o.q += l.q; o.s += l.tot; o.c += l.cost; o.n++; } return { title: 'أصناف وصفتي المصروفة (تسجيل مخزون وتكلفة)', sheet: 'وصفتي', rows: [...m.values()].filter(o => o.p), sort: { k: 'التكلفة', dir: -1 }, cols: [...colItem, { h: 'عدد الوصفات', k: 'n', t: 'int', sum: 1 }, { h: 'الكمية المصروفة', k: 'q', t: 'num', sum: 1 }, { h: 'التكلفة', k: 'c', t: 'money', sum: 1 }, { h: 'القيمة المسجلة', k: 's', t: 'money', sum: 1 }, { h: 'الرصيد', k: r => r.p.st, t: 'num' }] }; },
  purInv: () => ({ title: 'فواتير المشتريات — إجماليات', sheet: 'فواتير المشتريات', rows: C().ph, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'رقم الفاتورة', k: 'id', t: 'int' }, { h: 'التاريخ', k: 'd', t: 'date' }, { h: 'المورد', k: 'sup' }, { h: 'عدد الأصناف', k: 'cnt', t: 'int', sum: 1 }, { h: 'القيمة بسعر البيع', k: 'gross', t: 'money', sum: 1 }, { h: 'الخصم', k: 'dis', t: 'money', sum: 1 }, { h: 'نسبة الخصم', k: r => r.gross ? r.dis / r.gross : NaN, t: 'pct' }, { h: 'الصافي قبل الضريبة', k: 'net', t: 'money', sum: 1 }, { h: 'الضريبة', k: 'tax', t: 'money', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }, { h: 'المستخدم', k: 'u' }] }),
  purSup: () => { const m = {}; for (const h of C().ph) { const o = m[h.sup] || (m[h.sup] = { s: h.sup, n: 0, gross: 0, dis: 0, net: 0, tax: 0, tot: 0, items: 0, last: '' }); o.n++; o.gross += h.gross; o.dis += h.dis; o.net += h.net; o.tax += h.tax; o.tot += h.tot; o.items += h.cnt; if (h.d > o.last) o.last = h.d; } for (const h of C().prh) { const o = m[h.sup] || (m[h.sup] = { s: h.sup, n: 0, gross: 0, dis: 0, net: 0, tax: 0, tot: 0, items: 0, last: '' }); o.ret = (o.ret || 0) + h.tot; } const rows = Object.values(m).sort((a, b) => b.tot - a.tot); return { title: 'المشتريات حسب المورد', sheet: 'الموردون', rows, cols: [{ h: 'المورد', k: 's' }, { h: 'الفواتير', k: 'n', t: 'int', sum: 1 }, { h: 'الأصناف', k: 'items', t: 'int', sum: 1 }, { h: 'القيمة بسعر البيع', k: 'gross', t: 'money', sum: 1 }, { h: 'الخصم', k: 'dis', t: 'money', sum: 1 }, { h: 'متوسط الخصم', k: r => r.gross ? r.dis / r.gross : NaN, t: 'pct' }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }, { h: 'المرتجع', k: r => r.ret || 0, t: 'money', sum: 1 }, { h: 'آخر توريد', k: 'last', t: 'date' }] }; },
  purItems: () => { const m = new Map(); for (const h of C().ph) for (const l of h.lines) { const o = m.get(l.p) || (m.set(l.p, { p: S.D.P[l.p], q: 0, b: 0, net: 0, tax: 0, n: 0, sups: new Set(), last: '', lastU: NaN, prevU: NaN, dp: 0 }), m.get(l.p)); o.q += l.q; o.b += l.b; o.net += l.net; o.tax += l.tax; o.n++; o.sups.add(h.sup); o.dp += l.dp; const u = l.q ? l.net / l.q : NaN; if (h.d >= o.last) { o.prevU = o.lastU; o.lastU = u; o.last = h.d; } } const rows = [...m.values()].filter(o => o.p); for (const o of rows) { o.avgU = o.q ? o.net / o.q : NaN; o.effU = (o.q + o.b) ? o.net / (o.q + o.b) : NaN; o.dpA = o.n ? o.dp / o.n / 100 : NaN; o.chg = fin(o.prevU) && o.prevU ? (o.lastU - o.prevU) / o.prevU : NaN; } return { title: 'أصناف المشتريات', sheet: 'أصناف المشتريات', rows, sort: { k: 'الصافي', dir: -1 }, cols: [...colItem, { h: 'مرات الشراء', k: 'n', t: 'int', sum: 1 }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'بونص', k: 'b', t: 'num', sum: 1 }, { h: 'الصافي', k: 'net', t: 'money', sum: 1 }, { h: 'متوسط تكلفة الوحدة', k: 'avgU', t: 'money' }, { h: 'التكلفة بعد البونص', k: 'effU', t: 'money' }, { h: 'آخر تكلفة', k: 'lastU', t: 'money' }, { h: 'تغير التكلفة', k: 'chg', t: 'pct', html: r => fin(r.chg) && Math.abs(r.chg) > .001 ? `<span class="${r.chg > 0 ? 'down' : 'up'}">${pc(r.chg)}</span>` : '—' }, { h: 'متوسط الخصم', k: 'dpA', t: 'pct' }, { h: 'سعر البيع', k: r => r.p.price, t: 'money' }, { h: 'الموردون', k: r => [...r.sups].join('، '), wrap: 1 }] }; },
  pretInv: () => ({ title: 'فواتير مردود المشتريات — إجماليات', sheet: 'مردود المشتريات', rows: C().prh, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'رقم المرتجع', k: 'id', t: 'int' }, { h: 'التاريخ', k: 'd', t: 'date' }, { h: 'المورد', k: 'sup' }, { h: 'عدد الأصناف', k: 'cnt', t: 'int', sum: 1 }, { h: 'القيمة بسعر البيع', k: 'gross', t: 'money', sum: 1 }, { h: 'الصافي', k: 'net', t: 'money', sum: 1 }, { h: 'الضريبة', k: 'tax', t: 'money', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }, { h: 'المستخدم', k: 'u' }] }),
  pretItems: () => { const rows = []; for (const h of C().prh) for (const l of h.lines) if (S.D.P[l.p]) rows.push({ p: S.D.P[l.p], d: h.d, sup: h.sup, q: l.q, net: l.net, tax: l.tax, tot: l.tot, e: l.e }); return { title: 'أصناف مردود المشتريات', sheet: 'أصناف مردود المشتريات', rows, sort: { k: 'التاريخ', dir: -1 }, cols: [{ h: 'التاريخ', k: 'd', t: 'date' }, { h: 'المورد', k: 'sup' }, ...colItem, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'الصافي', k: 'net', t: 'money', sum: 1 }, { h: 'الضريبة', k: 'tax', t: 'money', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }, { h: 'الصلاحية', k: 'e', t: 'date' }] }; },
  stock: (filter) => { let rows = Object.values(S.D.P).filter(p => p.st > 0 || p.vel > 0); if (filter) rows = rows.filter(p => filter === 'all' ? true : p.flags.includes(filter)); const cov = +S.set.coverDays || 30, lead = +S.set.leadDays || 7; const realQ = new Map(), wasQ = new Map(), addQ = (m, pid, q) => { const po = S.D.P[pid]; if (po) m.set(po, (m.get(po) || 0) + q); }; for (const h of S.D.SH) if (inP(h.d)) for (const l of h.lines) addQ(h.w ? wasQ : realQ, l.p, l.q); for (const h of S.D.RH) if (inP(h.d)) for (const l of h.lines) addQ(h.w ? wasQ : realQ, l.p, -l.q); return { title: 'المخزون وحالة كل صنف', sheet: 'المخزون', rows, sort: { k: 'قيمة المخزون (تكلفة)', dir: -1 }, cols: [{ h: 'الباركود', k: 'code' }, { h: 'الصنف', k: 'name', wrap: 1 }, { h: 'القسم', k: 'gname' }, { h: 'الرصيد', k: 'st', t: 'num', sum: 1 }, { h: 'قيمة المخزون (تكلفة)', k: p => p.st > 0 ? p.st * p.cost : 0, t: 'money', sum: 1 }, { h: 'قيمة المخزون (بيع)', k: p => p.st > 0 ? p.st * p.price : 0, t: 'money', sum: 1 }, { h: 'المباع حقيقي', k: p => realQ.get(p) || 0, t: 'num', sum: 1 }, { h: 'المباع وصفتي', k: p => wasQ.get(p) || 0, t: 'num', sum: 1 }, { h: 'المباع الكل', k: p => (realQ.get(p) || 0) + (wasQ.get(p) || 0), t: 'num', sum: 1 }, { h: 'البيع اليومي', k: 'vel', t: 'num' }, { h: 'يكفي (يوم)', k: p => fin(p.cover) ? Math.round(p.cover) : (p.cover === Infinity ? 99999 : NaN), x: p => fin(p.cover) ? Math.round(p.cover) : '', t: 'int', html: p => fin(p.cover) ? fm(p.cover) : p.cover === Infinity ? '∞' : '—' }, { h: 'الحد الأدنى', k: 'min', t: 'num' }, { h: 'الحد الأعلى', k: 'max', t: 'num' }, { h: 'كمية الطلب المقترحة', k: p => p.vel > 0 ? Math.max(0, Math.ceil(p.vel * (cov + lead) - Math.max(0, p.st))) : 0, t: 'int', sum: 1 }, { h: 'آخر بيع', k: 'lastSale', t: 'date' }, { h: 'آخر شراء', k: 'lastBuy', t: 'date' }, { h: 'أقرب صلاحية', k: p => p.nextExp || '', t: 'date' }, { h: 'الحالة', k: p => p.flags.map(f => FL[f][0]).join('، '), html: p => flagTags(p) || '<span class="tag t-ok">طبيعي</span>' }] }; },
  expiry: (bucket) => { let rows = S.D.B.filter(b => b.q > 0); if (bucket) rows = rows.filter(b => expBucket(b) === bucket); return { title: 'تواريخ الصلاحية (تقدير حسب أحدث التوريدات)', sheet: 'الصلاحية', rows, sort: { k: 'متبقي (يوم)', dir: 1 }, cols: [{ h: 'الباركود', k: r => r.p.code }, { h: 'الصنف', k: r => r.p.name, wrap: 1 }, { h: 'القسم', k: r => r.p.gname }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'تاريخ الانتهاء', k: 'e', t: 'date' }, { h: 'متبقي (يوم)', k: r => r.dl ?? NaN, t: 'int' }, { h: 'القيمة بالتكلفة', k: 'val', t: 'money', sum: 1 }, { h: 'البيع اليومي', k: r => r.p.vel, t: 'num' }, { h: 'يكفي لتصريفها (يوم)', k: r => r.p.vel > 0 ? Math.round(r.q / r.p.vel) : NaN, t: 'int' }, { h: 'المصدر', k: 'src' }, { h: 'الإجراء المقترح', k: expAction, wrap: 1 }] }; },
  tax: () => { const m = {}; const add = (d, k, v) => { const mm = d.slice(0, 7); (m[mm] || (m[mm] = { m: mm, out: 0, outRet: 0, inp: 0, inRet: 0, outW: 0 }))[k] += v; }; for (const h of S.D.SH) if (inP(h.d)) { add(h.d, 'out', h.tax); if (h.w) add(h.d, 'outW', h.tax); } for (const h of S.D.RH) if (inP(h.d)) add(h.d, 'outRet', h.tax); for (const h of S.D.PH) if (inP(h.d)) add(h.d, 'inp', h.tax); for (const h of S.D.PRH) if (inP(h.d)) add(h.d, 'inRet', h.tax); const rows = Object.values(m).sort((a, b) => a.m < b.m ? -1 : 1); for (const r of rows) r.net = (r.out - r.outRet) - (r.inp - r.inRet); return { title: 'الضريبة — المخرجات والمدخلات وصافي المستحق', sheet: 'الضريبة', rows, cols: [{ h: 'الشهر', k: 'm' }, { h: 'ضريبة المبيعات', k: 'out', t: 'money', sum: 1 }, { h: 'منها وصفتي', k: 'outW', t: 'money', sum: 1 }, { h: 'ضريبة مردود المبيعات', k: 'outRet', t: 'money', sum: 1 }, { h: 'ضريبة المشتريات', k: 'inp', t: 'money', sum: 1 }, { h: 'ضريبة مردود المشتريات', k: 'inRet', t: 'money', sum: 1 }, { h: 'صافي الضريبة المستحقة', k: 'net', t: 'money', sum: 1 }] }; },
  offers: (cls) => { let rows = offerRows(); if (cls) rows = rows.filter(r => r.cls === cls || r.tags.includes(cls)); return { title: 'تقسيم الأصناف التلقائي والعروض المقترحة', sheet: 'العروض المقترحة', rows, sort: { k: 'الأولوية', dir: -1 }, cols: [...colItem, { h: 'الفئة', k: r => OC[r.cls][0], html: r => `<span class="tag ${OC[r.cls][1]}">${OC[r.cls][0]}</span> ${r.tags.map(t => `<span class="tag t-info">${TG[t]}</span>`).join(' ')}` }, { h: 'سعر البيع', k: r => r.p.price, t: 'money' }, { h: 'الهامش الحالي', k: 'm0', t: 'pct' }, { h: 'البيع اليومي', k: r => r.p.vel, t: 'num' }, { h: 'الرصيد', k: r => r.p.st, t: 'num' }, { h: 'العرض المقترح', k: 'offer', wrap: 1 }, { h: 'السعر بعد العرض', k: 'np', t: 'money' }, { h: 'الهامش بعد العرض', k: 'nm', t: 'pct', html: r => `<span style="color:${r.nm < .08 ? 'var(--bad)' : r.nm < .15 ? 'var(--warn)' : 'var(--ok)'}">${pc(r.nm)}</span>` }, { h: 'الأولوية', k: 'prio', t: 'int' }] }; },
  market: (showAll) => { let rows = Object.values(S.D.P).filter(p => p.price > 0 && (p.st > 0 || p.vel > 0)).map(p => { const mk = mkPrice(p), sf = !!(mk[3] && mk[3].x), rf = sf ? null : mkRef(p); return { p, sf, sfx: sf ? mk[3].x : null, mk: mk[0], conf: mk[1], src: mk[2], lo: rf ? rf[1] : NaN, hi: rf ? rf[2] : NaN, rb: rf ? rf[0] : NaN, diff: fin(mk[0]) && mk[0] ? (p.price - mk[0]) / mk[0] : NaN }; }); if (!showAll) rows = rows.filter(r => fin(r.mk)); return { title: 'مقارنة سعر البيع بسعر السوق', sheet: 'مقارنة السوق', rows, sort: { k: 'الفرق', dir: -1 }, cols: [...colItem, { h: 'سعرنا', k: r => r.p.price, t: 'money' }, { h: 'سعر السوق', k: 'mk', t: 'money', html: r => r.sf ? `<b>${fm(r.mk, 2)}</b> <span class="tag t-info" title="${esc(r.sfx[1] || '')} — ${esc(String(r.sfx[0]))}">الهيئة</span>` : `<input class="mp-in" type="number" step="0.05" data-mp="${r.p.id}" value="${fin(r.mk) ? r.mk : ''}" placeholder="أدخل">` }, { h: 'أدنى السوق', k: 'lo', t: 'money' }, { h: 'أعلى السوق', k: 'hi', t: 'money' }, { h: 'موقع سعرنا', k: r => mkRange(r)[0], html: r => { const v = mkRange(r); return v[0] ? `<span class="tag ${v[1]}">${v[0]}</span>` : '—'; } }, { h: 'الفرق', k: 'diff', t: 'pct', html: r => fin(r.diff) ? `<span class="${r.diff > .05 ? 'down' : r.diff < -.05 ? 'up' : ''}">${pc(r.diff)}</span>` : '—' }, { h: 'الحكم', k: r => mkVerdict(r)[0], html: r => { const v = mkVerdict(r); return v[0] ? `<span class="tag ${v[1]}">${v[0]}</span>` : ''; } }, { h: 'الثقة', k: 'conf' }, { h: 'المصدر', k: 'src' }, { h: 'الاسم في الهيئة', k: r => r.sfx ? r.sfx[1] : '', wrap: 1 }, { h: 'التكلفة', k: r => r.p.cost, t: 'money' }, { h: 'الهامش الحالي', k: r => r.p.margin0, t: 'pct' }, { h: 'البيع اليومي', k: r => r.p.vel, t: 'num' }] }; },
  alerts: () => ({ title: 'التنبيهات', sheet: 'التنبيهات', rows: alertsList(), cols: [{ h: 'إرسال للمسؤول', k: r => sentText(r), html: r => `<button class="sm ${S.sent[r.key] ? '' : 'pri'}" data-al="${esc(r.key)}">${S.sent[r.key] ? 'أُرسل ✓ — إعادة' : 'إرسال واتساب'}</button>${S.sent[r.key] ? `<div class="mut small">${esc(S.sent[r.key].to)} — ${esc(fmtTime(S.sent[r.key].at))}</div>` : ''}` }, { h: 'الأهمية', k: 'sev', html: r => `<span class="tag ${r.sev === 'عاجل' ? 't-bad' : r.sev === 'مهم' ? 't-warn' : 't-info'}">${r.sev}</span>` }, { h: 'النوع', k: 'type' }, { h: 'الصنف / البند', k: 'item', wrap: 1 }, { h: 'التفاصيل', k: 'det', wrap: 1 }, { h: 'الإجراء', k: 'act', wrap: 1 }, { h: 'المسؤول', k: 'who' }] })
};

/* ---------- الصلاحية ---------- */
const EXB = [['expired', 'منتهي', 't-bad'], ['30', 'خلال 30 يوم', 't-bad'], ['90', '31–90 يوم', 't-warn'], ['180', '91–180 يوم', 't-gold'], ['365', '181–365 يوم', 't-info'], ['far', 'أكثر من سنة', 't-ok'], ['unk', 'غير معروف', 't-pur']];
const expBucket = b => b.dl === null || !b.e ? 'unk' : b.dl < 0 ? 'expired' : b.dl <= 30 ? '30' : b.dl <= 90 ? '90' : b.dl <= 180 ? '180' : b.dl <= 365 ? '365' : 'far';
function expAction(b) {
  if (b.dl === null) return 'سجّل تاريخ الصلاحية عند الجرد';
  if (b.dl < 0) return 'اسحبه من الرف فوراً وسجّل إتلاف أو إرجاع';
  const sell = b.p.vel > 0 ? b.q / b.p.vel : Infinity;
  if (b.dl <= 90 && sell > b.dl) return 'لن يُباع قبل الانتهاء — أرجعه للمورد أو عرض تصفية عاجل';
  if (b.dl <= 90) return 'قدّمه على الرف (FEFO) ونبّه الصيدلي';
  if (b.dl <= 180 && sell > b.dl) return 'ابدأ عرضاً الآن لتصريفه قبل الانتهاء';
  return 'طبيعي';
}

/* ---------- السوق ---------- */
// مرجع أسعار السوق الاسترشادي (ملف): بالباركود، أو برقم الصنف بشرط تطابق الاسم
function mkRef(p) { const R = window.MARKET_REF; if (!R || !p) return null; const c = String(p.code || ''); if (c.length >= 6 && R.b[c]) return R.b[c]; const x = R.i[p.id], nn = s => String(s || '').toLowerCase().replace(/[ً-ْـ]/g, '').replace(/[أإآ]/g, 'ا').replace(/\s+/g, ' ').trim(); return x && nn(x[3]) === nn(p.name) ? x : null; }
// الأدوية: سعر السوق = سعر الهيئة الرسمي (من قائمة أسعار الهيئة المرتبطة بالصنف)، ولا يُستخدم التقدير التقريبي
function mkSf(p) { if (!p || p.g !== 1 || typeof sfdaMatch !== 'function' || !S.sfda || S.sfda.v !== 2) return null; const m = sfdaMatch().get(p.id); return m && +m.x[11] > 0 ? m : null; }
function mkPrice(p) { const sf = mkSf(p); if (sf) return [+sf.x[11], 'رسمي', 'سعر الهيئة', sf]; const u = S.market[p.id]; if (u && fin(+u)) return [+u, 'مؤكد', 'إدخالك']; const rf = mkRef(p); if (rf) return [rf[0], 'مرجع', 'ملف أسعار السوق', rf[1], rf[2]]; const e = p.g === 1 ? null : S.est[p.code]; if (e) return [e[0], e[1] === 'م' ? 'متوسطة' : 'منخفضة', 'تقدير Claude']; return [NaN, '', '']; }
function mkRange(r) { if (r.sf) return r.p.price - r.mk > .01 ? ['أعلى من سعر الهيئة', 't-bad'] : r.diff < -.05 ? ['أقل من سعر الهيئة', 't-pur'] : ['مطابق لسعر الهيئة', 't-ok']; if (!fin(r.lo) || !fin(r.hi)) return ['', '']; const pr = r.p.price; if (pr > r.hi + .005) return ['أعلى من النطاق', 't-bad']; if (pr < r.lo - .005) return ['أقل من النطاق', 't-pur']; return ['ضمن النطاق', 't-ok']; }
function mkVerdict(r) { if (!fin(r.diff)) return ['', '']; if (r.sf) return r.p.price - r.mk > .01 ? ['مخالفة — أعلى من سعر الهيئة', 't-bad'] : r.diff < -.05 ? ['أقل من المعتمد — فرصة رفع', 't-pur'] : ['مطابق للسعر الرسمي', 't-ok']; if (r.diff > .1) return ['أغلى من السوق بوضوح', 't-bad']; if (r.diff > .03) return ['أغلى قليلاً', 't-warn']; if (r.diff < -.1) return ['أرخص بوضوح — فرصة رفع', 't-pur']; if (r.diff < -.03) return ['أرخص قليلاً', 't-info']; return ['مطابق للسوق', 't-ok']; }

/* ---------- التقسيم التلقائي والعروض ---------- */
const OC = { star: ['نجم', 't-gold'], horse: ['مطلوب بهامش ضعيف', 't-info'], puzzle: ['ربحي قليل البيع', 't-pur'], dog: ['راكد / ضعيف', 't-bad'], expiring: ['قرب انتهاء', 't-bad'] };
const TG = { fast: 'سريع الدوران', over: 'مخزون زائد', winter: 'موسم الشتاء', summer: 'موسم الصيف', baby: 'الأم والطفل', beauty: 'عناية وجمال' };
const KW = { winter: /cold|flu|cough|vicks|فيكس|زكام|كحة|سعال|مرطب|lip|شفاه|vitamin c|فيتامين سي|zinc|زنك|strepsils|ستربسلز|nasal|انف|بخاخ انف|thermom|حراره|nebul|بخار|hand cream|كريم يد|vaselin|فازلين/i, summer: /spf|sun|شمس|واقي|حروق|insect|بعوض|طارد|deodor|عرق|after sun/i, baby: /baby|بيبي|اطفال|أطفال|حفاض|حليب|سيريلاك|رضاعة|pampers|بامبرز/i, beauty: /cream|كريم|serum|سيروم|شامبو|shampoo|غسول|clean|ماسك|mask|صبغة|عطر|perfume|لوشن|lotion/i };
function offerRows() {
  if (S.cache.offers) return S.cache.offers;
  const TM = (+S.set.targetMargin || 25) / 100, D = S.D, P = Object.values(D.P).filter(p => p.price > 0 && (p.st > 0 || p.vel > 0) && fin(p.margin0));
  const vels = P.map(p => p.vel).filter(v => v > 0), avgV = vels.length ? sum(vels) / vels.length : 0;
  const month = new Date().getMonth() + 1, isWinter = [11, 12, 1, 2].includes(month), isSummer = [5, 6, 7, 8, 9].includes(month);
  const rows = [];
  for (const p of P) {
    const pop = p.vel >= avgV * .7 && p.vel > 0, hi = p.margin0 >= TM;
    let cls = p.vel <= 0 ? 'dog' : pop && hi ? 'star' : pop ? 'horse' : hi ? 'puzzle' : 'dog';
    const exp = p.nextExp && days(TODAY, p.nextExp) <= 120 && p.st > 0;
    if (exp) cls = 'expiring';
    const tags = []; if (p.flags.includes('fast')) tags.push('fast'); if (p.flags.includes('over') || p.flags.includes('abovemax')) tags.push('over');
    for (const k of ['winter', 'summer', 'baby', 'beauty']) if (KW[k].test(p.name) || (k === 'baby' && /حفايظ|حليب/.test(p.gname)) || (k === 'beauty' && /تجميل/.test(p.gname))) tags.push(k);
    const ex = p.price / (1 + (p.taxp || 0) / 100), m = p.margin0;
    let offer, np = p.price, nm = m, prio = 0;
    const mAfter = d => (ex * (1 - d) - p.cost) / (ex * (1 - d));
    if (cls === 'expiring') { const d = Math.min(.5, Math.max(.15, m - .02)); np = p.price * (1 - d); nm = mAfter(d); offer = `تصفية قبل الانتهاء: خصم ${Math.round(d * 100)}% أو إرجاع للمورد — ينتهي ${p.nextExp}`; prio = 100; }
    else if (cls === 'dog' && p.st > 0) { const d = Math.max(.1, Math.min(.4, Math.floor((m - .05) * 20) / 20)); np = p.price * (1 - d); nm = mAfter(d); offer = m > .15 ? `تصفية: خصم ${Math.round(d * 100)}%، أو هدية مع صنف نجم` : 'هدية مع صنف نجم أو ضمن باقة — لا تخفّض سعره أكثر'; prio = 60 + Math.min(30, p.st * p.cost / 100); }
    else if (cls === 'puzzle') { const d2 = m >= .4 ? .5 : .25; np = (p.price + p.price * (1 - d2)) / 2; nm = (2 * ex - ex * d2 - 2 * p.cost) / (2 * ex - ex * d2); offer = `الحبة الثانية بخصم ${d2 * 100}% + توصية الصيدلي + حالة سناب`; prio = 50; }
    else if (cls === 'horse') { offer = 'لا تخفيض — اربطه بباقة مع صنف عالي الهامش، وفاوض المورد على بونص'; prio = 40; }
    else { offer = tags.includes('over') ? 'اشترِ 2 واحصل على الثالث مجاناً (المخزون كبير والهامش يسمح)' : 'لا خصم — اعرضه في الواجهة، نقاط مضاعفة أو هدية صغيرة'; if (tags.includes('over') && m >= .34) { np = p.price * 2 / 3; nm = (2 * ex - 3 * p.cost) / (2 * ex); } prio = 30; }
    if ((isWinter && tags.includes('winter')) || (isSummer && tags.includes('summer'))) prio += 25;
    rows.push({ p, cls, tags, m0: m, offer, np, nm, prio: Math.round(prio) });
  }
  S.cache.offers = rows; return rows;
}
function bundles() {
  const c = C(), pairs = new Map(), cnt = new Map();
  for (const h of c.sh) { if (h.w) continue; const ps = [...new Set(h.lines.map(l => l.p))].slice(0, 15); for (const a of ps) cnt.set(a, (cnt.get(a) || 0) + 1); for (let i = 0; i < ps.length; i++) for (let j = i + 1; j < ps.length; j++) { const k = ps[i] < ps[j] ? ps[i] + '-' + ps[j] : ps[j] + '-' + ps[i]; pairs.set(k, (pairs.get(k) || 0) + 1); } }
  const n = c.sh.filter(h => !h.w).length || 1;
  return [...pairs].filter(([, v]) => v >= 3).map(([k, v]) => { const [a, b] = k.split('-').map(Number); const pa = S.D.P[a], pb = S.D.P[b]; const lift = v * n / ((cnt.get(a) || 1) * (cnt.get(b) || 1)); return { a: pa, b: pb, v, lift, conf: v / Math.min(cnt.get(a), cnt.get(b)) }; }).filter(x => x.a && x.b).sort((x, y) => y.v - x.v).slice(0, 40);
}
/* البيع المكمّل للأدوية: لكل دواء، الأصناف الأكثر صرفاً معه في نفس الفاتورة */
function medCross() {
  if (S.cache.medCross) return S.cache.medCross;
  const c = C(), cnt = new Map(), part = new Map();
  for (const h of c.sh) { if (h.w) continue; const ps = [...new Set(h.lines.map(l => l.p))].slice(0, 15); for (const a of ps) cnt.set(a, (cnt.get(a) || 0) + 1); for (let i = 0; i < ps.length; i++) { const pa = S.D.P[ps[i]]; if (!pa || pa.g !== 1) continue; let mm = part.get(ps[i]); if (!mm) { mm = new Map(); part.set(ps[i], mm); } for (let j = 0; j < ps.length; j++) if (j !== i) mm.set(ps[j], (mm.get(ps[j]) || 0) + 1); } }
  const n = c.sh.filter(h => !h.w).length || 1, rows = [];
  for (const [med, mm] of part) { const pm = S.D.P[med]; if (!pm) continue; const comps = [...mm].map(([pid, v]) => { const pp = S.D.P[pid]; return pp ? { p: pp, v, lift: v * n / ((cnt.get(med) || 1) * (cnt.get(pid) || 1)), conf: v / (cnt.get(med) || 1) } : null; }).filter(Boolean).sort((a, b) => b.v - a.v).slice(0, 3); if (comps.length && comps[0].v >= 2) rows.push({ p: pm, times: cnt.get(med) || 0, comps }); }
  rows.sort((a, b) => b.times - a.times);
  S.cache.medCross = rows; return rows;
}
/* رفع القيمة للأدوية: لكل دواء، عبوة/بديل أعلى سعراً من نفس العائلة (أول كلمتين من الاسم) متوفر بالمخزون */
function medUpsell() {
  if (S.cache.medUp) return S.cache.medUp;
  const meds = Object.values(S.D.P).filter(p => p.g === 1 && p.price > 0);
  const key = p => normName(p.name).split(' ').filter(x => x.length >= 2 && !/^\d+$/.test(x)).slice(0, 2).join(' ');
  const byK = {}; for (const p of meds) { const k = key(p); if (k) (byK[k] || (byK[k] = [])).push(p); }
  const rows = [];
  for (const p of meds) { if (!(p.vel > 0)) continue; const k = key(p); const fam = (byK[k] || []).filter(q => q.id !== p.id && q.price > p.price * 1.1 && q.st > 0).sort((a, b) => a.price - b.price); if (!fam.length) continue; const up = fam[0]; rows.push({ p, up, diff: up.price - p.price, upM: up.margin0 }); }
  rows.sort((a, b) => b.p.vel - a.p.vel);
  S.cache.medUp = rows.slice(0, 60); return S.cache.medUp;
}

/* ---------- التنبيهات ---------- */
function alertsList() {
  if (S.cache.alerts) return S.cache.alerts;
  const L = [], D = S.D, P = Object.values(D.P), cov = +S.set.coverDays || 30, lead = +S.set.leadDays || 7;
  for (const p of P) {
    if (p.flags.includes('out') && p.vel * (+S.set.velocityDays || 30) >= 3) L.push({ sev: 'عاجل', type: 'نافد وله طلب', item: p.name, det: `يُباع ${f2(p.vel)} يومياً — خسارة يومية تقريبية ${fm(p.vel * p.price)} ر.س`, act: `اطلب ${Math.ceil(p.vel * (cov + lead))} وحدة`, who: 'مدير المشتريات', w: 3e6 + p.vel * p.price });
    else if (p.flags.includes('low')) L.push({ sev: 'مهم', type: 'نفاد وشيك', item: p.name, det: `الرصيد ${f2(p.st)} يكفي ${f2(p.cover)} يوم`, act: `اطلب ${Math.max(1, Math.ceil(p.vel * (cov + lead) - p.st))} وحدة`, who: 'مدير المشتريات', w: 2e6 + p.vel * p.price });
  }
  for (const b of D.B) if (b.q > 0 && b.dl !== null && b.dl <= 90) L.push({ sev: b.dl <= 30 ? 'عاجل' : 'مهم', type: b.dl < 0 ? 'منتهي الصلاحية' : 'قرب انتهاء', item: b.p.name, det: `${f2(b.q)} وحدة تنتهي ${b.e} (${b.dl < 0 ? 'منتهي' : 'بعد ' + b.dl + ' يوم'}) — قيمتها ${fm(b.val)} ر.س`, act: expAction(b), who: 'الصيدلي', w: (b.dl <= 30 ? 3e6 : 2e6) + b.val });
  const dead = P.filter(p => p.flags.includes('dead')).sort((a, b) => b.st * b.cost - a.st * a.cost).slice(0, 60);
  for (const p of dead) L.push({ sev: 'متابعة', type: 'راكد', item: p.name, det: `${f2(p.st)} وحدة بقيمة ${fm(p.st * p.cost)} ر.س — آخر بيع ${p.lastSale || 'لا يوجد منذ بداية النظام'}`, act: 'عرض تصفية أو هدية مع نجم أو إرجاع للمورد', who: 'مدير المبيعات', w: 1e6 + p.st * p.cost });
  for (const p of P) if (p.price > 0 && p.cost > 0 && p.price / (1 + (p.taxp || 0) / 100) < p.cost && (p.st > 0 || p.vel > 0)) L.push({ sev: 'عاجل', type: 'سعر البيع أقل من التكلفة', item: p.name, det: `السعر ${f2(p.price)} والتكلفة ${f2(p.cost)}`, act: 'راجع سعر البيع فوراً', who: 'المالك', w: 3.5e6 });
  const pi = RPT.purItems().rows.filter(r => fin(r.chg) && r.chg > .05);
  for (const r of pi) L.push({ sev: 'مهم', type: 'ارتفاع تكلفة الشراء', item: r.p.name, det: `آخر تكلفة ${f2(r.lastU)} مقابل ${f2(r.prevU)} (+${pc(r.chg)})`, act: 'راجع سعر البيع أو قارن مورداً آخر', who: 'مدير المشتريات', w: 1.5e6 + r.chg * 1000 });
  try { if (typeof wasfatyAlerts === 'function') { const wl = wasfatyAlerts(); for (const a of wl) L.push(a); } } catch (e) { /* */ }
  L.sort((a, b) => b.w - a.w);
  for (const a of L) a.key = a.type + '|' + a.item;
  S.cache.alerts = L; return L;
}

/* ================= الصفحات ================= */
const NAV = [
  ['grp', 'الإدارة'], ['overview', 'نظرة عامة'], ['alerts', 'التنبيهات'], ['tips', 'النصائح حسب الدور'],
  ['grp', 'المبيعات'], ['salesKpi', 'مؤشرات أداء المبيعات KPIs'], ['sales', 'فواتير المبيعات'], ['salesItems', 'أصناف المبيعات'], ['returns', 'مردود المبيعات'], ['wasfaty', 'وصفتي'], ['employees', 'الموظفون والأوقات'],
  ['grp', 'المشتريات'], ['purKpi', 'مؤشرات أداء المشتريات KPIs'], ['purchases', 'فواتير المشتريات'], ['purItems', 'أصناف المشتريات'], ['purReturns', 'مردود المشتريات'],
  ['grp', 'المخزون والتسعير'], ['stock', 'المخزون والدوران'], ['expiry', 'تواريخ الصلاحية'], ['pricing', 'الربحية والتكلفة'], ['market', 'مقارنة سعر السوق'], ['tax', 'الضريبة'],
  ['grp', 'التسويق'], ['offers', 'العروض والتقسيم التلقائي'],
  ['grp', 'النظام'], ['settings', 'الإعدادات'], ['license', 'الترخيص']
];
const PAGES = {};
function renderNav() {
  const al = S.D ? alertsList().filter(a => a.sev === 'عاجل').length : 0;
  $('#nav').innerHTML = NAV.map(([k, n]) => k === 'grp' ? `<div class="grp">${n}</div>` : `<a data-page="${k}" class="${S.page === k ? 'on' : ''}">${n}${k === 'alerts' && al ? `<span class="cnt">${al}</span>` : ''}</a>`).join('');
}
function go(page) { S.page = page; renderNav(); render(); }
const NODATA = ['settings', 'license'];
function render() {
  const _vw = document.getElementById('view'); const _prevScroll = _vw ? _vw.scrollTop : 0; // الحفاظ على موضع التمرير عند إعادة رسم نفس الصفحة
  if (!S.lic.active && !NODATA.includes(S.page)) S.page = 'license';
  if (NODATA.includes(S.page)) { for (const k in S.charts) S.charts[k].destroy(); S.charts = {}; S.tables = {}; $('#pageTitle').textContent = S.page === 'license' ? 'الترخيص' : 'الإعدادات'; $('#modeSeg').style.visibility = 'hidden'; $('#view').innerHTML = PAGES[S.page].html(); for (const id in S.tables) drawTable(id); return; }
  if (!S.D) { $('#view').innerHTML = '<div class="empty">لا توجد بيانات بعد — اضغط «تحديث البيانات» أو راجع الإعدادات.</div>'; return; }
  for (const k in S.charts) { S.charts[k].destroy(); } S.charts = {}; S.tables = {};
  const t = NAV.find(n => n[0] === S.page); $('#pageTitle').textContent = t ? t[1] : '';
  const salesPages = ['overview', 'salesKpi', 'sales', 'salesItems', 'returns', 'employees', 'offers'];
  $('#modeSeg').style.visibility = salesPages.includes(S.page) ? 'visible' : 'hidden';
  const p = PAGES[S.page] || PAGES.overview; $('#view').innerHTML = p.html(); p.after && p.after();
  for (const id in S.tables) drawTable(id);
  $('#view').scrollTop = (S._renderedPage === S.page) ? _prevScroll : 0; // نفس الصفحة: أبقِ المكان — صفحة جديدة: لأعلى
  S._renderedPage = S.page;
}

/* ---------- نظرة عامة ---------- */
PAGES.overview = {
  html() {
    const c = C(), D = S.D, P = Object.values(D.P);
    const len = days(S.from, S.to) + 1, pf = addD(S.from, -len), pt = addD(S.from, -1);
    const prevSales = sum(D.SH.filter(h => h.d >= pf && h.d <= pt && inMode(h.w)), h => h.tot) - sum(D.RH.filter(h => h.d >= pf && h.d <= pt && inMode(h.w)), h => h.tot);
    const stCost = sum(P, p => p.st > 0 ? p.st * p.cost : 0), stRetail = sum(P, p => p.st > 0 ? p.st * p.price : 0);
    const dead = sum(P.filter(p => p.flags.includes('dead')), p => p.st * p.cost), exp90 = sum(D.B.filter(b => b.q > 0 && b.dl !== null && b.dl <= 90), b => b.val);
    const wz = D.SH.filter(h => h.w && inP(h.d)), wzCost = sum(wz, h => h.cost);
    const taxNet = (sum(D.SH.filter(h => inP(h.d)), h => h.tax) - sum(D.RH.filter(h => inP(h.d)), h => h.tax)) - (c.purTax - c.pretTax);
    const outN = P.filter(p => p.flags.includes('out')).length, lowN = P.filter(p => p.flags.includes('low')).length;
    const mT = +S.set.monthlyTarget || 0;
    return `<div class="kpis">
     ${kpi('صافي المبيعات', fm(c.netSales) + ' ر.س', 'hl', chg(c.netSales, prevSales))}
     ${kpi('مجمل الربح', fm(c.profit) + ' ر.س', '', 'هامش ' + pc(c.margin))}
     ${kpi('عدد الفواتير', fm(c.n), '', 'متوسط الفاتورة ' + f2(c.basket) + ' ر.س')}
     ${kpi('المرتجعات', fm(c.ret) + ' ر.س', c.ret > c.sales * .03 ? 'warn' : '', c.rn + ' مرتجع — ' + pc(c.sales ? c.ret / c.sales : NaN))}
     ${kpi('المشتريات', fm(c.pur) + ' ر.س', '', c.pn + ' فاتورة — خصم ' + pc(c.purGross ? c.purDis / c.purGross : NaN))}
     ${kpi('صافي الضريبة المستحقة', fm(taxNet) + ' ر.س', '', 'المبيعات − المشتريات')}
     ${kpi('وصفتي (تسجيل فقط)', fm(wz.length) + ' وصفة', '', 'تكلفة المصروف ' + fm(wzCost) + ' ر.س')}
     ${kpi('المخزون بالتكلفة', fm(stCost) + ' ر.س', '', 'بسعر البيع ' + fm(stRetail))}
     ${kpi('مخزون راكد', fm(dead) + ' ر.س', dead > stCost * .2 ? 'warn' : '', pc(stCost ? dead / stCost : NaN) + ' من المخزون')}
     ${kpi('ينتهي خلال 90 يوم', fm(exp90) + ' ر.س', exp90 > 0 ? 'bad' : '', 'بالتكلفة')}
     ${kpi('أصناف نافدة', fm(outN), outN ? 'bad' : '', lowN + ' قريب من النفاد')}
     ${mT ? kpi('الهدف الشهري', pc(c.netSales / mT), '', fm(mT) + ' ر.س') : ''}
    </div>
    <div class="grid g2">${card('المبيعات والربح يومياً — ' + MODE_N[S.mode], cv('chDaily', 'tall'))}${card('المبيعات حسب القسم', cv('chGroups', 'tall'))}</div>
    <div class="grid g2">${card('الحقيقية مقابل وصفتي (يومياً)', cv('chRW'))}${card('أعلى 12 صنف مبيعاً', cv('chTop'))}</div>
    <div class="grid g2">${card('خريطة الزحام: الأيام × الساعات (قيمة المبيعات)', heatmap())}${card('أهم التنبيهات', alertsMini(8), `<button class="sm" data-page="alerts">الكل</button>`)}</div>
    ${card('أهم النصائح الآن', `<ul class="tips">${tipsAll().owner.slice(0, 6).map(t => `<li>${t}</li>`).join('')}</ul>`, `<button class="sm" data-page="tips">كل النصائح</button>`)}`;
  },
  after() {
    const d = RPT.salesDaily().rows;
    chart('chDaily', 'bar', { labels: d.map(r => r.d.slice(5)), datasets: [{ type: 'bar', label: 'صافي المبيعات', data: d.map(r => r.net), backgroundColor: SKY, borderRadius: 4 }, { type: 'line', label: 'مجمل الربح', data: d.map(r => r.pr), borderColor: GOLD, backgroundColor: GOLD, tension: .3, pointRadius: 2 }] });
    const g = RPT.groups().rows; chart('chGroups', 'doughnut', { labels: g.map(r => r.g), datasets: [{ data: g.map(r => Math.max(0, r.s)), backgroundColor: COLORS }] }, { cutout: '58%', plugins: { legend: { position: 'right' } } });
    const days_ = {}; for (const h of S.D.SH) if (inP(h.d)) { const o = days_[h.d] || (days_[h.d] = [0, 0]); o[h.w ? 1 : 0] += h.tot; } const L = Object.keys(days_).sort();
    chart('chRW', 'bar', { labels: L.map(x => x.slice(5)), datasets: [{ label: 'حقيقية', data: L.map(k => days_[k][0]), backgroundColor: NAVY, borderRadius: 3 }, { label: 'وصفتي', data: L.map(k => days_[k][1]), backgroundColor: '#b9a6e8', borderRadius: 3 }] }, { scales: { x: { stacked: true }, y: { stacked: true } } });
    const t = C().items.slice(0, 12); chart('chTop', 'bar', { labels: t.map(o => short(o.p.name, 28)), datasets: [{ label: 'صافي المبيعات', data: t.map(o => o.netS), backgroundColor: NAVY, borderRadius: 4 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } });
  }
};
function heatmap() {
  const m = {}; let mx = 0; for (const h of C().sh) { if (h.h < 0) continue; const k = pd(h.d).getDay() + '_' + h.h; m[k] = (m[k] || 0) + h.tot; mx = Math.max(mx, m[k]); }
  const hrs = []; for (let i = 8; i <= 23; i++) hrs.push(i); hrs.push(0, 1);
  const order = [6, 0, 1, 2, 3, 4, 5];
  let h = `<div class="heat" style="grid-template-columns:64px repeat(${hrs.length},1fr)"><div></div>${hrs.map(x => `<div class="mut">${x}</div>`).join('')}`;
  for (const d of order) { h += `<div style="text-align:start;font-weight:700">${WD[d]}</div>`; for (const x of hrs) { const v = m[d + '_' + x] || 0, a = mx ? v / mx : 0; h += `<div title="${WD[d]} ${x}:00 — ${fm(v)} ر.س" style="background:rgba(46,182,232,${(.07 + a * .93).toFixed(2)});color:${a > .55 ? '#fff' : '#13203d'}">${v ? fm(v / 1000, 1) : ''}</div>`; } }
  return h + '</div><p class="mut small">القيم بالآلاف (ر.س). استخدمها لتوزيع الموظفين وتوقيت حالات السناب والعروض.</p>';
}
function alertsMini(n) { const L = alertsList().slice(0, n); return `<div class="alerts">${L.map(a => `<div class="al" data-al="${esc(a.key)}" style="cursor:pointer" title="اضغط لإرسال التنبيه للمسؤول عبر واتساب"><span class="dot" style="background:${a.sev === 'عاجل' ? 'var(--bad)' : a.sev === 'مهم' ? 'var(--warn)' : 'var(--sky)'}"></span><div><b>${esc(a.type)}:</b> ${esc(a.item)}<div class="mut small">${esc(a.det)} — ${esc(a.act)}</div></div></div>`).join('') || '<div class="empty">لا توجد تنبيهات</div>'}</div>`; }

/* ---------- المبيعات ---------- */
PAGES.sales = {
  html() { const c = C(); return `<div class="kpis">${kpi('إجمالي المبيعات', fm(c.sales, 2), 'hl')}${kpi('الضريبة', fm(c.tax, 2))}${kpi('المبيعات قبل الضريبة', fm(c.salesEx, 2))}${kpi('التكلفة', fm(c.cost, 2))}${kpi('مجمل الربح', fm(c.salesEx - c.cost, 2), '', 'قبل المرتجعات')}${kpi('عدد الفواتير', fm(c.n))}${kpi('متوسط الفاتورة', f2(c.basket))}${kpi('أصناف لكل فاتورة', f2(c.n ? sum(c.sh, h => h.lines.length) / c.n : NaN))}${kpi('الخصومات', fm(c.dis, 2))}</div>
   <div class="grid g2">${card('المبيعات اليومية', cv('chSD'))}${card('حسب أيام الأسبوع', cv('chWD'))}</div>
   ${card('المبيعات اليومية — جدول', table('tDaily', RPT.salesDaily()))}${card('فواتير المبيعات — إجماليات كل فاتورة', table('tInv', RPT.salesInv()))}`; },
  after() { const d = RPT.salesDaily().rows; chart('chSD', 'line', { labels: d.map(r => r.d.slice(5)), datasets: [{ label: 'المبيعات', data: d.map(r => r.s), borderColor: NAVY, backgroundColor: 'rgba(26,45,90,.08)', fill: true, tension: .3 }, { label: 'الفواتير', data: d.map(r => r.n), borderColor: GOLD, yAxisID: 'y1', tension: .3 }] }, { scales: { y1: { position: 'left', grid: { display: false }, beginAtZero: true } } });
    const w = Array(7).fill(0), wn = Array(7).fill(0), seen = Array.from({ length: 7 }, () => new Set()); for (const h of C().sh) { const k = pd(h.d).getDay(); w[k] += h.tot; wn[k]++; seen[k].add(h.d); } const o = [6, 0, 1, 2, 3, 4, 5];
    chart('chWD', 'bar', { labels: o.map(i => WD[i]), datasets: [{ label: 'متوسط مبيعات اليوم', data: o.map(i => seen[i].size ? w[i] / seen[i].size : 0), backgroundColor: o.map(i => i === 4 || i === 5 ? GOLD : SKY), borderRadius: 5 }] }, { plugins: { legend: { display: false } } }); }
};
PAGES.salesItems = {
  html() { const c = C(), A = c.items.filter(o => o.abc === 'A').length; return `<div class="kpis">${kpi('أصناف مباعة', fm(c.items.length), 'hl')}${kpi('أصناف الفئة A', fm(A), '', 'تصنع 80% من المبيعات')}${kpi('صافي المبيعات', fm(sum(c.items, o => o.netS)))}${kpi('التكلفة', fm(sum(c.items, o => o.c - o.rc)))}${kpi('الربح', fm(sum(c.items, o => o.profit)))}${kpi('الهامش', pc(c.margin))}</div>
   <div class="grid g2">${card('أعلى 20 صنف ربحاً', cv('chTP', 'tall'))}${card('تجميعات الأقسام: المبيعات والربح', cv('chGP', 'tall'))}</div>
   ${card('تجميعات المبيعات حسب القسم', table('tGrp', RPT.groups()))}${card('أصناف المبيعات — الكمية والتكلفة والربح والهامش', table('tItems', RPT.salesItems()))}`; },
  after() { const t = [...C().items].sort((a, b) => b.profit - a.profit).slice(0, 20); chart('chTP', 'bar', { labels: t.map(o => short(o.p.name, 26)), datasets: [{ label: 'الربح', data: t.map(o => o.profit), backgroundColor: '#12805a', borderRadius: 4 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } });
    const g = RPT.groups().rows; chart('chGP', 'bar', { labels: g.map(r => r.g), datasets: [{ label: 'صافي المبيعات', data: g.map(r => r.s), backgroundColor: NAVY, borderRadius: 4 }, { label: 'الربح', data: g.map(r => r.pr), backgroundColor: GOLD, borderRadius: 4 }] }); }
};
PAGES.returns = {
  html() { const c = C(); return `<div class="kpis">${kpi('قيمة المرتجعات', fm(c.ret, 2), 'hl')}${kpi('عدد المرتجعات', fm(c.rn))}${kpi('نسبة المرتجع من المبيعات', pc(c.sales ? c.ret / c.sales : NaN), c.ret > c.sales * .03 ? 'warn' : '')}${kpi('ضريبة المرتجعات', fm(c.retTax, 2))}${kpi('تكلفة المرتجعات', fm(c.retCost, 2))}</div>
   ${card('فواتير مردود المبيعات — إجماليات', table('tRet', RPT.retInv()))}${card('أصناف مردود المبيعات', table('tRetI', RPT.retItems()))}`; }
};
PAGES.wasfaty = {
  html() { const W = S.D.SH.filter(h => h.w && inP(h.d)), R = S.D.RH.filter(h => h.w && inP(h.d)); const real = S.D.SH.filter(h => !h.w && inP(h.d)); return `<div class="note" style="margin:0 0 14px">مبيعات وصفتي تُسجَّل في البرنامج لضبط المخزون ومعرفة التكلفة فقط — لذلك هي مفصولة هنا ولا تدخل في «المبيعات الحقيقية».</div>
   <div class="kpis">${kpi('عدد الوصفات', fm(W.length), 'hl')}${kpi('الأصناف المصروفة', fm(sum(W, h => sum(h.lines, l => l.q))))}${kpi('تكلفة المصروف', fm(sum(W, h => h.cost), 2) + ' ر.س')}${kpi('القيمة المسجلة', fm(sum(W, h => h.tot), 2))}${kpi('مرتجعات وصفتي', fm(sum(R, h => h.tot), 2))}${kpi('نسبة الوصفات من كل الفواتير', pc(W.length / ((W.length + real.length) || 1)))}${kpi('متوسط تكلفة الوصفة', f2(W.length ? sum(W, h => h.cost) / W.length : NaN))}</div>
   ${card('وصفتي يومياً — عدد الوصفات وتكلفتها', cv('chW'))}${card('أصناف وصفتي المصروفة', table('tW', RPT.wasfaty()))}`; },
  after() { const m = {}; for (const h of S.D.SH) if (h.w && inP(h.d)) { const o = m[h.d] || (m[h.d] = [0, 0]); o[0]++; o[1] += h.cost; } const L = Object.keys(m).sort(); chart('chW', 'bar', { labels: L.map(x => x.slice(5)), datasets: [{ label: 'تكلفة المصروف', data: L.map(k => m[k][1]), backgroundColor: '#b9a6e8', borderRadius: 4 }, { type: 'line', label: 'عدد الوصفات', data: L.map(k => m[k][0]), borderColor: '#6b46c1', yAxisID: 'y1', tension: .3 }] }, { scales: { y1: { position: 'left', grid: { display: false }, beginAtZero: true } } }); }
};
/* ---------- الموظفون والأوقات ---------- */
const hm = m => m >= 0 ? `${pad(Math.floor(m / 60) % 24)}:${pad(Math.round(m % 60))}` : '—';
function empStats() {
  if (S.cache.emp) return S.cache.emp;
  const c = C(), TM = (+S.set.targetMargin || 25) / 100, E = {};
  const g = u => E[u] || (E[u] = { u, n: 0, s: 0, sx: 0, cost: 0, tax: 0, dis: 0, units: 0, lines: 0, multi: 0, big: 0, small: 0, days: new Set(), slots: new Set(), hours: Array(24).fill(0), hn: Array(24).fill(0), wd: Array(7).fill(0), heat: {}, daily: {}, dm: {}, cats: {}, items: {}, hiS: 0, taxS: 0, ret: 0, retEx: 0, retCost: 0, rn: 0, inv: [] });
  for (const h of c.sh) {
    if (h.tot <= 0) continue; const o = g(h.u);
    o.n++; o.s += h.tot; o.sx += h.tot - h.tax; o.cost += h.cost; o.tax += h.tax; o.dis += h.dis; o.lines += h.lines.length;
    if (h.lines.length > 1) o.multi++; if (h.tot >= 100) o.big++; if (h.tot < 20) o.small++;
    o.days.add(h.d); o.wd[dayKey(h.d)] += h.tot; o.daily[h.d] = (o.daily[h.d] || 0) + h.tot;
    if (h.h >= 0) { o.slots.add(h.d + '_' + h.h); o.hours[h.h] += h.tot; o.hn[h.h]++; const k = dayKey(h.d) + '_' + h.h; o.heat[k] = (o.heat[k] || 0) + h.tot; }
    if (h.m >= 0) { const mm = h.m < 300 ? h.m + 1440 : h.m; (o.dm[h.d] ||= []).push(mm); o.inv.push([mm, h.tot]); }
    for (const l of h.lines) { o.units += l.q; const p = S.D.P[l.p]; if (!p) continue; const ex = l.tot - l.tax, lm = ex ? (ex - l.cost) / ex : 0; if (lm >= TM) o.hiS += l.tot; if (l.tax > 0) o.taxS += l.tot; o.cats[p.gname] = (o.cats[p.gname] || 0) + l.tot; const it = o.items[l.p] || (o.items[l.p] = { p, q: 0, s: 0, pr: 0, n: 0 }); it.q += l.q; it.s += l.tot; it.pr += ex - l.cost; it.n++; }
  }
  for (const h of c.rh) { const o = g(h.u); o.ret += h.tot; o.retEx += h.tot - h.tax; o.retCost += h.cost; o.rn++; }
  const L = Object.values(E).filter(o => o.n > 0), totNet = sum(L, o => o.s - o.ret) || 1;
  for (const o of L) {
    const ad = o.days.size || 1, hrs = o.slots.size || 1;
    o.net = o.s - o.ret; o.gp = (o.sx - o.cost) - (o.retEx - o.retCost); o.gpm = (o.sx - o.retEx) ? o.gp / (o.sx - o.retEx) : NaN; o.share = o.net / totNet;
    o.atv = o.s / o.n; o.upt = o.units / o.n; o.ipt = o.lines / o.n; o.asp = o.units ? o.s / o.units : NaN; o.ppi = o.gp / o.n;
    o.cross = o.multi / o.n; o.single = 1 - o.cross; o.retRate = o.s ? o.ret / o.s : 0; o.disRate = (o.s + o.dis) ? o.dis / (o.s + o.dis) : 0;
    o.ad = o.days.size; o.hrs = o.slots.size; o.perDay = o.net / ad; o.invDay = o.n / ad; o.perHour = o.s / hrs; o.invHour = o.n / hrs; o.hoursDay = hrs / ad;
    o.hiShare = o.s ? o.hiS / o.s : NaN; o.taxShare = o.s ? o.taxS / o.s : NaN; o.bigShare = o.big / o.n; o.smallShare = o.small / o.n;
    o.weekend = o.s ? (o.wd[4] + o.wd[5]) / o.s : NaN; o.peakH = o.hours.indexOf(Math.max(...o.hours));
    const st = [], en = [], gaps = []; for (const d in o.dm) { const a = o.dm[d].sort((x, y) => x - y); st.push(a[0]); en.push(a[a.length - 1]); for (let i = 1; i < a.length; i++) { const gp = a[i] - a[i - 1]; if (gp >= 0 && gp < 120) gaps.push(gp); } }
    o.start = st.length ? sum(st) / st.length : -1; o.end = en.length ? sum(en) / en.length : -1; o.gap = gaps.length ? sum(gaps) / gaps.length : NaN;
    const tg = +S.set.empDailyTarget || 0; o.tgAch = tg ? o.perDay / tg : NaN;
    o.daysHit = tg ? Object.values(o.daily).filter(v => v >= tg).length : NaN;
  }
  // درجة الأداء المركّبة
  const W = [['net', .25], ['gpm', .15], ['atv', .15], ['upt', .1], ['cross', .1], ['perHour', .1], ['hiShare', .1]], mx = {};
  for (const [k] of W) mx[k] = Math.max(...L.map(o => fin(o[k]) ? o[k] : 0), 1e-9);
  const maxRet = Math.max(...L.map(o => o.retRate), 1e-9);
  for (const o of L) { o.score = Math.round(100 * (sum(W, ([k, w]) => w * Math.max(0, (fin(o[k]) ? o[k] : 0) / mx[k])) + .05 * (1 - o.retRate / maxRet))); }
  L.sort((a, b) => b.score - a.score); L.forEach((o, i) => o.rank = i + 1);
  const team = {}; for (const k of ['net', 'gp', 'gpm', 'atv', 'upt', 'ipt', 'asp', 'ppi', 'cross', 'retRate', 'disRate', 'perDay', 'invDay', 'perHour', 'invHour', 'hoursDay', 'hiShare', 'taxShare', 'bigShare', 'smallShare', 'weekend', 'gap', 'n', 'share', 'score']) { const v = L.map(o => o[k]).filter(fin); team[k] = v.length ? sum(v) / v.length : NaN; }
  return (S.cache.emp = { L, team });
}
const EK = [
  { k: 'score', l: 'درجة الأداء المركّبة', t: 'int', d: 1, f: 'المبيعات 25% + الهامش 15% + متوسط الفاتورة 15% + UPT 10% + البيع المكمّل 10% + إنتاجية الساعة 10% + بيع أصناف عالية الهامش 10% + قلة المرتجعات 5% (نسبة إلى أفضل موظف)' },
  { k: 'net', l: 'صافي المبيعات', t: 'money', d: 1, f: 'مبيعات الموظف − المرتجعات التي سجّلها' },
  { k: 'share', l: 'الحصة من مبيعات الفريق', t: 'pct', d: 1, f: 'صافي مبيعات الموظف ÷ صافي مبيعات الفريق' },
  { k: 'gp', l: 'مجمل الربح', t: 'money', d: 1, f: 'المبيعات قبل الضريبة − التكلفة − ربح المرتجعات' },
  { k: 'gpm', l: 'هامش الربح', t: 'pct', d: 1, f: 'مجمل الربح ÷ صافي المبيعات قبل الضريبة' },
  { k: 'n', l: 'عدد الفواتير', t: 'int', d: 1, f: 'فواتير البيع' },
  { k: 'atv', l: 'متوسط الفاتورة ATV', t: 'money2', d: 1, f: 'المبيعات ÷ الفواتير' },
  { k: 'upt', l: 'وحدات/فاتورة UPT', t: 'num', d: 1, f: 'الوحدات ÷ الفواتير' },
  { k: 'ipt', l: 'أصناف/فاتورة', t: 'num', d: 1, f: 'سطور الأصناف ÷ الفواتير' },
  { k: 'asp', l: 'متوسط سعر الوحدة', t: 'money2', d: 1, f: 'المبيعات ÷ الوحدات' },
  { k: 'ppi', l: 'ربح الفاتورة', t: 'money2', d: 1, f: 'مجمل الربح ÷ الفواتير' },
  { k: 'cross', l: 'البيع المكمّل', t: 'pct', d: 1, f: 'فواتير بصنفين فأكثر ÷ كل الفواتير' },
  { k: 'hiShare', l: 'بيع الأصناف عالية الهامش', t: 'pct', d: 1, f: 'مبيعات أصناف هامشها ≥ المستهدف ÷ مبيعات الموظف' },
  { k: 'taxShare', l: 'حصة العناية والتجميل (خاضعة للضريبة)', t: 'pct', d: 1, f: 'مبيعات أصناف عليها ضريبة ÷ مبيعات الموظف' },
  { k: 'bigShare', l: 'فواتير كبيرة (100 ر.س فأكثر)', t: 'pct', d: 1, f: 'عدد الفواتير ≥ 100 ر.س ÷ الفواتير' },
  { k: 'smallShare', l: 'فواتير صغيرة (أقل من 20 ر.س)', t: 'pct', d: -1, f: 'عدد الفواتير < 20 ر.س ÷ الفواتير' },
  { k: 'retRate', l: 'نسبة المرتجعات', t: 'pct', d: -1, f: 'المرتجعات التي سجّلها ÷ مبيعاته' },
  { k: 'disRate', l: 'نسبة الخصومات', t: 'pct', d: -1, f: 'الخصومات ÷ (المبيعات + الخصومات)' },
  { k: 'perDay', l: 'المبيعات لكل يوم عمل', t: 'money', d: 1, f: 'صافي المبيعات ÷ أيام العمل الفعلية' },
  { k: 'tgAch', l: 'تحقيق الهدف اليومي', t: 'pct', d: 1, f: 'متوسط مبيعات اليوم ÷ الهدف اليومي (من الإعدادات)' },
  { k: 'invDay', l: 'فواتير لكل يوم', t: 'num', d: 1, f: 'الفواتير ÷ أيام العمل' },
  { k: 'perHour', l: 'المبيعات لكل ساعة نشطة', t: 'money', d: 1, f: 'المبيعات ÷ عدد الساعات التي سجّل فيها فواتير' },
  { k: 'invHour', l: 'فواتير لكل ساعة نشطة', t: 'num', d: 1, f: 'الفواتير ÷ الساعات النشطة' },
  { k: 'hoursDay', l: 'ساعات نشطة يومياً', t: 'num', d: 0, f: 'متوسط عدد الساعات التي فيها فواتير في اليوم' },
  { k: 'gap', l: 'متوسط الدقائق بين الفواتير', t: 'num', d: 0, f: 'متوسط الفاصل بين فاتورتين متتاليتين في نفس اليوم (أقل من ساعتين)' },
  { k: 'weekend', l: 'حصة الخميس والجمعة', t: 'pct', d: 0, f: 'مبيعات الخميس والجمعة ÷ مبيعاته' }
];
function empTips(o, T) {
  const t = [], lt = (k, r = .9) => fin(o[k]) && fin(T[k]) && o[k] < T[k] * r, gt = (k, r = 1.2) => fin(o[k]) && fin(T[k]) && o[k] > T[k] * r;
  if (lt('upt')) t.push(`الوحدات لكل فاتورة (${f2(o.upt)}) أقل من متوسط الفريق (${f2(T.upt)}) — درّبه على اقتراح صنف مكمّل واحد مع كل طلب.`);
  if (lt('cross')) t.push(`نسبة البيع المكمّل ${pc(o.cross)} مقابل ${pc(T.cross)} للفريق — استخدم قائمة «إذا اشترى… اقترح…» عند الكاشير.`);
  if (lt('atv')) t.push(`متوسط فاتورته ${f2(o.atv)} ر.س أقل من الفريق — ركّز معه على عرض البدائل الأعلى قيمة والأحجام الكبيرة.`);
  if (lt('gpm', .95)) t.push(`هامشه ${pc(o.gpm)} أقل من الفريق — يبيع أصنافاً منخفضة الهامش أو يعطي خصومات؛ شجّعه على توصية الأصناف عالية الهامش.`);
  if (lt('hiShare')) t.push(`حصة الأصناف عالية الهامش من مبيعاته ${pc(o.hiShare)} فقط — أعطه قائمة أسبوعية بـ 10 أصناف يوصي بها.`);
  if (gt('retRate', 1.5) && o.retRate > .01) t.push(`نسبة المرتجعات ${pc(o.retRate)} أعلى من الفريق — راجع أسباب المرتجعات معه.`);
  if (gt('disRate', 1.5) && o.disRate > .005) t.push(`يعطي خصومات أكثر من زملائه (${pc(o.disRate)}) — حدّد صلاحيات الخصم.`);
  if (gt('smallShare', 1.2)) t.push(`نسبة فواتيره الصغيرة مرتفعة — فرصة لرفع الفاتورة بعروض «الحبة الثانية» عند الكاشير.`);
  if (fin(o.tgAch) && o.tgAch < 1) t.push(`يحقق ${pc(o.tgAch)} من الهدف اليومي — اربط حافزاً بأيام تحقيق الهدف.`);
  if (gt('perHour', 1.15)) t.push(`إنتاجيته في الساعة أعلى من الفريق — ضعه في ساعات الذروة.`);
  if (!t.length) t.push('أداؤه متوازن مقارنة بالفريق — حافظ عليه بحافز شهري على الهامش والبيع المكمّل.');
  return t;
}
PAGES.employees = {
  html() {
    const { L, team } = empStats();
    if (!L.length) return '<div class="empty">لا توجد فواتير لموظفين في هذه الفترة.</div>';
    const sel = L.find(o => o.u === S.sub.emp) || L[0]; S._emp = sel;
    const top = L[0];
    const vsT = (k, t, d) => { const v = sel[k], tv = team[k]; if (!fin(v) || !fin(tv) || !tv) return '<span class="mut">—</span>'; const ch = (v - tv) / Math.abs(tv), good = d === 0 ? null : (ch >= 0) === (d > 0); return `<span class="${good === null ? 'mut' : good ? 'up' : 'down'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch * 100).toFixed(1)}%</span> <span class="mut">عن متوسط الفريق (${fmtK(t, tv)})</span>`; };
    const cards = EK.map(d => `<div class="kpi" title="${esc(d.f)}"><span>${d.l}</span><b>${fmtK(d.t, sel[d.k])}</b><i>${L.length > 1 ? vsT(d.k, d.t, d.d) : ''}</i></div>`).join('');
    const its = Object.values(sel.items).sort((a, b) => b.s - a.s);
    const lb = { title: 'لوحة ترتيب الموظفين', sheet: 'مؤشرات الموظفين', rows: L, sort: { k: 'الترتيب', dir: 1 }, cols: [{ h: 'الترتيب', k: 'rank', t: 'int' }, { h: 'الموظف', k: 'u', html: o => `<button class="link" data-sub="emp" data-v="${esc(o.u)}"><b>${esc(o.u)}</b></button>` }, { h: 'الدرجة', k: 'score', t: 'int', html: o => `<b style="color:${o.score >= 75 ? 'var(--ok)' : o.score >= 55 ? 'var(--warn)' : 'var(--bad)'}">${o.score}</b>` }, { h: 'صافي المبيعات', k: 'net', t: 'money', sum: 1 }, { h: 'الحصة', k: 'share', t: 'pct' }, { h: 'مجمل الربح', k: 'gp', t: 'money', sum: 1 }, { h: 'الهامش', k: 'gpm', t: 'pct' }, { h: 'الفواتير', k: 'n', t: 'int', sum: 1 }, { h: 'ATV', k: 'atv', t: 'money' }, { h: 'UPT', k: 'upt', t: 'num' }, { h: 'البيع المكمّل', k: 'cross', t: 'pct' }, { h: 'عالية الهامش', k: 'hiShare', t: 'pct' }, { h: 'المرتجعات', k: 'retRate', t: 'pct' }, { h: 'الخصومات', k: 'disRate', t: 'pct' }, { h: 'أيام العمل', k: 'ad', t: 'int' }, { h: 'مبيعات/يوم', k: 'perDay', t: 'money' }, { h: 'مبيعات/ساعة', k: 'perHour', t: 'money' }, { h: 'فواتير/ساعة', k: 'invHour', t: 'num' }, { h: 'بداية الوردية', k: o => hm(o.start) }, { h: 'نهاية الوردية', k: o => hm(o.end) }, { h: 'ساعة الذروة', k: o => o.peakH >= 0 ? o.peakH + ':00' : '—' }, { h: 'دقائق بين الفواتير', k: 'gap', t: 'num' }] };
    return `<div class="note" style="margin:0 0 12px">${MODE_N[S.mode]} — مستخدم «وصفتي» حساب نظام وليس موظفاً، لذلك يظهر فقط في وضع «وصفتي» أو «الكل». الورديات تُستنتج من أوقات أول وآخر فاتورة في كل يوم.</div>
    <div class="kpis">${kpi('عدد الموظفين النشطين', fm(L.length), 'hl')}${kpi('الأفضل أداءً', esc(top.u), '', 'درجة ' + top.score)}${kpi('متوسط مبيعات الموظف يومياً', fmtK('money', team.perDay))}${kpi('متوسط الفاتورة للفريق', fmtK('money2', team.atv))}${kpi('UPT الفريق', fmtK('num', team.upt))}${kpi('البيع المكمّل للفريق', pc(team.cross))}${kpi('إنتاجية الساعة', fmtK('money', team.perHour))}${kpi('هامش الفريق', pc(team.gpm))}</div>
    ${card('لوحة ترتيب الموظفين — اضغط الاسم لعرض تفاصيله', table('tLb', lb))}
    <div class="grid g2">${card('المبيعات ومجمل الربح لكل موظف', cv('eSales', 'tall'))}${card('مقارنة شاملة (رادار) — نسبة من أفضل موظف', cv('eRadar', 'tall'))}</div>
    <div class="grid g2">${card('الإنتاجية: المبيعات والفواتير لكل ساعة نشطة', cv('eProd'))}${card('المبيعات اليومية لكل موظف', cv('eTrend'))}</div>
    <div class="grid g2">${card('مزيج الأقسام لكل موظف (%)', cv('eMix'))}${card('عدد الفواتير حسب الساعة لكل موظف', cv('eHours'))}</div>
    <div class="grid g2">${card('ضغط العمل: متوسط الفواتير لكل موظف حسب الساعة', cv('eLoad'))}${card('كل الفواتير: القيمة × وقت اليوم', cv('eScat'))}</div>
    <div class="card"><h3>تفاصيل الموظف: <select id="empSel" style="font-weight:700">${L.map(o => `<option ${o === sel ? 'selected' : ''}>${esc(o.u)}</option>`).join('')}</select><span class="tag t-gold">الترتيب ${sel.rank} من ${L.length}</span><span class="tag t-info">الدرجة ${sel.score}</span><span class="mut small">الوردية التقريبية ${hm(sel.start)} – ${hm(sel.end)} · ${sel.ad} يوم عمل</span></h3>
      <div class="kpis">${cards}</div>
      <div class="grid g3">${card('تحقيق الهدف اليومي', cv('eGauge', 'short'))}${card('مبيعاته اليومية مقابل متوسط الفريق', cv('eDay', 'short'))}${card('أيام الأسبوع', cv('eWd', 'short'))}</div>
      <div class="grid g2">${card('خريطة أوقات بيعه (الأيام × الساعات)', empHeat(sel))}${card('توصيات تدريب وتطوير', `<ul class="tips">${empTips(sel, team).map(x => `<li>${x}</li>`).join('')}</ul>`)}</div>
      ${card('أكثر الأصناف التي باعها', table('tEi', { title: 'أصناف الموظف ' + sel.u, sheet: 'أصناف ' + sel.u, rows: its, sort: { k: 'المبيعات', dir: -1 }, cols: [...colItem, { h: 'عدد الفواتير', k: 'n', t: 'int', sum: 1 }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'المبيعات', k: 's', t: 'money', sum: 1 }, { h: 'الربح', k: 'pr', t: 'money', sum: 1 }, { h: 'الهامش', k: r => r.s ? r.pr / r.s : NaN, t: 'pct' }] }))}
    </div>
    ${card('خريطة الزحام للصيدلية', heatmap())}`;
  },
  after() {
    const { L, team } = empStats(), sel = S._emp; if (!sel) return;
    const lab = L.map(o => o.u), col = (i, a = 'ff') => COLORS[i % COLORS.length] + a;
    chart('eSales', 'bar', { labels: lab, datasets: [{ label: 'صافي المبيعات', data: L.map(o => o.net), backgroundColor: NAVY, borderRadius: 5 }, { label: 'مجمل الربح', data: L.map(o => o.gp), backgroundColor: GOLD, borderRadius: 5 }, { type: 'line', label: 'الهامش %', data: L.map(o => +(o.gpm * 100).toFixed(1)), borderColor: '#12805a', yAxisID: 'y1', pointRadius: 5 }] }, { scales: { y1: { position: 'left', grid: { display: false }, ticks: { callback: v => v + '%' } } } });
    const RK = [['net', 'المبيعات'], ['gpm', 'الهامش'], ['atv', 'متوسط الفاتورة'], ['upt', 'UPT'], ['cross', 'البيع المكمّل'], ['perHour', 'إنتاجية الساعة'], ['hiShare', 'عالية الهامش'], ['invDay', 'فواتير/يوم']], mx = Object.fromEntries(RK.map(([k]) => [k, Math.max(...L.map(o => fin(o[k]) ? o[k] : 0), 1e-9)]));
    chart('eRadar', 'radar', { labels: RK.map(x => x[1]), datasets: L.map((o, i) => ({ label: o.u, data: RK.map(([k]) => +((fin(o[k]) ? o[k] : 0) / mx[k] * 100).toFixed(0)), borderColor: col(i), backgroundColor: col(i, '22'), pointRadius: 3 })) }, { scales: { r: { beginAtZero: true, max: 100, ticks: { display: false } } } });
    chart('eProd', 'bar', { labels: lab, datasets: [{ label: 'مبيعات/ساعة', data: L.map(o => o.perHour), backgroundColor: SKY, borderRadius: 5 }, { label: 'فواتير/ساعة', data: L.map(o => o.invHour), backgroundColor: NAVY, borderRadius: 5, yAxisID: 'y1' }] }, { scales: { y1: { position: 'left', grid: { display: false }, beginAtZero: true } } });
    const D = dayList();
    chart('eTrend', 'line', { labels: D.map(d => d.slice(5)), datasets: L.map((o, i) => ({ label: o.u, data: D.map(d => o.daily[d] || 0), borderColor: col(i), backgroundColor: col(i, '18'), tension: .3, pointRadius: 2, fill: false })) });
    const cats = [...new Set(L.flatMap(o => Object.keys(o.cats)))];
    chart('eMix', 'bar', { labels: lab, datasets: cats.map((g, i) => ({ label: g, data: L.map(o => { const t = sum(Object.values(o.cats)) || 1; return +((o.cats[g] || 0) / t * 100).toFixed(1); }), backgroundColor: col(i) })) }, { indexAxis: 'y', scales: { x: { stacked: true, max: 100, ticks: { callback: v => v + '%' } }, y: { stacked: true } } });
    const HR = [...Array(24).keys()].filter(h => L.some(o => o.hn[h] > 0));
    chart('eHours', 'line', { labels: HR.map(h => h + ':00'), datasets: L.map((o, i) => ({ label: o.u, data: HR.map(h => o.hn[h]), borderColor: col(i), backgroundColor: col(i, '30'), fill: true, tension: .35, pointRadius: 2 })) });
    // ضغط العمل: فواتير لكل موظف نشط في الساعة
    const inv = Array(24).fill(0), emp = Array(24).fill(0), dset = Array.from({ length: 24 }, () => new Set()); const slotEmp = {};
    for (const h of C().sh) if (h.h >= 0 && h.tot > 0) { inv[h.h]++; dset[h.h].add(h.d); (slotEmp[h.d + '_' + h.h] ||= new Set()).add(h.u); }
    for (const k in slotEmp) emp[+k.split('_')[1]] += slotEmp[k].size;
    chart('eLoad', 'bar', { labels: HR.map(h => h + ':00'), datasets: [{ label: 'فواتير/ساعة لكل موظف', data: HR.map(h => emp[h] ? +(inv[h] / emp[h]).toFixed(2) : 0), backgroundColor: HR.map(h => emp[h] && inv[h] / emp[h] > 12 ? '#c0392b' : emp[h] && inv[h] / emp[h] > 7 ? '#e67e22' : '#12805a'), borderRadius: 4 }, { type: 'line', label: 'متوسط عدد الموظفين النشطين', data: HR.map(h => dset[h].size ? +(emp[h] / dset[h].size).toFixed(2) : 0), borderColor: NAVY, yAxisID: 'y1', tension: .3 }] }, { scales: { y1: { position: 'left', grid: { display: false }, beginAtZero: true } } });
    chart('eScat', 'scatter', { datasets: L.map((o, i) => ({ label: o.u, data: o.inv.slice(0, 1500).map(([m, v]) => ({ x: +(m / 60).toFixed(2), y: v })), backgroundColor: col(i, '88'), pointRadius: 2.5 })) }, { scales: { x: { min: 6, max: 28, title: { display: true, text: 'الساعة' }, ticks: { stepSize: 2, callback: v => (v % 24) + ':00' } }, y: { type: 'logarithmic', title: { display: true, text: 'قيمة الفاتورة (لوغاريتمي)' }, ticks: { autoSkip: false, callback: v => [1, 5, 10, 20, 50, 100, 200, 500, 1000].includes(v) ? v : '' } } }, plugins: { tooltip: { callbacks: { label: x => ` ${x.dataset.label}: ${f2(x.raw.y)} ر.س — ${hm(x.raw.x * 60)}` } } } });
    const tg = +S.set.empDailyTarget || 0;
    gauge('eGauge', sel.tgAch, 1.5, tg ? `هدف ${fm(tg)} ر.س — حقق ${sel.daysHit} يوم` : 'حدد الهدف اليومي في الإعدادات', fin(sel.tgAch) ? (sel.tgAch >= 1 ? 'ok' : sel.tgAch >= .9 ? 'warn' : 'bad') : '', pc);
    const teamDaily = D.map(d => { const v = L.map(o => o.daily[d] || 0).filter(x => x > 0); return v.length ? sum(v) / v.length : 0; });
    chart('eDay', 'line', { labels: D.map(d => d.slice(5)), datasets: [{ label: sel.u, data: D.map(d => sel.daily[d] || 0), borderColor: NAVY, backgroundColor: 'rgba(26,45,90,.1)', fill: true, tension: .3, pointRadius: 1 }, { label: 'متوسط الفريق', data: teamDaily, borderColor: GOLD, borderDash: [5, 4], pointRadius: 0, tension: .3 }, ...(tg ? [{ label: 'الهدف', data: D.map(() => tg), borderColor: '#c0392b', pointRadius: 0, borderWidth: 1.5 }] : [])] }, { plugins: { legend: { display: true } }, scales: { x: { ticks: { maxTicksLimit: 6 } } } });
    const o7 = [6, 0, 1, 2, 3, 4, 5];
    chart('eWd', 'bar', { labels: o7.map(k => WD[k]), datasets: [{ label: 'المبيعات', data: o7.map(k => sel.wd[k]), backgroundColor: o7.map(k => k === 4 || k === 5 ? GOLD : SKY), borderRadius: 4 }] }, { plugins: { legend: { display: false } } });
  }
};
function empHeat(o) {
  let mx = 0; for (const k in o.heat) mx = Math.max(mx, o.heat[k]);
  const hrs = []; for (let i = 8; i <= 23; i++) hrs.push(i); hrs.push(0, 1);
  let h = `<div class="heat" style="grid-template-columns:64px repeat(${hrs.length},1fr)"><div></div>${hrs.map(x => `<div class="mut">${x}</div>`).join('')}`;
  for (const d of [6, 0, 1, 2, 3, 4, 5]) { h += `<div style="text-align:start;font-weight:700">${WD[d]}</div>`; for (const x of hrs) { const v = o.heat[d + '_' + x] || 0, a = mx ? v / mx : 0; h += `<div title="${WD[d]} ${x}:00 — ${fm(v)} ر.س" style="background:rgba(201,162,39,${(.06 + a * .94).toFixed(2)});color:${a > .55 ? '#fff' : '#13203d'}">${v ? fm(v / 1000, 1) : ''}</div>`; } }
  return h + '</div><p class="mut small">القيم بالآلاف (ر.س).</p>';
}
/* ---------- المشتريات ---------- */
PAGES.purchases = {
  html() { const c = C(); return `<div class="kpis">${kpi('إجمالي المشتريات', fm(c.pur, 2), 'hl')}${kpi('الصافي قبل الضريبة', fm(c.purNet, 2))}${kpi('ضريبة المشتريات', fm(c.purTax, 2))}${kpi('القيمة بسعر البيع', fm(c.purGross, 2))}${kpi('الخصم من الموردين', fm(c.purDis, 2), '', 'متوسط ' + pc(c.purGross ? c.purDis / c.purGross : NaN))}${kpi('عدد الفواتير', fm(c.pn))}${kpi('مردود المشتريات', fm(c.pret, 2))}${kpi('بونص مستلم', fm(sum(c.ph, h => sum(h.lines, l => l.b))) + ' وحدة')}</div>
   <div class="grid g2">${card('المشتريات حسب المورد', cv('chSup', 'tall'))}${card('المشتريات مقابل تكلفة المبيعات يومياً', cv('chPC', 'tall'))}</div>
   ${card('الموردون — إجماليات وخصومات', table('tSup', RPT.purSup()))}${card('فواتير المشتريات — إجماليات', table('tPur', RPT.purInv()))}`; },
  after() { const s = RPT.purSup().rows.slice(0, 12); chart('chSup', 'bar', { labels: s.map(r => short(r.s, 26)), datasets: [{ label: 'الإجمالي', data: s.map(r => r.tot), backgroundColor: NAVY, borderRadius: 4 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } });
    const m = {}; for (const h of C().ph) (m[h.d] || (m[h.d] = [0, 0]))[0] += h.net; for (const h of S.D.SH) if (inP(h.d)) (m[h.d] || (m[h.d] = [0, 0]))[1] += h.cost; const L = Object.keys(m).sort(); chart('chPC', 'bar', { labels: L.map(x => x.slice(5)), datasets: [{ label: 'المشتريات (صافي)', data: L.map(k => m[k][0]), backgroundColor: GOLD, borderRadius: 3 }, { type: 'line', label: 'تكلفة المبيعات (كل الخروج)', data: L.map(k => m[k][1]), borderColor: NAVY, tension: .3 }] }); }
};
PAGES.purItems = { html() { const r = RPT.purItems(); const up = r.rows.filter(x => fin(x.chg) && x.chg > .03).length; return `<div class="kpis">${kpi('أصناف مشتراة', fm(r.rows.length), 'hl')}${kpi('الكمية', fm(sum(r.rows, x => x.q)))}${kpi('البونص', fm(sum(r.rows, x => x.b)))}${kpi('أصناف ارتفعت تكلفتها', fm(up), up ? 'warn' : '')}</div>${card('أصناف المشتريات — التكلفة والخصم والبونص والموردين', table('tPI', r))}`; } };
PAGES.purReturns = { html() { const c = C(); return `<div class="kpis">${kpi('مردود المشتريات', fm(c.pret, 2), 'hl')}${kpi('الصافي', fm(c.pretNet, 2))}${kpi('الضريبة', fm(c.pretTax, 2))}${kpi('عدد المرتجعات', fm(c.prn))}</div>${card('فواتير مردود المشتريات — إجماليات', table('tPR', RPT.pretInv()))}${card('أصناف مردود المشتريات', table('tPRI', RPT.pretItems()))}`; } };

/* ---------- المخزون ---------- */
PAGES.stock = {
  html() { const P = Object.values(S.D.P), f = S.sub.stock || '', cnt = k => P.filter(p => p.flags.includes(k)).length; const stv = sum(P, p => p.st > 0 ? p.st * p.cost : 0);
    const btn = (k, l) => `<button class="${f === k ? 'pri' : ''}" data-sub="stock" data-v="${k}">${l}</button>`;
    return `<div class="kpis">${kpi('قيمة المخزون بالتكلفة', fm(stv) + ' ر.س', 'hl')}${kpi('أصناف بالرصيد', fm(P.filter(p => p.st > 0).length))}${kpi('سريع الدوران', fm(cnt('fast')), '', 'أعلى 10% بيعاً يومياً')}${kpi('نافد', fm(cnt('out')), cnt('out') ? 'bad' : '')}${kpi('نفاد وشيك', fm(cnt('low')), cnt('low') ? 'warn' : '')}${kpi('مخزون زائد', fm(cnt('over')))}${kpi('راكد', fm(cnt('dead')), '', fm(sum(P.filter(p => p.flags.includes('dead')), p => p.st * p.cost)) + ' ر.س')}${kpi('متوسط أيام التغطية', fm(stv / (sum(P, p => p.vel * p.cost) || 1)) + ' يوم')}</div>
    <div class="grid g2">${card('المخزون بالتكلفة حسب القسم', cv('chSG'))}${card('توزيع حالات الأصناف', cv('chSS'))}</div>
    <div class="tabs">${btn('', 'كل الأصناف')}${btn('fast', 'سريع الدوران')}${btn('out', 'نافد')}${btn('low', 'نفاد وشيك')}${btn('over', 'مخزون زائد')}${btn('dead', 'راكد')}${btn('abovemax', 'فوق الحد الأعلى')}</div>
    ${card('المخزون وحالة كل صنف', table('tSt', RPT.stock(f)))}<p class="mut small">البيع اليومي = كل الخروج من المخزون (حقيقي + وصفتي − المرتجعات) لآخر ${S.D.span} يوم. الراكد = له رصيد ولم يُبع منذ ${S.set.deadDays || 30} يوماً أو أكثر.</p>`; },
  after() { const m = {}; for (const p of Object.values(S.D.P)) if (p.st > 0) m[p.gname] = (m[p.gname] || 0) + p.st * p.cost; const L = Object.entries(m).sort((a, b) => b[1] - a[1]); chart('chSG', 'doughnut', { labels: L.map(x => x[0]), datasets: [{ data: L.map(x => x[1]), backgroundColor: COLORS }] }, { cutout: '55%', plugins: { legend: { position: 'right' } } });
    const P = Object.values(S.D.P).filter(p => p.st > 0 || p.vel > 0); const k = ['fast', 'out', 'low', 'over', 'dead']; const norm = P.filter(p => !p.flags.length).length; chart('chSS', 'bar', { labels: [...k.map(x => FL[x][0]), 'طبيعي'], datasets: [{ label: 'عدد الأصناف', data: [...k.map(x => P.filter(p => p.flags.includes(x)).length), norm], backgroundColor: ['#12805a', '#c0392b', '#e67e22', '#6b46c1', '#a86b00', SKY], borderRadius: 5 }] }, { plugins: { legend: { display: false } } }); }
};
PAGES.expiry = {
  html() { const B = S.D.B.filter(b => b.q > 0), f = S.sub.expiry || ''; return `<div class="note" style="margin:0 0 14px">الصلاحية تقديرية: يُوزَّع الرصيد الحالي لكل صنف على أحدث فواتير الشراء (لأن الأقدم يُصرف أولاً). الرصيد الافتتاحي يأخذ تاريخ تشغيلة الافتتاح المسجلة. للأصناف الحساسة تأكد بالجرد الفعلي.</div>
   <div class="bucket">${EXB.map(([k, l, c]) => { const g = B.filter(b => expBucket(b) === k); return `<div class="kpi ${f === k ? 'hl' : ''}" data-sub="expiry" data-v="${f === k ? '' : k}"><span class="tag ${c}">${l}</span><b>${fm(sum(g, b => b.val))} ر.س</b><i class="mut">${g.length} تشغيلة — ${fm(sum(g, b => b.q))} وحدة</i></div>`; }).join('')}</div><br>
   ${card('قيمة المخزون حسب فترة الانتهاء', cv('chEx', 'short'))}${card('تفاصيل الصلاحية والإجراء المقترح' + (f ? ` — ${EXB.find(x => x[0] === f)[1]}` : ''), table('tEx', RPT.expiry(f)))}`; },
  after() { const B = S.D.B.filter(b => b.q > 0); chart('chEx', 'bar', { labels: EXB.map(x => x[1]), datasets: [{ label: 'القيمة بالتكلفة', data: EXB.map(([k]) => sum(B.filter(b => expBucket(b) === k), b => b.val)), backgroundColor: ['#c0392b', '#e74c3c', '#e67e22', GOLD, SKY, '#12805a', '#6b46c1'], borderRadius: 5 }] }, { plugins: { legend: { display: false } } }); }
};

/* ---------- الربحية والتكلفة ---------- */
PAGES.pricing = {
  html() { const c = C(), TM = (+S.set.targetMargin || 25) / 100; const sold = c.items.filter(o => fin(o.margin) && o.netS > 0); const low = sold.filter(o => o.margin < TM).sort((a, b) => b.netS - a.netS); const neg = sold.filter(o => o.margin < 0);
    const P = Object.values(S.D.P).filter(p => p.price > 0 && p.cost > 0 && (p.st > 0 || p.vel > 0));
    const rows = P.map(p => ({ p, m: p.margin0, gap: p.lastCost && p.cost ? (p.lastCost - p.cost) / p.cost : NaN }));
    S._pr = { low, rows };
    return `<div class="kpis">${kpi('الهامش المحقق', pc(c.margin), 'hl', MODE_N[S.mode])}${kpi('الهامش المستهدف', pc(TM))}${kpi('أصناف تحت الهدف', fm(low.length), low.length ? 'warn' : '', fm(sum(low, o => o.netS)) + ' ر.س مبيعات')}${kpi('أصناف بهامش سالب', fm(neg.length), neg.length ? 'bad' : '')}${kpi('ربح إضافي لو رُفعت أسعار ما تحت الهدف 3%', fm(sum(low, o => o.netS) * .03 / 1.0) + ' ر.س')}</div>
    <div class="grid g2">${card('توزيع الأصناف حسب الهامش (سعر البيع مقابل متوسط التكلفة)', cv('chMH'))}${card('الهامش حسب القسم', cv('chMG'))}</div>
    ${card('أصناف مباعة بهامش أقل من المستهدف', table('tLow', { title: 'أصناف بهامش أقل من المستهدف', sheet: 'هامش منخفض', rows: low, sort: { k: 'صافي المبيعات', dir: -1 }, cols: [...colItem, { h: 'صافي المبيعات', k: 'netS', t: 'money', sum: 1 }, { h: 'الربح', k: 'profit', t: 'money', sum: 1 }, { h: 'الهامش', k: 'margin', t: 'pct' }, { h: 'سعر البيع', k: r => r.p.price, t: 'money' }, { h: 'متوسط التكلفة', k: r => r.p.cost, t: 'money' }, { h: 'السعر المقترح للهامش المستهدف', k: r => r.p.cost / (1 - TM) * (1 + (r.p.taxp || 0) / 100), t: 'money' }, { h: 'ربح إضافي +3%', k: r => r.netS * .03, t: 'money', sum: 1 }] }))}
    ${card('تكلفة وهامش كل صنف (بطاقة الصنف)', table('tCost', { title: 'التكلفة والهامش لكل صنف', sheet: 'التكلفة والهامش', rows, sort: { k: 'الهامش', dir: 1 }, cols: [{ h: 'الباركود', k: r => r.p.code }, { h: 'الصنف', k: r => r.p.name, wrap: 1 }, { h: 'القسم', k: r => r.p.gname }, { h: 'سعر البيع', k: r => r.p.price, t: 'money' }, { h: 'نسبة الضريبة', k: r => (r.p.taxp || 0) / 100, t: 'pct' }, { h: 'متوسط التكلفة', k: r => r.p.cost, t: 'money' }, { h: 'آخر تكلفة', k: r => r.p.lastCost, t: 'money' }, { h: 'فرق آخر تكلفة', k: 'gap', t: 'pct' }, { h: 'الهامش', k: 'm', t: 'pct', html: r => `<span style="color:${r.m < 0 ? 'var(--bad)' : r.m < TM ? 'var(--warn)' : 'var(--ok)'}">${pc(r.m)}</span>` }, { h: 'الرصيد', k: r => r.p.st, t: 'num' }, { h: 'البيع اليومي', k: r => r.p.vel, t: 'num' }] }))}`; },
  after() { const b = [-1, 0, .1, .2, .3, .4, .5, 2], lab = ['سالب', '0–10%', '10–20%', '20–30%', '30–40%', '40–50%', '+50%']; const cnt = Array(7).fill(0); for (const r of S._pr.rows) { for (let i = 0; i < 7; i++) if (r.m >= b[i] && r.m < b[i + 1]) { cnt[i]++; break; } } chart('chMH', 'bar', { labels: lab, datasets: [{ label: 'عدد الأصناف', data: cnt, backgroundColor: ['#c0392b', '#e67e22', GOLD, SKY, NAVY, '#12805a', '#16a085'], borderRadius: 5 }] }, { plugins: { legend: { display: false } } });
    const g = RPT.groups().rows; chart('chMG', 'bar', { labels: g.map(r => r.g), datasets: [{ label: 'الهامش %', data: g.map(r => +(r.mg * 100).toFixed(1)), backgroundColor: GOLD, borderRadius: 5 }] }, { plugins: { legend: { display: false } } }); }
};

/* ---------- مقارنة السوق ---------- */
PAGES.market = {
  html() { if (typeof sfdaEnsure === 'function' && !(S.sfda && S.sfda.v === 2)) sfdaEnsure();
    const all = !!S.sub.mkAll, r = RPT.market(all), k = S.sub.mkK || '';
    if (k) r.rows = r.rows.filter(x => k === 'med' ? x.sf : k === 'medx' ? x.p.g === 1 && !x.sf : x.p.g !== 1);
    const w = r.rows.filter(x => fin(x.mk)), hi = w.filter(x => x.diff > .03).length, lo = w.filter(x => x.diff < -.03).length;
    const base = RPT.market(all).rows, nSf = base.filter(x => x.sf).length, nMedX = base.filter(x => x.p.g === 1 && !x.sf).length, nOth = base.filter(x => x.p.g !== 1).length;
    const RF = window.MARKET_REF, rIn = w.filter(x => mkRange(x)[1] === 't-ok').length, rHi = w.filter(x => mkRange(x)[1] === 't-bad').length, rLo = w.filter(x => mkRange(x)[1] === 't-pur').length;
    const f = S.sub.mkR || ''; if (f) r.rows = r.rows.filter(x => mkRange(x)[1] === f);
    const fb = (key, n, c) => `<button data-sub="mkR" data-v="${key}" class="${f === key ? 'on' : ''}">${n} <em>${fm(c)}</em></button>`;
    const kb = (key, n, c) => `<button data-sub="mkK" data-v="${key}" class="${k === key ? 'on' : ''}">${n} <em>${fm(c)}</em></button>`;
    return `<div class="note" style="margin:0 0 14px">💊 <b>الأدوية</b> تُقارن بـ <b>سعر الهيئة الرسمي</b> من تبويب «أسعار الهيئة» (الصنف المرتبط بقائمة الهيئة) — وليس بالتقدير التقريبي. الدواء غير المرتبط يظهر في تبويب أسعار الهيئة لتربطه يدوياً.<br>🧴 <b>باقي الأصناف</b> (تجميل، حفايظ، مستلزمات، حليب): الترتيب سعرك المُدخل يدوياً ← ملف أسعار السوق المرجعي (${fm(RF ? RF.n : 0)} صنف، ±10%) ← «تقدير Claude» التقريبي. الأسعار استرشادية.</div>
    <div class="kpis">${kpi('أصناف لها سعر مرجعي', fm(w.length), 'hl')}${kpi('أدوية بسعر الهيئة', fm(nSf), '', nMedX ? fm(nMedX) + ' دواء غير مرتبط' : 'كل الأدوية مرتبطة')}${kpi('ضمن السعر / النطاق', fm(rIn), 'ok', w.length ? pc(rIn / w.length) : '')}${kpi('أعلى من السعر المرجعي', fm(rHi), rHi ? 'bad' : '', 'للأدوية: مخالفة لسعر الهيئة')}${kpi('أقل من السعر المرجعي', fm(rLo), '', 'فرصة رفع السعر')}${kpi('أغلى من المقترح', fm(hi), hi ? 'warn' : '')}${kpi('أرخص من المقترح', fm(lo))}</div>
    <div class="row" style="display:flex;gap:8px;margin-bottom:12px;flex-wrap:wrap"><button class="${all ? '' : 'pri'}" data-sub="mkAll" data-v="">الأصناف التي لها سعر مرجعي</button><button class="${all ? 'pri' : ''}" data-sub="mkAll" data-v="1">كل الأصناف (لإدخال الأسعار)</button><button class="gold" id="mkImport">استيراد ملف أسعار</button><button data-page="sfda">🏛 أسعار الهيئة</button></div>
    <div class="al-tabs">${kb('', 'كل الأقسام', base.length)}${kb('med', '💊 أدوية — سعر الهيئة', nSf)}${kb('medx', 'أدوية غير مرتبطة', nMedX)}${kb('oth', '🧴 غير الأدوية', nOth)}</div>
    <div class="al-tabs">${fb('', 'الكل', w.length)}${fb('t-bad', '🔴 أعلى من السعر المرجعي', rHi)}${fb('t-ok', '🟢 ضمن السعر / النطاق', rIn)}${fb('t-pur', '🟣 أقل من السعر المرجعي', rLo)}</div>
    ${card('مقارنة سعر البيع بسعر السوق / سعر الهيئة', table('tMk', r))}`; }
};


/* ---------- الضريبة ---------- */
PAGES.tax = {
  html() { const r = RPT.tax(), R = r.rows; const out = sum(R, x => x.out), outRet = sum(R, x => x.outRet), inp = sum(R, x => x.inp), inRet = sum(R, x => x.inRet);
    return `<div class="kpis">${kpi('ضريبة المبيعات (المخرجات)', fm(out, 2), 'hl')}${kpi('ضريبة مردود المبيعات', fm(outRet, 2))}${kpi('ضريبة المشتريات (المدخلات)', fm(inp, 2))}${kpi('ضريبة مردود المشتريات', fm(inRet, 2))}${kpi('صافي الضريبة المستحقة', fm((out - outRet) - (inp - inRet), 2), (out - outRet) - (inp - inRet) > 0 ? 'warn' : '')}</div>
    ${card('الضريبة شهرياً', cv('chTx'))}${card('الضريبة — المخرجات والمدخلات وصافي المستحق', table('tTx', r))}<p class="mut small">الأرقام من حقول الضريبة المسجلة في فواتير أوريجا سوفت (معظم الأدوية معفاة/صفرية). هذه أداة متابعة — اعتمد الإقرار الضريبي الرسمي على تقارير المحاسب وبوابة هيئة الزكاة والضريبة والجمارك.</p>`; },
  after() { const R = RPT.tax().rows; chart('chTx', 'bar', { labels: R.map(x => x.m), datasets: [{ label: 'ضريبة المبيعات', data: R.map(x => x.out - x.outRet), backgroundColor: NAVY, borderRadius: 4 }, { label: 'ضريبة المشتريات', data: R.map(x => x.inp - x.inRet), backgroundColor: GOLD, borderRadius: 4 }, { type: 'line', label: 'الصافي المستحق', data: R.map(x => x.net), borderColor: '#c0392b', tension: .3 }] }); }
};

/* ---------- العروض ---------- */
PAGES.offers = {
  html() {
    const tab = S.sub.offTab || 'offers';
    const tabs = `<div class="tabs" style="margin-bottom:12px"><button class="${tab === 'offers' ? 'on' : ''}" data-sub="offTab" data-v="offers">🏷️ العروض (غير الأدوية)</button><button class="${tab === 'meds' ? 'on' : ''}" data-sub="offTab" data-v="meds">💊 الأدوية — باقات وبيع مكمّل ورفع قيمة</button></div>`;
    return tabs + (tab === 'meds' ? offersMedsHtml() : offersGeneralHtml());
  }
};
function offersGeneralHtml() {
  const R = offerRows().filter(r => r.p.g !== 1), f = S.sub.offers || ''; const B = bundles().filter(b => b.a.g !== 1 && b.b.g !== 1);
  const cardC = (k, l, c, desc) => { const g = R.filter(r => r.cls === k || r.tags.includes(k)); return `<div class="kpi ${f === k ? 'hl' : ''}" data-sub="offers" data-v="${f === k ? '' : k}" style="cursor:pointer"><span class="tag ${c}">${l}</span><b>${fm(g.length)}</b><i class="mut small">${desc}</i></div>`; };
  const ofSpec = RPT.offers(f); ofSpec.rows = ofSpec.rows.filter(r => r.p.g !== 1);
  return `<div class="note" style="margin:0 0 12px">هذا التبويب للأصناف <b>غير الدوائية</b> فقط (العناية، التجميل، المستلزمات…). الأدوية لها تبويب مستقل بالباقات والبيع المكمّل ورفع القيمة بدل الخصومات.</div>
    <div class="kpis">${cardC('star', 'نجوم', 't-gold', 'مطلوبة وربحية — لا تخفيض')}${cardC('horse', 'مطلوب بهامش ضعيف', 't-info', 'باقات وتفاوض مع المورد')}${cardC('puzzle', 'ربحي قليل البيع', 't-pur', 'الحبة الثانية + توصية')}${cardC('dog', 'راكد / ضعيف', 't-bad', 'تصفية أو هدية')}${cardC('expiring', 'قرب انتهاء', 't-bad', 'تصفية عاجلة أو إرجاع')}${cardC('fast', 'سريع الدوران', 't-ok', 'طُعم لجذب العملاء')}${cardC('winter', 'موسم الشتاء', 't-info', 'زكام، ترطيب، مناعة')}${cardC('summer', 'موسم الصيف', 't-info', 'واقي شمس، عرق، حشرات')}${cardC('baby', 'الأم والطفل', 't-info', 'حليب، حفاضات، عناية')}${cardC('beauty', 'عناية وجمال', 't-info', 'بشرة وشعر وعطور')}</div>
    ${card('أنواع العروض ومتى تستخدم كل نوع', offerGuide())}
    ${card('باقات مقترحة من فواتيرك الحقيقية (أصناف غير دوائية تُشترى معاً)', B.length ? `<div class="tw"><table><thead><tr><th>الصنف الأول</th><th>الصنف الثاني</th><th>تكرر معاً</th><th>قوة الارتباط</th><th>السعر معاً</th><th>باقة مقترحة (خصم 10%)</th><th>الهامش بعد</th></tr></thead><tbody>${B.map(b => { const pr = b.a.price + b.b.price, np = pr * .9, ex = (b.a.price / (1 + (b.a.taxp || 0) / 100) + b.b.price / (1 + (b.b.taxp || 0) / 100)) * .9, nm = ex ? (ex - b.a.cost - b.b.cost) / ex : NaN; return `<tr><td class="w">${esc(b.a.name)}</td><td class="w">${esc(b.b.name)}</td><td class="n">${b.v}</td><td class="n">${f2(b.lift)}×</td><td class="n">${f2(pr)}</td><td class="n"><b>${f2(np)}</b></td><td class="n" style="color:${nm < .15 ? 'var(--bad)' : 'var(--ok)'}">${pc(nm)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">لا توجد أزواج متكررة كافية في هذه الفترة — وسّع الفترة.</div>')}
    ${card('تقسيم الأصناف التلقائي والعرض المقترح لكل صنف', table('tOf', ofSpec))}`;
}
function offersMedsHtml() {
  const cross = medCross(), up = medUpsell(), medB = bundles().filter(b => b.a.g === 1 || b.b.g === 1);
  const meds = Object.values(S.D.P).filter(p => p.g === 1 && (p.vel > 0 || p.st > 0));
  const kpis = `<div class="kpis">${kpi('أصناف الأدوية', fm(meds.length), 'hl')}${kpi('أدوية لها بيع مكمّل', fm(cross.length), '', 'تُصرف مع أصناف أخرى')}${kpi('أدوية لها رفع قيمة', fm(up.length), '', 'عبوة/بديل أعلى متوفر')}${kpi('باقات دوائية', fm(medB.length))}</div>`;
  const note = `<div class="note" style="margin:0 0 12px;background:#fdf0ee;border-color:#f3c9bf"><b>الأدوية لا تُروَّج بخصومات للجمهور</b> — خاصة ما يُصرف بوصفة. بدلاً من ذلك: <b>بيع مكمّل</b> (اقترح صنفاً يُصرف عادةً مع الدواء)، و<b>رفع قيمة</b> (اقترح العبوة الأكبر أو البديل الأعلى)، و<b>باقات</b> للأصناف التي تُصرف معاً.</div>`;
  const crossCard = card('بيع مكمّل (Cross-selling) — إذا صُرف هذا الدواء، اقترح على العميل', cross.length ? `<div class="tw"><table><thead><tr><th>الدواء</th><th>القسم</th><th>مرات الصرف</th><th>اقترح معه عند الكاشير</th></tr></thead><tbody>${cross.slice(0, 80).map(r => `<tr><td class="w"><b>${esc(r.p.name)}</b></td><td>${esc(r.p.gname)}</td><td class="n">${fm(r.times)}</td><td class="w">${r.comps.map(c => `${esc(c.p.name)} <span class="mut small">(${fm(c.v)}× · ثقة ${pc(c.conf)})</span>`).join('<br>')}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد بيانات صرف مشترك كافية في هذه الفترة — وسّع الفترة.</div>');
  const upCard = card('رفع القيمة (Up-selling) — اقترح العبوة/البديل الأعلى من نفس العائلة', up.length ? `<div class="tw"><table><thead><tr><th>الدواء الحالي</th><th>سعره</th><th>البيع اليومي</th><th>اقترح الأعلى</th><th>سعر الأعلى</th><th>فرق السعر</th><th>هامش الأعلى</th></tr></thead><tbody>${up.slice(0, 80).map(r => `<tr><td class="w">${esc(r.p.name)}</td><td class="n">${f2(r.p.price)}</td><td class="n">${f2(r.p.vel)}</td><td class="w"><b>${esc(r.up.name)}</b></td><td class="n">${f2(r.up.price)}</td><td class="n">+${f2(r.diff)}</td><td class="n" style="color:${fin(r.upM) && r.upM >= .15 ? 'var(--ok)' : 'var(--warn)'}">${pc(r.upM)}</td></tr>`).join('')}</tbody></table></div>` : '<div class="empty">لا توجد عبوات/بدائل أعلى متوفرة بالمخزون من نفس العائلة.</div>');
  const bCard = card('باقات الأدوية (أصناف تتضمن دواءً وتُصرف معاً من فواتيرك)', medB.length ? `<div class="tw"><table><thead><tr><th>الصنف الأول</th><th>الصنف الثاني</th><th>تكرر معاً</th><th>قوة الارتباط</th><th>السعر معاً</th></tr></thead><tbody>${medB.map(b => { const pr = b.a.price + b.b.price; return `<tr><td class="w">${esc(b.a.name)}</td><td class="w">${esc(b.b.name)}</td><td class="n">${b.v}</td><td class="n">${f2(b.lift)}×</td><td class="n">${f2(pr)}</td></tr>`; }).join('')}</tbody></table></div>` : '<div class="empty">لا توجد أزواج متكررة كافية تتضمن أدوية في هذه الفترة.</div>');
  return note + kpis + crossCard + upCard + bCard;
}
function offerGuide() {
  const G = [['خصم نسبة مباشر', 'للتصفية والراكد وقرب الانتهاء فقط. لا تستخدمه على النجوم.'], ['الحبة الثانية بخصم 50%', 'للأصناف الربحية قليلة البيع (هامش 35% فأكثر) — يرفع الكمية ويحافظ على الهامش.'], ['اشترِ 2 والثالث مجاناً', 'لأصناف المخزون الزائد عالية الهامش (34% فأكثر) والاستهلاكية كالحفاضات والمناديل.'], ['الباقة', 'اجمع صنفاً مطلوباً بهامش ضعيف مع صنف عالي الهامش يُشترى معه عادة (الجدول أعلاه).'], ['هدية مع الشراء', 'الهدية من المخزون الراكد أو العينات، مع صنف نجم — تحرك الراكد دون كسر سعر النجم.'], ['خصم على الفاتورة فوق حد', 'لرفع متوسط الفاتورة: «خصم 10 ريال فوق 150» — اجعل الحد أعلى من متوسط فاتورتك بـ 30%.'], ['عروض المناسبات', 'الخميس والجمعة، الرواتب يوم 27، حساب المواطن يوم 10، رمضان، الجمعة البيضاء.'], ['نقاط الولاء', 'للنجوم وسريعة الدوران بدل الخصم: نقاط مضاعفة تحفظ الهامش وتبني العودة.']];
  return `<div class="grid g4">${G.map(g => `<div><b>${g[0]}</b><div class="mut small">${g[1]}</div></div>`).join('')}</div><p class="mut small" style="margin-bottom:0">لا يُروَّج للجمهور لأي دواء يُصرف بوصفة طبية — العروض للأصناف غير الوصفية فقط.</p>`;
}

/* ---------- التنبيهات والنصائح ---------- */
PAGES.alerts = { html() { const L = alertsList(); const c = s => L.filter(a => a.sev === s).length; const sentN = L.filter(a => S.sent[a.key]).length; return `<div class="kpis">${kpi('عاجل', fm(c('عاجل')), 'bad')}${kpi('مهم', fm(c('مهم')), 'warn')}${kpi('متابعة', fm(c('متابعة')))}${kpi('أُرسلت كمهام', fm(sentN), '', 'من ' + fm(L.length))}</div>${card('كل التنبيهات مرتبة حسب الأهمية — اضغط «إرسال واتساب» لإرسال التنبيه كمهمة للمسؤول', table('tAl', RPT.alerts()), `<button class="sm gold" id="bulkWa">إرسال قائمة مهام لمسؤول</button>`)}`; } };
function tipsAll() {
  const c = C(), D = S.D, P = Object.values(D.P), TM = (+S.set.targetMargin || 25) / 100;
  const out = P.filter(p => p.flags.includes('out')).sort((a, b) => b.vel * b.price - a.vel * a.price), low = P.filter(p => p.flags.includes('low'));
  const dead = P.filter(p => p.flags.includes('dead')), deadV = sum(dead, p => p.st * p.cost);
  const exp = D.B.filter(b => b.q > 0 && b.dl !== null && b.dl <= 90), expV = sum(exp, b => b.val);
  const emp = RPT.employees().rows, hm = {}; for (const h of c.sh) if (h.h >= 0) hm[h.h] = (hm[h.h] || 0) + h.tot; const peak = Object.entries(hm).sort((a, b) => b[1] - a[1]).slice(0, 3).map(x => x[0] + ':00');
  const sup = RPT.purSup().rows, bestSup = [...sup].filter(s => s.gross > 1000).sort((a, b) => (b.dis / b.gross) - (a.dis / a.gross))[0];
  const ipb = c.n ? sum(c.sh, h => h.lines.length) / c.n : 0, lowM = c.items.filter(o => fin(o.margin) && o.margin < TM && o.netS > 0);
  const W = D.SH.filter(h => h.w && inP(h.d)), wzShare = W.length / ((W.length + D.SH.filter(h => !h.w && inP(h.d)).length) || 1);
  const pz = offerRows().filter(r => r.cls === 'puzzle').sort((a, b) => b.m0 - a.m0).slice(0, 3).map(r => r.p.name);
  const stars = offerRows().filter(r => r.cls === 'star').sort((a, b) => b.p.vel - a.p.vel).slice(0, 3).map(r => r.p.name);
  const B = bundles()[0], fast = P.filter(p => p.flags.includes('fast')).length;
  const mkHi = RPT.market(false).rows.filter(r => r.diff > .05).length;
  const e = s => esc(s);
  return {
    owner: [
      `<b>صافي المبيعات الحقيقية ${fm(c.netSales)} ر.س بهامش ${pc(c.margin)}.</b> ${c.margin < TM ? 'الهامش أقل من هدفك — ابدأ بمراجعة أسعار ' + lowM.length + ' صنف تحت الهدف من صفحة «الربحية».' : 'الهامش فوق الهدف — حافظ عليه بعدم تخفيض أسعار النجوم.'}`,
      deadV > 0 && `<b>${fm(deadV)} ر.س مجمّدة في ${dead.length} صنف راكد.</b> حوّل جزءاً منها لسيولة بعروض تصفية وهدايا، وأوقف إعادة طلبها.`,
      expV > 0 && `<b>${fm(expV)} ر.س معرّضة للانتهاء خلال 90 يوماً.</b> تواصل مع الموردين للإرجاع قبل فوات المهلة.`,
      out.length && `<b>${out.length} صنف نافد عليه طلب</b> — خسارة يومية تقريبية ${fm(sum(out, p => p.vel * p.price))} ر.س. أكثرها أثراً: ${e(out.slice(0, 3).map(p => p.name).join('، '))}.`,
      `وصفتي تمثل ${pc(wzShare)} من الفواتير — مبيعاتها مفصولة؛ راقب تكلفة المصروف ${fm(sum(W, h => h.cost))} ر.س كجزء من رأس المال العامل.`,
      bestSup && `أفضل مورد خصماً: <b>${e(bestSup.s)}</b> بمتوسط ${pc(bestSup.dis / bestSup.gross)} — فاوض البقية على نفس المستوى.`,
      `متوسط الفاتورة ${f2(c.basket)} ر.س و${f2(ipb)} صنف لكل فاتورة — كل صنف إضافي يقترحه الموظف يضيف للفاتورة حوالي ${f2(ipb ? c.basket / ipb : NaN)} ر.س في المتوسط.`
    ].filter(Boolean),
    sales: [
      `ساعات الذروة: <b>${peak.join('، ') || '—'}</b> — ضع أقوى موظفيك فيها وانشر حالات السناب قبلها بساعة.`,
      `ارفع متوسط الفاتورة (${f2(c.basket)} ر.س) بعرض «خصم على الفاتورة فوق ${fm(Math.ceil((c.basket || 50) * 1.3 / 10) * 10)} ر.س».`,
      emp.length > 1 && `أعلى موظف مبيعاً: <b>${e(emp[0].u)}</b> (${fm(emp[0].s)} ر.س). قارن «أصناف لكل فاتورة» بين الموظفين لاكتشاف من يحتاج تدريباً على البيع المكمّل.`,
      pz.length && `أصناف ربحية تحتاج دفعاً بالتوصية: ${e(pz.join('، '))}.`,
      B && `باقة جاهزة من فواتيرك: <b>${e(B.a.name)}</b> + <b>${e(B.b.name)}</b> (تكررت معاً ${B.v} مرة).`,
      `لا تخفّض أسعار النجوم (${e(stars.join('، ') || '—')}) — اعرضها في الواجهة واستخدمها كطُعم في الباقات.`
    ].filter(Boolean),
    purchase: [
      out.length && `اطلب اليوم: ${e(out.slice(0, 5).map(p => p.name).join('، '))} (نافدة وعليها طلب).`,
      low.length && `${low.length} صنف يكفي أقل من ${S.set.leadDays || 7} أيام — راجع تبويب «نفاد وشيك» في المخزون وأرسل الطلبيات.`,
      `لا تُعِد طلب ${dead.length} صنف راكد، وأرجع ما يمكن إرجاعه — قيمتها ${fm(deadV)} ر.س.`,
      `قارن «التكلفة بعد البونص» بين الموردين قبل كل طلبية؛ البونص المستلم في الفترة ${fm(sum(c.ph, h => sum(h.lines, l => l.b)))} وحدة.`,
      `راجع تنبيهات «ارتفاع تكلفة الشراء» وعدّل سعر البيع أو بدّل المورد.`,
      `اطلب كميات سريعة الدوران (${fast} صنف) على دفعات أسبوعية بدل شهرية لتقليل المخزون المجمّد.`
    ].filter(Boolean),
    supervisor: [
      `${exp.length} تشغيلة تنتهي خلال 90 يوماً — طبّق «الأقرب انتهاءً أولاً» على الرفوف اليوم.`,
      `اجرد عيّنة من الأصناف عالية القيمة أسبوعياً وقارنها بالرصيد في البرنامج.`,
      `المرتجعات ${pc(c.sales ? c.ret / c.sales : NaN)} من المبيعات — ${c.ret > c.sales * .03 ? 'مرتفعة؛ راجع أسبابها مع الموظفين.' : 'في الحدود الطبيعية.'}`,
      `وزّع المهام حسب خريطة الزحام: الترتيب والجرد في الساعات الهادئة، والبيع في الذروة.`,
      `تأكد أن كل فاتورة وصفتي مسجلة بنوعها الصحيح لتبقى مفصولة عن المبيعات الحقيقية.`
    ],
    marketing: [
      pz.length && `منتجات الأسبوع لحالات السناب والواتساب: ${e(pz.join('، '))} — هامشها عالٍ ومبيعاتها قليلة.`,
      `استخدم تبويب «العروض والتقسيم التلقائي» لاختيار عروض الخميس والجمعة؛ ابدأ بفئة «${[11, 12, 1, 2].includes(new Date().getMonth() + 1) ? 'موسم الشتاء' : 'عناية وجمال'}».`,
      mkHi && `${mkHi} صنف أغلى من السوق — لا تروّج لها قبل مراجعة سعرها.`,
      `انشر الحالات قبل ساعات الذروة (${peak.join('، ') || '—'}) بساعة.`,
      `حوّل أي خدمة مجانية (قياس ضغط أو سكر أو استشارة) إلى قاعدة عملاء: سجّل الرقم وأرسل نصيحة ومتابعة بعد أسبوع.`,
      `لا ترويج لأدوية وصفية، ولا ادعاءات علاجية للمستحضرات التجميلية.`
    ].filter(Boolean),
    pharmacist: [
      `${exp.filter(b => b.dl <= 30).length} تشغيلة تنتهي خلال 30 يوماً — افحصها اليوم واسحب المنتهي.`,
      `البيع المكمّل: زكام ← فيتامين سي وزنك ومناديل؛ واقي شمس ← مرطب؛ حليب أطفال ← حفاضات وكريم تسلخات.`,
      pz.length && `أصناف تستحق توصيتك هذا الأسبوع: ${e(pz.join('، '))}.`,
      `نبّه عند صرف أصناف نافدة البدائل المتوفرة بدلاً من خسارة العميل.`,
      `راجع أصناف «نفاد وشيك» قبل نهاية المناوبة وأبلغ مدير المشتريات.`
    ].filter(Boolean),
    worker: [
      `رتّب رفوف النجوم أولاً وتأكد أنها ممتلئة دائماً.`,
      `ضع الأقرب انتهاءً في المقدمة عند ترتيب البضاعة الجديدة.`,
      out.length && `أصناف نافدة أبلغ عنها إن رأيتها في المستودع: ${e(out.slice(0, 5).map(p => p.name).join('، '))}.`,
      `جهّز منطقة الكاشير بالمشتريات السريعة: مرطب شفاه، معقم، أقراص استحلاب، مناديل.`,
      `أي منتج تالف أو منتهٍ يُعزل فوراً ويُبلَّغ عنه المشرف.`
    ].filter(Boolean)
  };
}
PAGES.tips = { html() { const T = tipsAll(), R = [['owner', 'صاحب الصيدلية'], ['sales', 'مدير المبيعات'], ['purchase', 'مدير المشتريات'], ['supervisor', 'المشرف'], ['marketing', 'مدير التسويق'], ['pharmacist', 'الصيدلي'], ['worker', 'العامل']]; const f = S.sub.tips || 'owner';
  return `<div class="tabs">${R.map(([k, l]) => `<button class="${f === k ? 'on' : ''}" data-sub="tips" data-v="${k}">${l}</button>`).join('')}</div>${card('نصائح ' + R.find(r => r[0] === f)[1] + ' — مبنية على أرقام الفترة المختارة', `<ul class="tips">${T[f].map(t => `<li>${t}</li>`).join('')}</ul>`)}`; } };

/* ---------- الإعدادات ---------- */
const ROLES = ['المالك', 'مدير المبيعات', 'مدير المشتريات', 'المشرف', 'مدير التسويق', 'الصيدلي', 'العامل'];
PAGES.settings = {
  html() { const s = S.set; const F = (k, l, t = 'text') => `<label>${l}<input data-set="${k}" type="${t}" value="${esc(s[k] ?? '')}"></label>`;
    return card('بيانات الصيدلية والهوية', `<div class="form">${F('pharmacy', 'اسم الصيدلية')}${F('phone', 'رقم التواصل')}${F('address', 'العنوان')}<label>اللون الأساسي<input data-set="primary" type="color" value="${esc(s.primary)}"></label><label>اللون الثانوي<input data-set="accent" type="color" value="${esc(s.accent)}"></label><label>لون التمييز<input data-set="gold" type="color" value="${esc(s.gold)}"></label></div>
      <div style="display:flex;gap:12px;align-items:center;margin-top:12px">${s.logo ? `<img src="${esc(s.logo)}" style="height:56px;border-radius:8px;border:1px solid var(--line)">` : '<span class="mut">لا يوجد شعار</span>'}<button id="pickLogo">اختيار الشعار…</button>${s.logo ? '<button class="link" id="rmLogo">إزالة الشعار</button>' : ''}</div><p class="mut small">الاسم والشعار والألوان تظهر في البرنامج وفي كل ملفات Excel.</p>`)
      + card('مصدر البيانات', `<div class="form"><label>المصدر<select data-set="source"><option value="backup" ${s.source !== 'live' ? 'selected' : ''}>النسخة الاحتياطية (يُنسخ الملف ثم يُقرأ)</option><option value="live" ${s.source === 'live' ? 'selected' : ''}>القاعدة الحية (قراءة فقط عبر الخادم)</option></select></label>${F('backupPath', 'مسار النسخة الاحتياطية')}${F('livePath', 'مسار القاعدة الحية')}${F('host', 'خادم Firebird')}${F('port', 'المنفذ', 'number')}${F('user', 'مستخدم Firebird')}${F('password', 'كلمة المرور', 'password')}</div><p class="mut small">البرنامج يقرأ فقط ولا يكتب أي شيء في بيانات برنامج الكاشير.</p>`)
      + card('إعدادات التحليل', `<div class="form">${F('velocityDays', 'أيام حساب سرعة الدوران', 'number')}${F('leadDays', 'مدة التوريد (أيام)', 'number')}${F('coverDays', 'التغطية المطلوبة (أيام)', 'number')}${F('deadDays', 'يعتبر راكداً بعد (أيام بلا بيع)', 'number')}${F('targetMargin', 'الهامش المستهدف %', 'number')}${F('monthlyTarget', 'الهدف الشهري للمبيعات الحقيقية', 'number')}${F('empDailyTarget', 'الهدف اليومي لكل موظف (ر.س)', 'number')}<label>فتح واتساب عبر<select data-set="waMode"><option value="app" ${s.waMode !== 'web' ? 'selected' : ''}>تطبيق واتساب على الكمبيوتر</option><option value="web" ${s.waMode === 'web' ? 'selected' : ''}>واتساب ويب (المتصفح)</option></select></label></div>`)
      + card('التكامل والإرسال والذكاء', `<div class="form">${F('ownerPhone', 'جوال المالك (للتقرير الصباحي)')}${F('waApiUrl', 'رابط API لإرسال واتساب تلقائياً (اختياري — مثل QuickWA)')}${F('waApiToken', 'مفتاح API لواتساب', 'password')}${F('aiKey', 'مفتاح Claude API للمساعد الذكي', 'password')}${F('aiModel', 'نموذج المساعد')}${F('updateUrl', 'رابط التحديثات (يتركه العميل فارغاً)')}</div><p class="mut small">إرسال API يحتاج رابط ومفتاح من مزوّد خدمة واتساب للأعمال؛ بدونه يفتح البرنامج واتساب لتضغط إرسال بنفسك.</p>`)
      + card('أرقام المسؤولين (لإرسال التنبيهات كمهام)', contactsTable() + `<div class="form" style="margin-top:10px"><label>الاسم<input id="cName"></label><label>الدور<select id="cRole">${ROLES.map(r => `<option>${r}</option>`).join('')}</select></label><label>رقم الواتساب<input id="cPhone" placeholder="05xxxxxxxx"></label></div><button style="margin-top:10px" id="cAdd">إضافة</button>`)
      + `<div style="display:flex;gap:8px"><button class="pri" id="saveSet">حفظ وتحديث البيانات</button><button id="pickBk">اختيار ملف النسخة الاحتياطية…</button></div>`; }
};
function contactsTable() { return S.contacts.length ? `<div class="tw"><table><thead><tr><th>الاسم</th><th>الدور</th><th>الرقم</th><th></th></tr></thead><tbody>${S.contacts.map((c, i) => `<tr><td>${esc(c.name)}</td><td>${esc(c.role)}</td><td class="n">${esc(c.phone)}</td><td><button class="sm link" data-cdel="${i}">حذف</button></td></tr>`).join('')}</tbody></table></div>` : '<p class="mut">لم يُحفظ أي رقم بعد — تُحفظ الأرقام تلقائياً عند أول إرسال، أو أضفها هنا.</p>'; }

/* ---------- الترخيص ---------- */
PAGES.license = {
  html() { const L = S.lic; const st = L.mode === 'licensed' ? `<span class="tag t-ok">مفعّل</span> ${L.name ? 'باسم: <b>' + esc(L.name) + '</b>' : ''} ${L.expires ? '— حتى ' + esc(L.expires) : '— ترخيص دائم'}` : L.mode === 'trial' ? `<span class="tag t-info">نسخة تجريبية</span> متبقٍ <b>${L.trialLeft}</b> يوم` : L.mode === 'invalid' ? `<span class="tag t-bad">مفتاح غير صالح</span> ${esc(L.why || '')}${L.trialLeft > 0 ? ' — التجربة متبقٍ لها ' + L.trialLeft + ' يوم' : ''}` : '<span class="tag t-bad">انتهت الفترة التجريبية</span>';
    return card('حالة الترخيص', `<p style="font-size:16px">${st}</p>
      <label class="mut" style="font-weight:700">رمز هذا الجهاز (أرسله للبائع للحصول على مفتاح التفعيل)</label>
      <div style="display:flex;gap:8px;align-items:center;margin:6px 0 16px"><code style="font-size:22px;font-weight:900;letter-spacing:2px;background:var(--soft);padding:8px 16px;border-radius:10px;direction:ltr">${esc(L.mid || '')}</code><button id="copyMid">نسخ</button></div>
      <label class="mut" style="font-weight:700">مفتاح التفعيل</label><textarea id="licKey" style="width:100%;min-height:90px;direction:ltr;font-family:monospace;border:1px solid var(--line);border-radius:10px;padding:10px"></textarea>
      <div style="margin-top:10px"><button class="pri" id="activate">تفعيل</button> <span id="licMsg" class="mut"></span></div>`); }
};

/* ---------- إرسال التنبيهات عبر واتساب ---------- */
const fmtTime = iso => { try { return new Date(iso).toLocaleString('ar-SA-u-nu-latn', { dateStyle: 'short', timeStyle: 'short' }); } catch { return iso; } };
const sentText = a => S.sent[a.key] ? `أُرسل إلى ${S.sent[a.key].to} ${fmtTime(S.sent[a.key].at)}` : '';
function normPhone(v) { let d = String(v || '').replace(/[٠-٩]/g, c => '٠١٢٣٤٥٦٧٨٩'.indexOf(c)).replace(/\D/g, ''); if (d.startsWith('00')) d = d.slice(2); if (/^05\d{8}$/.test(d)) d = '966' + d.slice(1); else if (/^5\d{8}$/.test(d)) d = '966' + d; return d; }
function taskMsg(a) { return `*مهمة من ${S.set.pharmacy || 'الصيدلية'}* — ${a.sev}\nالنوع: ${a.type}\nالصنف: ${a.item}\nالتفاصيل: ${a.det}\nالمطلوب: ${a.act}\nالتاريخ: ${TODAY}\n\nيرجى التنفيذ والرد بكلمة «تم» بعد الإنجاز.`; }
function listMsg(role, L) { return `*قائمة مهام من ${S.set.pharmacy || 'الصيدلية'}* — ${role}\nالتاريخ: ${TODAY}\n\n` + L.map((a, i) => `${i + 1}) [${a.sev}] ${a.type}: ${a.item}\n   المطلوب: ${a.act}`).join('\n') + `\n\nيرجى التنفيذ والرد برقم المهمة + «تم» بعد كل إنجاز.`; }
function personPicker(role) {
  const ppl = S.contacts.filter(c => c.role === role);
  return `<div class="form"><label>المسؤول (الدور)<select id="waRole">${ROLES.map(r => `<option ${r === role ? 'selected' : ''}>${r}</option>`).join('')}</select></label>
   <label>الشخص<select id="waPerson">${ppl.map((c, i) => `<option value="${S.contacts.indexOf(c)}">${esc(c.name)} — ${esc(c.phone)}</option>`).join('')}<option value="new" ${ppl.length ? '' : 'selected'}>➕ شخص جديد</option></select></label></div>
   <div class="form" id="waNew" style="margin-top:10px" ${ppl.length ? 'hidden' : ''}><label>الاسم<input id="waName"></label><label>رقم الواتساب<input id="waPhone" placeholder="05xxxxxxxx" inputmode="tel"></label><label style="display:flex;gap:8px;align-items:center;margin-top:22px"><input type="checkbox" id="waSave" checked style="width:auto"> حفظ الرقم لاستخدامه لاحقاً</label></div>`;
}
function openWa(mode, payload) {
  const a = mode === 'one' ? alertsList().find(x => x.key === payload) : null;
  const role = a ? (ROLES.includes(a.who) ? a.who : 'المالك') : (payload || 'مدير المشتريات');
  S._wa = { mode, key: a && a.key };
  $('#mbox').innerHTML = `<h3 style="margin-top:0">${mode === 'one' ? 'إرسال التنبيه كمهمة عبر واتساب' : 'إرسال قائمة مهام لمسؤول'}</h3><div id="waPick">${personPicker(role)}</div>
   <label class="mut" style="display:block;margin-top:12px;font-weight:700">نص الرسالة (يمكنك تعديله)</label><textarea id="waText" style="width:100%;min-height:${mode === 'one' ? 190 : 300}px;border:1px solid var(--line);border-radius:10px;padding:10px;font:inherit"></textarea>
   <div style="display:flex;gap:8px;margin-top:12px"><button class="pri" id="waSend">فتح واتساب وإرسال</button><button id="waCancel">إلغاء</button><span class="mut small" style="align-self:center" id="waInfo"></span></div>`;
  $('#modal').classList.add('on');
  fillWaText();
}
function fillWaText() {
  const role = $('#waRole').value;
  if (S._wa.mode === 'one') $('#waText').value = taskMsg(alertsList().find(x => x.key === S._wa.key));
  else { const L = alertsList().filter(a => (ROLES.includes(a.who) ? a.who : 'المالك') === role && !S.sent[a.key]).slice(0, 20); S._wa.keys = L.map(a => a.key); $('#waText').value = L.length ? listMsg(role, L) : ''; $('#waInfo').textContent = L.length ? `${L.length} مهمة غير مرسلة لهذا الدور` : 'لا توجد مهام غير مرسلة لهذا الدور'; }
}
function refreshPerson() { $('#waPick').innerHTML = personPicker($('#waRole').value); if (S._wa.mode === 'list') fillWaText(); }
async function sendWa() {
  const role = $('#waRole').value, sel = $('#waPerson').value, text = $('#waText').value.trim();
  if (!text) return toast('لا توجد رسالة لإرسالها');
  let name, phone;
  if (sel === 'new') { name = $('#waName').value.trim(); phone = normPhone($('#waPhone').value); if (!name || phone.length < 9) return toast('اكتب الاسم ورقم واتساب صحيحاً'); if ($('#waSave').checked && !S.contacts.some(c => c.phone === phone && c.role === role)) { S.contacts.push({ name, role, phone }); await window.api.setContacts(S.contacts); } }
  else { const c = S.contacts[+sel]; name = c.name; phone = c.phone; }
  const enc = encodeURIComponent(text);
  let ok = false;
  if (S.set.waMode !== 'web') ok = await window.api.openExternal(`whatsapp://send?phone=${phone}&text=${enc}`);
  if (!ok) ok = await window.api.openExternal(`https://wa.me/${phone}?text=${enc}`);
  if (!ok) return toast('تعذّر فتح واتساب');
  const at = new Date().toISOString(), keys = S._wa.mode === 'one' ? [S._wa.key] : (S._wa.keys || []);
  for (const k of keys) S.sent[k] = { at, to: name, phone, role };
  await window.api.setSent(S.sent);
  $('#modal').classList.remove('on'); toast('فُتح واتساب — اضغط إرسال في واتساب لإتمام الإرسال', 4000);
  if (S.page === 'alerts') { const T = S.tables.tAl; if (T) drawTable('tAl'); } else if (S.page === 'settings') render();
}

/* ---------- الإعداد الأول ---------- */
function wizard() {
  const s = S.set;
  $('#mbox').innerHTML = `<h2 style="margin-top:0">مرحباً بك في لوحة تحكم الصيدلية</h2><p class="mut">أدخل بيانات صيدليتك مرة واحدة — يمكنك تعديلها لاحقاً من الإعدادات.</p>
   <div class="form"><label>اسم الصيدلية<input id="wzName" value="${esc(s.pharmacy)}"></label><label>رقم التواصل<input id="wzPhone" value="${esc(s.phone)}"></label><label>مسار النسخة الاحتياطية لبرنامج الكاشير<input id="wzPath" value="${esc(s.backupPath)}"></label><label>كلمة مرور Firebird<input id="wzPass" type="password" value="${esc(s.password)}"></label></div>
   <div style="display:flex;gap:8px;margin-top:14px"><button class="pri" id="wzSave">حفظ والبدء</button><button id="wzPick">اختيار ملف النسخة…</button></div>`;
  $('#modal').classList.add('on');
}
function applyBrand() {
  const s = S.set, r = document.documentElement.style;
  NAVY = s.primary || '#1A2D5A'; SKY = s.accent || '#2EB6E8'; GOLD = s.gold || '#C9A227'; COLORS[0] = NAVY; COLORS[1] = SKY; COLORS[2] = GOLD;
  r.setProperty('--navy', NAVY); r.setProperty('--sky', SKY); r.setProperty('--gold', GOLD);
  $('.brand').innerHTML = `${s.logo ? `<img src="${esc(s.logo)}" style="max-height:46px;max-width:100%;border-radius:8px;background:#fff;padding:3px;margin-bottom:6px">` : ''}<b>${esc(s.pharmacy || 'لوحة تحكم الصيدلية')}</b><span>لوحة التحكم والتحليل</span>`;
  document.title = (s.pharmacy ? s.pharmacy + ' — ' : '') + 'لوحة تحكم الصيدلية';
}

/* ================= مؤشرات الأداء (KPIs) ================= */
Chart.register({ id: 'centerText', afterDraw(ch, a, o) { if (!o || !o.text) return; const { ctx, chartArea: c } = ch; ctx.save(); ctx.textAlign = 'center'; ctx.fillStyle = o.color || '#13203d'; ctx.font = '900 22px Cairo'; ctx.fillText(o.text, (c.left + c.right) / 2, c.bottom - 6); if (o.sub) { ctx.font = '600 12px Cairo'; ctx.fillStyle = '#5b6b86'; ctx.fillText(o.sub, (c.left + c.right) / 2, c.bottom + 12); } ctx.restore(); } });
function inRange(f, t, fn) { const a = S.from, b = S.to, ck = S.cache; S.from = f; S.to = t; S.cache = {}; try { return fn(); } finally { S.from = a; S.to = b; S.cache = ck; } }
const prevRange = () => { const len = days(S.from, S.to) + 1; return [addD(S.from, -len), addD(S.from, -1)]; };
const dayList = () => { const L = []; for (let d = S.from; d <= S.to; d = addD(d, 1)) L.push(d); return L; };
const fmtK = (t, v) => !fin(v) ? '—' : t === 'money' ? fm(v) + ' ر.س' : t === 'money2' ? f2(v) + ' ر.س' : t === 'pct' ? pc(v) : t === 'x' ? f2(v) + '×' : t === 'days' ? fm(v) + ' يوم' : t === 'int' ? fm(v) : f2(v);
const dayKey = d => pd(d).getDay();

function salesStats() {
  const c = C(), sh = c.sh.filter(h => h.tot > 0), D = S.D, P = Object.values(D.P);
  const units = sum(sh, h => sum(h.lines, l => l.q)), lines = sum(sh, h => h.lines.length), nd = days(S.from, S.to) + 1;
  const activeDays = new Set(sh.map(h => h.d)).size || 1, single = sh.filter(h => h.lines.length === 1).length;
  const sorted = [...c.items].sort((a, b) => b.netS - a.netS), n20 = Math.max(1, Math.ceil(sorted.length * .2));
  const top20 = sum(sorted.slice(0, n20), o => o.netS) / (sum(sorted, o => o.netS) || 1);
  const stocked = P.filter(p => p.st > 0).length, sold = c.items.filter(o => o.netQ > 0).length, stCost = sum(P, p => p.st > 0 ? p.st * p.cost : 0);
  const cogs = c.cost - c.retCost, ann = 365 / nd;
  const wk = sum(sh.filter(h => [4, 5].includes(dayKey(h.d))), h => h.tot);
  const hours = {}; for (const h of sh) if (h.h >= 0) hours[h.h] = (hours[h.h] || 0) + h.tot; const peak = Math.max(0, ...Object.values(hours));
  const taxable = sum(sh, h => sum(h.lines.filter(l => l.tax > 0), l => l.tot));
  const unitsSold = sum(c.items, o => o.netQ), stUnits = sum(P, p => Math.max(0, p.st));
  const allN = D.SH.filter(h => inP(h.d) && h.tot > 0).length, wN = D.SH.filter(h => inP(h.d) && h.w && h.tot > 0).length;
  const T = +S.set.monthlyTarget || 0, mDays = new Date(pd(S.to).getFullYear(), pd(S.to).getMonth() + 1, 0).getDate();
  return {
    c, n: sh.length, net: c.netSales, gp: c.profit, gpm: c.margin, atv: c.n ? c.sales / c.n : NaN, upt: c.n ? units / c.n : NaN, ipt: c.n ? lines / c.n : NaN, asp: units ? c.sales / units : NaN,
    perDay: c.netSales / activeDays, invPerDay: sh.length / activeDays, retRate: c.sales ? c.ret / c.sales : NaN, retCnt: c.n ? c.rn / c.n : NaN, disRate: (c.sales + c.dis) ? c.dis / (c.sales + c.dis) : NaN,
    single: c.n ? single / c.n : NaN, cross: c.n ? 1 - single / c.n : NaN, pareto: top20, skuSold: sold, activeRatio: stocked ? sold / stocked : NaN,
    sellThrough: (unitsSold + stUnits) ? unitsSold / (unitsSold + stUnits) : NaN, turnover: stCost ? cogs * ann / stCost : NaN, gmroi: stCost ? c.profit * ann / stCost : NaN, dos: cogs ? stCost / (cogs / nd) : NaN,
    weekend: c.sales ? wk / c.sales : NaN, peakShare: c.sales ? peak / c.sales : NaN, taxShare: c.sales ? taxable / c.sales : NaN, profitInv: c.n ? c.profit / c.n : NaN,
    wShare: allN ? wN / allN : NaN, profitDay: c.profit / activeDays, target: T ? c.netSales / T : NaN, runRate: c.netSales / nd * mDays, nd, activeDays, stCost
  };
}
const SKPI = [
  ['grp', 'النتائج المالية'],
  { k: 'net', l: 'صافي المبيعات', t: 'money', d: 1, f: 'إجمالي المبيعات − المرتجعات (شامل الضريبة)', sp: 'net' },
  { k: 'gp', l: 'مجمل الربح', t: 'money', d: 1, f: '(المبيعات قبل الضريبة − التكلفة) − صافي ربح المرتجعات', sp: 'gp' },
  { k: 'gpm', l: 'هامش الربح الإجمالي GPM', t: 'pct', d: 1, tg: () => (+S.set.targetMargin || 25) / 100, f: 'مجمل الربح ÷ صافي المبيعات قبل الضريبة', sp: 'gpm' },
  { k: 'perDay', l: 'متوسط المبيعات اليومية', t: 'money', d: 1, f: 'صافي المبيعات ÷ أيام العمل الفعلية', sp: 'net' },
  { k: 'profitDay', l: 'متوسط الربح اليومي', t: 'money', d: 1, f: 'مجمل الربح ÷ أيام العمل الفعلية', sp: 'gp' },
  { k: 'target', l: 'تحقيق الهدف الشهري', t: 'pct', d: 1, tg: () => 1, f: 'صافي المبيعات ÷ الهدف الشهري (من الإعدادات)' },
  { k: 'runRate', l: 'المتوقع للشهر (Run-rate)', t: 'money', d: 1, f: 'متوسط اليوم × عدد أيام الشهر' },
  ['grp', 'العميل والفاتورة'],
  { k: 'n', l: 'عدد الفواتير', t: 'int', d: 1, f: 'فواتير بيع بقيمة موجبة', sp: 'n' },
  { k: 'invPerDay', l: 'فواتير يومياً', t: 'num', d: 1, f: 'عدد الفواتير ÷ أيام العمل', sp: 'n' },
  { k: 'atv', l: 'متوسط قيمة الفاتورة ATV', t: 'money2', d: 1, f: 'إجمالي المبيعات ÷ عدد الفواتير', sp: 'atv' },
  { k: 'upt', l: 'وحدات لكل فاتورة UPT', t: 'num', d: 1, tg: () => 2, f: 'عدد الوحدات المباعة ÷ عدد الفواتير — المستهدف المقترح 2 فأكثر', sp: 'upt' },
  { k: 'ipt', l: 'أصناف لكل فاتورة', t: 'num', d: 1, f: 'عدد سطور الأصناف ÷ عدد الفواتير' },
  { k: 'asp', l: 'متوسط سعر الوحدة ASP', t: 'money2', d: 1, f: 'إجمالي المبيعات ÷ الوحدات المباعة' },
  { k: 'profitInv', l: 'ربح الفاتورة', t: 'money2', d: 1, f: 'مجمل الربح ÷ عدد الفواتير' },
  { k: 'cross', l: 'نسبة البيع المكمّل', t: 'pct', d: 1, tg: () => .5, f: 'الفواتير التي تحتوي صنفين فأكثر ÷ كل الفواتير' },
  { k: 'single', l: 'فواتير بصنف واحد', t: 'pct', d: -1, tg: () => .5, f: 'فرصة البيع المكمّل — كلما قلّت أفضل' },
  ['grp', 'الجودة والخصومات'],
  { k: 'retRate', l: 'نسبة المرتجعات (قيمة)', t: 'pct', d: -1, tg: () => .02, f: 'قيمة المرتجعات ÷ إجمالي المبيعات — المرجع الشائع أقل من 2%', sp: 'ret' },
  { k: 'retCnt', l: 'نسبة المرتجعات (عدد)', t: 'pct', d: -1, tg: () => .02, f: 'عدد المرتجعات ÷ عدد الفواتير' },
  { k: 'disRate', l: 'نسبة الخصومات', t: 'pct', d: -1, tg: () => .03, f: 'الخصومات ÷ (المبيعات + الخصومات)' },
  ['grp', 'المنتجات والمخزون'],
  { k: 'skuSold', l: 'أصناف مباعة', t: 'int', d: 1, f: 'عدد الأصناف التي بيع منها في الفترة' },
  { k: 'activeRatio', l: 'نسبة الأصناف النشطة', t: 'pct', d: 1, tg: () => .4, f: 'الأصناف المباعة ÷ الأصناف التي لها رصيد' },
  { k: 'pareto', l: 'تركّز المبيعات (أعلى 20% أصناف)', t: 'pct', d: 0, f: 'حصة أعلى 20% من الأصناف من المبيعات — قاعدة باريتو 80/20' },
  { k: 'sellThrough', l: 'معدل التصريف Sell-through', t: 'pct', d: 1, f: 'الوحدات المباعة ÷ (المباعة + الرصيد الحالي)' },
  { k: 'turnover', l: 'دوران المخزون (سنوي)', t: 'x', d: 1, tg: () => 8, f: 'تكلفة المبيعات السنوية ÷ قيمة المخزون — مرجع الصيدليات 8–12 مرة' },
  { k: 'dos', l: 'أيام تغطية المبيعات', t: 'days', d: -1, tg: () => 45, f: 'قيمة المخزون ÷ تكلفة المبيعات اليومية' },
  { k: 'gmroi', l: 'العائد على المخزون GMROI', t: 'x', d: 1, tg: () => 3, f: 'مجمل الربح السنوي ÷ قيمة المخزون بالتكلفة — المرجع 3 فأكثر' },
  ['grp', 'التوقيت والمزيج'],
  { k: 'weekend', l: 'حصة الخميس والجمعة', t: 'pct', d: 0, f: 'مبيعات الخميس والجمعة ÷ كل المبيعات' },
  { k: 'peakShare', l: 'حصة ساعة الذروة', t: 'pct', d: 0, f: 'مبيعات أعلى ساعة ÷ كل المبيعات' },
  { k: 'taxShare', l: 'حصة الأصناف الخاضعة للضريبة', t: 'pct', d: 1, f: 'مبيعات أصناف عليها ضريبة (غالباً تجميل وعناية) ÷ كل المبيعات' },
  { k: 'wShare', l: 'نسبة فواتير وصفتي', t: 'pct', d: 0, f: 'فواتير وصفتي ÷ كل الفواتير (مفصولة عن المبيعات الحقيقية)' }
];
function dailySeries() {
  const L = dayList(), m = Object.fromEntries(L.map(d => [d, { net: 0, gp: 0, n: 0, s: 0, u: 0, r: 0, sx: 0 }]));
  for (const h of C().sh) { const o = m[h.d]; if (!o || h.tot <= 0) continue; o.net += h.tot; o.s += h.tot; o.sx += h.tot - h.tax; o.gp += h.tot - h.tax - h.cost; o.n++; o.u += sum(h.lines, l => l.q); }
  for (const h of C().rh) { const o = m[h.d]; if (!o) continue; o.net -= h.tot; o.r += h.tot; o.gp -= (h.tot - h.tax - h.cost); }
  return { L, net: L.map(d => m[d].net), gp: L.map(d => m[d].gp), n: L.map(d => m[d].n), atv: L.map(d => m[d].n ? m[d].s / m[d].n : null), upt: L.map(d => m[d].n ? m[d].u / m[d].n : null), ret: L.map(d => m[d].s ? m[d].r / m[d].s : null), gpm: L.map(d => m[d].sx ? m[d].gp / m[d].sx : null) };
}
function kpiStatus(def, v) {
  if (!def.tg || !fin(v)) return '';
  const tg = def.tg(); if (!fin(tg)) return '';
  if (def.d >= 0) return v >= tg ? 'ok' : v >= tg * .9 ? 'warn' : 'bad';
  return v <= tg ? 'ok' : v <= tg * 1.1 ? 'warn' : 'bad';
}
function kpiGrid(defs, cur, prev, pref) {
  let h = '', grp = '';
  for (const d of defs) {
    if (Array.isArray(d)) { if (grp) h += '</div>'; h += `<h3 class="kgrp">${d[1]}</h3><div class="kpis kx">`; grp = d[1]; continue; }
    const v = cur[d.k], pv = prev ? prev[d.k] : NaN, st = kpiStatus(d, v);
    const ch = fin(v) && fin(pv) && pv ? (v - pv) / Math.abs(pv) : NaN, good = d.d === 0 ? null : (ch >= 0) === (d.d > 0);
    h += `<div class="kpi k-${st}" title="${esc(d.f)}"><span>${d.l}</span><b>${fmtK(d.t, v)}</b>
      <i>${fin(ch) ? `<span class="${good === null ? 'mut' : good ? 'up' : 'down'}">${ch >= 0 ? '▲' : '▼'} ${Math.abs(ch * 100).toFixed(1)}%</span> <span class="mut">عن السابقة (${fmtK(d.t, pv)})</span>` : '<span class="mut">—</span>'}</i>
      ${d.tg ? `<i class="mut small">المستهدف: ${fmtK(d.t, d.tg())}</i>` : ''}${d.sp ? `<div class="spark"><canvas id="${pref}${d.k}"></canvas></div>` : ''}</div>`;
  }
  return h + '</div>';
}
function sparks(defs, ser, pref) { for (const d of defs) if (!Array.isArray(d) && d.sp && ser[d.sp]) { const el = document.getElementById(pref + d.k); if (!el) continue; chart(pref + d.k, 'line', { labels: ser.L, datasets: [{ data: ser[d.sp], borderColor: SKY, backgroundColor: 'rgba(46,182,232,.12)', fill: true, borderWidth: 1.6, pointRadius: 0, tension: .35, spanGaps: true }] }, { plugins: { legend: { display: false }, tooltip: { enabled: false } }, scales: { x: { display: false }, y: { display: false } }, animation: false }); } }
function gauge(id, val, max, label, good, fmt) {
  const v = Math.max(0, Math.min(max, fin(val) ? val : 0)), col = good === 'ok' ? '#12805a' : good === 'warn' ? '#e67e22' : good === 'bad' ? '#c0392b' : SKY;
  chart(id, 'doughnut', { labels: [label, ''], datasets: [{ data: [v, max - v], backgroundColor: [col, '#e8eef6'], borderWidth: 0 }] }, { rotation: -90, circumference: 180, cutout: '72%', plugins: { legend: { display: false }, tooltip: { enabled: false }, centerText: { text: fmt(val), sub: label, color: col } }, layout: { padding: { bottom: 22 } } });
}
function kpiSheet(title, defs, cur, prev) {
  const rows = defs.filter(d => !Array.isArray(d)).map(d => { const v = cur[d.k], pv = prev ? prev[d.k] : NaN, st = kpiStatus(d, v); return [d.l, fin(v) ? +(+v).toFixed(4) : null, fin(pv) ? +(+pv).toFixed(4) : null, fin(v) && fin(pv) && pv ? (v - pv) / Math.abs(pv) : null, d.tg ? d.tg() : null, st === 'ok' ? 'محقق' : st === 'warn' ? 'قريب' : st === 'bad' ? 'غير محقق' : '', d.f]; });
  return { name: title, title, subtitle: periodText(), columns: [{ h: 'المؤشر', t: 'text', w: 34 }, { h: 'القيمة', t: 'num', w: 16 }, { h: 'الفترة السابقة', t: 'num', w: 16 }, { h: 'التغير', t: 'pct' }, { h: 'المستهدف', t: 'num' }, { h: 'الحالة', t: 'text' }, { h: 'طريقة الحساب', t: 'text', w: 60 }], rows };
}

PAGES.salesKpi = {
  html() {
    const cur = salesStats(), [pf, pt] = prevRange(), prev = inRange(pf, pt, salesStats); S._sk = { cur, prev };
    const st = d => kpiStatus(SKPI.find(x => x.k === d), cur[d]);
    return `<div class="note" style="margin:0 0 12px">مقارنة بالفترة السابقة المماثلة (${pf} إلى ${pt}) — ${MODE_N[S.mode]}. مرّر المؤشر على أي بطاقة لرؤية طريقة حسابه. المستهدفات مراجع تقريبية شائعة في تجزئة الصيدليات ويمكن تعديل هدف الهامش والمبيعات من الإعدادات.</div>
    <div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="sm" id="kpiXs">تصدير المؤشرات Excel</button></div>
    <div class="grid g4">${card('تحقيق الهدف الشهري', cv('gTg', 'short'))}${card('هامش الربح مقابل المستهدف', cv('gGm', 'short'))}${card('البيع المكمّل (فواتير 2+ صنف)', cv('gCr', 'short'))}${card('نسبة المرتجعات', cv('gRt', 'short'))}</div>
    ${kpiGrid(SKPI, cur, prev, 'skS_')}
    <div class="grid g2">${card('اتجاه المبيعات اليومية + المتوسط المتحرك 7 أيام + الفترة السابقة', cv('kTrend', 'tall'))}${card('شلال الربح: من إجمالي المبيعات إلى مجمل الربح', cv('kWf', 'tall'))}</div>
    <div class="grid g2">${card('منحنى باريتو للأصناف (80/20)', cv('kPar', 'tall'))}${card('مصفوفة الأقسام: المبيعات × الهامش (حجم الفقاعة = عدد الأصناف)', cv('kBub', 'tall'))}</div>
    <div class="grid g2">${card('مصفوفة الأصناف (BCG): سرعة البيع × الهامش', cv('kBcg', 'tall'))}${card('بصمة أيام الأسبوع (رادار)', cv('kRad', 'tall'))}</div>
    <div class="grid g2">${card('توزيع قيمة الفواتير', cv('kHist'))}${card('توزيع المبيعات على ساعات اليوم', cv('kPol'))}</div>
    <div class="grid g2">${card('مزيج الأقسام يومياً', cv('kMix', 'tall'))}${card('مقارنة الموظفين: متوسط الفاتورة والوحدات لكل فاتورة', cv('kEmp', 'tall'))}</div>`;
  },
  after() {
    const { cur, prev } = S._sk, ser = dailySeries(), c = cur.c;
    sparks(SKPI, ser, 'skS_');
    const st = k => kpiStatus(SKPI.find(x => x.k === k), cur[k]);
    gauge('gTg', cur.target, 1.2, S.set.monthlyTarget ? 'من ' + fm(+S.set.monthlyTarget) : 'حدد الهدف في الإعدادات', st('target'), pc);
    gauge('gGm', cur.gpm, .6, 'المستهدف ' + pc((+S.set.targetMargin || 25) / 100), st('gpm'), pc);
    gauge('gCr', cur.cross, 1, 'المستهدف 50%', st('cross'), pc);
    gauge('gRt', cur.retRate, .1, 'المرجع أقل من 2%', st('retRate'), pc);
    // الاتجاه
    const ma = ser.net.map((_, i) => { const a = ser.net.slice(Math.max(0, i - 6), i + 1); return sum(a) / a.length; });
    const [pf, pt] = prevRange(), pser = inRange(pf, pt, dailySeries);
    chart('kTrend', 'line', { labels: ser.L.map(d => d.slice(5)), datasets: [{ label: 'صافي المبيعات', data: ser.net, borderColor: NAVY, backgroundColor: 'rgba(26,45,90,.08)', fill: true, tension: .3, pointRadius: 2 }, { label: 'متوسط متحرك 7 أيام', data: ma, borderColor: GOLD, borderWidth: 3, pointRadius: 0, tension: .4 }, { label: 'الفترة السابقة', data: pser.net, borderColor: '#9aa8bf', borderDash: [6, 4], pointRadius: 0, tension: .3 }] });
    // الشلال
    const gross = c.sales + c.dis, steps = [['المبيعات قبل الخصم', gross, 't'], ['الخصومات', -c.dis], ['المرتجعات', -c.ret], ['الضريبة', -(c.tax - c.retTax)], ['تكلفة البضاعة', -(c.cost - c.retCost)], ['مجمل الربح', c.profit, 't']];
    let run = 0; const wf = steps.map(([l, v, t]) => { if (t) { run = v; return [0, v]; } const a = run; run += v; return [run, a]; });
    chart('kWf', 'bar', { labels: steps.map(x => x[0]), datasets: [{ label: 'ر.س', data: wf, backgroundColor: steps.map(x => x[2] ? NAVY : x[1] < 0 ? '#e07a6e' : '#12805a'), borderRadius: 4, minBarLength: 3 }] }, { scales: { x: { ticks: { autoSkip: false, font: { size: 11 } } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => ` ${fm(Math.abs(steps[x.dataIndex][1]))} ر.س` } } } });
    // باريتو
    const it = [...c.items].filter(o => o.netS > 0).sort((a, b) => b.netS - a.netS), T = sum(it, o => o.netS) || 1, top = it.slice(0, 40); let cum = 0;
    chart('kPar', 'bar', { labels: top.map(o => short(o.p.name, 18)), datasets: [{ label: 'المبيعات', data: top.map(o => o.netS), backgroundColor: SKY, borderRadius: 3, order: 2 }, { type: 'line', label: 'النسبة التراكمية %', data: top.map(o => +((cum += o.netS) / T * 100).toFixed(1)), borderColor: NAVY, yAxisID: 'y1', pointRadius: 0, tension: .2, order: 1 }] }, { scales: { x: { ticks: { display: false } }, y1: { position: 'left', min: 0, max: 100, grid: { display: false }, ticks: { callback: v => v + '%' } } } });
    // فقاعات الأقسام
    const g = RPT.groups().rows, mx = Math.max(...g.map(r => r.n), 1);
    chart('kBub', 'bubble', { datasets: g.map((r, i) => ({ label: r.g, data: [{ x: r.s, y: +(r.mg * 100).toFixed(1), r: 6 + 24 * Math.sqrt(r.n / mx) }], backgroundColor: COLORS[i % COLORS.length] + 'bb' })) }, { scales: { x: { title: { display: true, text: 'صافي المبيعات' }, ticks: { callback: v => fm(v) } }, y: { title: { display: true, text: 'الهامش %' } } }, plugins: { tooltip: { callbacks: { label: x => ` ${x.dataset.label}: ${fm(x.raw.x)} ر.س — هامش ${x.raw.y}%` } } } });
    // BCG
    const P = c.items.filter(o => o.netS > 0 && o.netQ > 0 && fin(o.margin)).slice(0, 250), avgV = sum(P, o => o.netQ) / (P.length || 1), TM = (+S.set.targetMargin || 25);
    const q = o => o.netQ >= avgV ? (o.margin * 100 >= TM ? 0 : 1) : (o.margin * 100 >= TM ? 2 : 3), QN2 = ['نجوم', 'مطلوب بهامش ضعيف', 'ربحي قليل البيع', 'ضعيف'], QC = [GOLD, SKY, '#6b46c1', '#c0392b'];
    chart('kBcg', 'scatter', { datasets: [0, 1, 2, 3].map(k => ({ label: QN2[k], data: P.filter(o => q(o) === k).map(o => ({ x: o.netQ, y: +(o.margin * 100).toFixed(1), n: o.p.name })), backgroundColor: QC[k] + 'cc', pointRadius: 4 })) }, { scales: { x: { type: 'logarithmic', title: { display: true, text: 'الكمية المباعة (لوغاريتمي)' }, ticks: { autoSkip: false, callback: v => [1, 2, 5, 10, 20, 50, 100, 200, 500, 1000, 2000].includes(v) ? fm(v) : '' } }, y: { beginAtZero: false, title: { display: true, text: 'الهامش %' } } }, plugins: { tooltip: { callbacks: { label: x => ` ${x.raw.n}: ${fm(x.raw.x)} وحدة — ${x.raw.y}%` } } } });
    // رادار الأيام
    const o7 = [6, 0, 1, 2, 3, 4, 5], ws = Array(7).fill(0), wn = Array(7).fill(0), wd = Array.from({ length: 7 }, () => new Set());
    for (const h of c.sh) { const k = dayKey(h.d); ws[k] += h.tot; wn[k]++; wd[k].add(h.d); }
    const avgS = o7.map(k => wd[k].size ? ws[k] / wd[k].size : 0), avgN = o7.map(k => wd[k].size ? wn[k] / wd[k].size : 0), mS = Math.max(...avgS, 1), mN = Math.max(...avgN, 1);
    chart('kRad', 'radar', { labels: o7.map(k => WD[k]), datasets: [{ label: 'متوسط المبيعات (نسبة من الأعلى)', data: avgS.map(v => +(v / mS * 100).toFixed(0)), borderColor: NAVY, backgroundColor: 'rgba(26,45,90,.15)' }, { label: 'متوسط الفواتير (نسبة من الأعلى)', data: avgN.map(v => +(v / mN * 100).toFixed(0)), borderColor: GOLD, backgroundColor: 'rgba(201,162,39,.15)' }] }, { scales: { r: { beginAtZero: true, max: 100, ticks: { display: false } } } });
    // توزيع الفواتير
    const B = [0, 10, 20, 30, 50, 75, 100, 150, 200, 300, 500, 1e9], BL = ['<10', '10–20', '20–30', '30–50', '50–75', '75–100', '100–150', '150–200', '200–300', '300–500', '500+'], hc = Array(11).fill(0);
    for (const h of c.sh) if (h.tot > 0) for (let i = 0; i < 11; i++) if (h.tot >= B[i] && h.tot < B[i + 1]) { hc[i]++; break; }
    chart('kHist', 'bar', { labels: BL, datasets: [{ label: 'عدد الفواتير', data: hc, backgroundColor: BL.map((_, i) => i < 3 ? '#e07a6e' : i < 6 ? SKY : NAVY), borderRadius: 4 }] }, { plugins: { legend: { display: false } } });
    // الساعات
    const hs = Array(24).fill(0); for (const h of c.sh) if (h.h >= 0) hs[h.h] += h.tot; const hrs = [...Array(24).keys()].filter(i => hs[i] > 0);
    chart('kPol', 'polarArea', { labels: hrs.map(i => i + ':00'), datasets: [{ data: hrs.map(i => hs[i]), backgroundColor: hrs.map((_, i) => `hsla(${200 + i * 8},70%,${45 + (i % 3) * 8}%,.75)`) }] }, { plugins: { legend: { display: false } }, scales: { r: { ticks: { display: false } } } });
    // المزيج اليومي
    const gs = RPT.groups().rows.slice(0, 5).map(r => r.g), mix = {}; for (const h of c.sh) for (const l of h.lines) { const p = S.D.P[l.p]; const gg = p && gs.includes(p.gname) ? p.gname : 'أخرى'; ((mix[gg] ||= {})[h.d] = (mix[gg][h.d] || 0) + l.tot); }
    chart('kMix', 'bar', { labels: ser.L.map(d => d.slice(5)), datasets: [...gs, 'أخرى'].map((gg, i) => ({ label: gg, data: ser.L.map(d => (mix[gg] || {})[d] || 0), backgroundColor: COLORS[i % COLORS.length] })) }, { scales: { x: { stacked: true }, y: { stacked: true } } });
    // الموظفون
    const em = {}; for (const h of c.sh) { if (h.tot <= 0) continue; const o = em[h.u] || (em[h.u] = { n: 0, s: 0, u: 0 }); o.n++; o.s += h.tot; o.u += sum(h.lines, l => l.q); }
    const E = Object.entries(em).sort((a, b) => b[1].s - a[1].s);
    chart('kEmp', 'bar', { labels: E.map(e => e[0]), datasets: [{ label: 'متوسط الفاتورة ATV', data: E.map(e => e[1].s / e[1].n), backgroundColor: NAVY, borderRadius: 4 }, { label: 'وحدات/فاتورة UPT', data: E.map(e => e[1].u / e[1].n), backgroundColor: GOLD, borderRadius: 4, yAxisID: 'y1' }] }, { scales: { y1: { position: 'left', grid: { display: false }, beginAtZero: true } } });
  }
};

function purStats() {
  const c = C(), ph = c.ph, D = S.D, P = Object.values(D.P), nd = days(S.from, S.to) + 1, ann = 365 / nd;
  const lines = sum(ph, h => h.lines.length), paidU = sum(ph, h => sum(h.lines, l => l.q)), bonusU = sum(ph, h => sum(h.lines, l => l.b));
  const sups = {}; for (const h of ph) sups[h.sup] = (sups[h.sup] || 0) + h.net;
  const supV = Object.values(sups).sort((a, b) => b - a), tot = sum(supV) || 1, hhi = sum(supV, v => (v / tot * 100) ** 2);
  const cogsAll = sum(D.SH.filter(h => inP(h.d)), h => h.cost) - sum(D.RH.filter(h => inP(h.d)), h => h.cost);
  const stCost = sum(P, p => p.st > 0 ? p.st * p.cost : 0), demand = P.filter(p => p.vel > 0), out = demand.filter(p => p.flags.includes('out')).length;
  const dead = sum(P.filter(p => p.flags.includes('dead')), p => p.st * p.cost), over = sum(P.filter(p => p.vel > 0 && p.cover > 90), p => (p.st - p.vel * 90) * p.cost);
  const exp90 = sum(D.B.filter(b => b.q > 0 && b.dl !== null && b.dl <= 90), b => b.val);
  const pi = RPT.purItems().rows, ch = pi.filter(r => fin(r.chg) && fin(r.prevU)), ppv = sum(ch, r => (r.lastU - r.prevU) * r.q) / (sum(ch, r => r.prevU * r.q) || 1);
  const cov = +S.set.coverDays || 30, lead = +S.set.leadDays || 7, reorderV = sum(demand, p => Math.max(0, Math.ceil(p.vel * (cov + lead) - Math.max(0, p.st))) * p.cost);
  const bySup = {}; for (const h of ph) (bySup[h.sup] ||= []).push(h.d); const gaps = []; for (const k in bySup) { const d = [...new Set(bySup[k])].sort(); for (let i = 1; i < d.length; i++) gaps.push(days(d[i - 1], d[i])); }
  const effDisc = (c.purGross) ? 1 - c.purNet / c.purGross : NaN;
  return {
    c, n: ph.length, net: c.purNet, tot: c.pur, avgPO: ph.length ? c.pur / ph.length : NaN, lpo: ph.length ? lines / ph.length : NaN, sups: Object.keys(sups).length,
    disc: c.purGross ? c.purDis / c.purGross : NaN, effDisc, bonus: paidU ? bonusU / paidU : NaN, bonusU, p2s: cogsAll ? c.purNet / cogsAll : NaN,
    turnover: stCost ? cogsAll * ann / stCost : NaN, dio: cogsAll ? stCost / (cogsAll / nd) : NaN, stock: stCost, outRate: demand.length ? out / demand.length : NaN,
    deadPct: stCost ? dead / stCost : NaN, overPct: stCost ? over / stCost : NaN, expPct: stCost ? exp90 / stCost : NaN, topSup: supV.length ? supV[0] / tot : NaN, hhi, ppv,
    up: ch.filter(r => r.chg > .001).length, retRate: c.pur ? c.pret / c.pur : NaN, vat: c.purTax - c.pretTax, reorderV, gap: gaps.length ? sum(gaps) / gaps.length : NaN, perDay: c.pur / nd, cogs: cogsAll
  };
}
const PKPI = [
  ['grp', 'حجم المشتريات'],
  { k: 'tot', l: 'إجمالي المشتريات', t: 'money', d: 0, f: 'مجموع فواتير الشراء شامل الضريبة', sp: 'tot' },
  { k: 'net', l: 'صافي المشتريات قبل الضريبة', t: 'money', d: 0, f: 'قيمة الشراء بعد الخصم وقبل الضريبة', sp: 'net' },
  { k: 'perDay', l: 'متوسط المشتريات اليومية', t: 'money', d: 0, f: 'إجمالي المشتريات ÷ أيام الفترة' },
  { k: 'n', l: 'عدد فواتير الشراء', t: 'int', d: 0, f: 'عدد فواتير المشتريات' },
  { k: 'avgPO', l: 'متوسط قيمة فاتورة الشراء', t: 'money', d: 0, f: 'إجمالي المشتريات ÷ عدد الفواتير' },
  { k: 'lpo', l: 'أصناف لكل فاتورة شراء', t: 'num', d: 0, f: 'سطور الأصناف ÷ عدد الفواتير' },
  { k: 'p2s', l: 'نسبة المشتريات إلى تكلفة المبيعات', t: 'x', d: -1, tg: () => 1.1, f: 'صافي المشتريات ÷ تكلفة كل الخروج (حقيقي + وصفتي). أكبر من 1 = المخزون يتضخم' },
  ['grp', 'التكلفة والموردون'],
  { k: 'disc', l: 'متوسط خصم الموردين', t: 'pct', d: 1, f: 'الخصم ÷ القيمة بسعر البيع' },
  { k: 'effDisc', l: 'الخصم الفعلي من سعر البيع', t: 'pct', d: 1, f: '1 − (صافي الشراء ÷ القيمة بسعر البيع)' },
  { k: 'bonus', l: 'نسبة البونص', t: 'pct', d: 1, f: 'وحدات البونص ÷ الوحدات المدفوعة' },
  { k: 'ppv', l: 'تغير أسعار الشراء PPV', t: 'pct', d: -1, tg: () => 0, f: 'متوسط تغير تكلفة الوحدة (آخر شراء مقابل السابق) مرجّحاً بالكمية' },
  { k: 'up', l: 'أصناف ارتفعت تكلفتها', t: 'int', d: -1, f: 'عدد الأصناف التي ارتفعت آخر تكلفة لها' },
  { k: 'sups', l: 'عدد الموردين النشطين', t: 'int', d: 0, f: 'موردون لهم فواتير في الفترة' },
  { k: 'topSup', l: 'حصة أكبر مورد', t: 'pct', d: -1, tg: () => .4, f: 'مشتريات أكبر مورد ÷ كل المشتريات — الاعتماد الزائد على مورد واحد خطر' },
  { k: 'hhi', l: 'مؤشر تركّز الموردين HHI', t: 'int', d: -1, tg: () => 2500, f: 'مجموع مربعات الحصص — أقل من 1500 متنوع، فوق 2500 مركّز' },
  { k: 'gap', l: 'متوسط الأيام بين طلبيات المورد', t: 'days', d: 0, f: 'متوسط الفاصل بين فواتير نفس المورد' },
  { k: 'retRate', l: 'نسبة مردود المشتريات', t: 'pct', d: -1, tg: () => .02, f: 'مردود المشتريات ÷ إجمالي المشتريات' },
  { k: 'vat', l: 'ضريبة المدخلات الصافية', t: 'money', d: 0, f: 'ضريبة المشتريات − ضريبة مردود المشتريات' },
  ['grp', 'صحة المخزون'],
  { k: 'stock', l: 'قيمة المخزون بالتكلفة', t: 'money', d: 0, f: 'الرصيد الحالي × متوسط التكلفة' },
  { k: 'turnover', l: 'دوران المخزون (سنوي)', t: 'x', d: 1, tg: () => 8, f: 'تكلفة الخروج السنوية ÷ قيمة المخزون — مرجع الصيدليات 8–12 مرة' },
  { k: 'dio', l: 'أيام بقاء المخزون DIO', t: 'days', d: -1, tg: () => 45, f: 'قيمة المخزون ÷ تكلفة الخروج اليومية' },
  { k: 'outRate', l: 'معدل النفاد Stock-out', t: 'pct', d: -1, tg: () => .05, f: 'أصناف نافدة لها طلب ÷ الأصناف التي لها طلب — المرجع أقل من 5%' },
  { k: 'deadPct', l: 'نسبة المخزون الراكد', t: 'pct', d: -1, tg: () => .1, f: 'قيمة الراكد ÷ قيمة المخزون — المرجع أقل من 10%' },
  { k: 'overPct', l: 'نسبة المخزون الزائد (فوق 90 يوم)', t: 'pct', d: -1, tg: () => .1, f: 'قيمة ما يزيد عن حاجة 90 يوماً ÷ قيمة المخزون' },
  { k: 'expPct', l: 'مخزون ينتهي خلال 90 يوم', t: 'pct', d: -1, tg: () => .01, f: 'قيمة التشغيلات القريبة من الانتهاء ÷ قيمة المخزون' },
  { k: 'reorderV', l: 'قيمة الطلبيات المطلوبة الآن', t: 'money', d: 0, f: 'تكلفة كميات الطلب المقترحة لتغطية ' + (S.set.coverDays || 30) + ' يوماً' }
];
function purSeries() { const L = dayList(), m = Object.fromEntries(L.map(d => [d, { tot: 0, net: 0, cogs: 0 }])); for (const h of C().ph) if (m[h.d]) { m[h.d].tot += h.tot; m[h.d].net += h.net; } for (const h of S.D.SH) if (m[h.d]) m[h.d].cogs += h.cost; for (const h of S.D.RH) if (m[h.d]) m[h.d].cogs -= h.cost; return { L, tot: L.map(d => m[d].tot), net: L.map(d => m[d].net), cogs: L.map(d => m[d].cogs) }; }
PAGES.purKpi = {
  html() {
    const cur = purStats(), [pf, pt] = prevRange(), prev = inRange(pf, pt, purStats); S._pk = { cur, prev };
    return `<div class="note" style="margin:0 0 12px">مقارنة بالفترة السابقة المماثلة (${pf} إلى ${pt}). مؤشرات صحة المخزون محسوبة على الرصيد الحالي. مرّر المؤشر على أي بطاقة لرؤية طريقة حسابه.</div>
    <div style="display:flex;justify-content:flex-end;margin-bottom:8px"><button class="sm" id="kpiXp">تصدير المؤشرات Excel</button></div>
    <div class="grid g4">${card('معدل النفاد', cv('gOut', 'short'))}${card('نسبة المخزون الراكد', cv('gDead', 'short'))}${card('متوسط خصم الموردين', cv('gDisc', 'short'))}${card('المشتريات ÷ تكلفة المبيعات', cv('gP2s', 'short'))}</div>
    ${kpiGrid(PKPI, cur, prev, 'pkS_')}
    <div class="grid g2">${card('المشتريات مقابل تكلفة الخروج (تراكمي) — هل المخزون يتضخم؟', cv('pTrend', 'tall'))}${card('شلال الشراء: من سعر البيع إلى صافي التكلفة', cv('pWf', 'tall'))}</div>
    <div class="grid g2">${card('باريتو الموردين', cv('pPar', 'tall'))}${card('الموردون: الحجم × الخصم (حجم الفقاعة = عدد الفواتير)', cv('pBub', 'tall'))}</div>
    <div class="grid g2">${card('حصة القسم من المشتريات مقابل حصته من المبيعات', cv('pMix', 'tall'))}${card('صحة المخزون حسب القسم (بالتكلفة)', cv('pHealth', 'tall'))}</div>
    <div class="grid g2">${card('توزيع تغير تكلفة الشراء', cv('pCost'))}${card('أيام بقاء المخزون DIO حسب القسم', cv('pDio'))}</div>`;
  },
  after() {
    const { cur } = S._pk, ser = purSeries(), c = cur.c;
    sparks(PKPI, ser, 'pkS_');
    const st = k => kpiStatus(PKPI.find(x => x.k === k), cur[k]);
    gauge('gOut', cur.outRate, .3, 'المرجع أقل من 5%', st('outRate'), pc);
    gauge('gDead', cur.deadPct, 1, 'المرجع أقل من 10%', st('deadPct'), pc);
    gauge('gDisc', cur.disc, .6, 'من سعر البيع', '', pc);
    gauge('gP2s', cur.p2s, 3, 'الأمثل حوالي 1', st('p2s'), v => fin(v) ? f2(v) + '×' : '—');
    let a = 0, b = 0;
    chart('pTrend', 'line', { labels: ser.L.map(d => d.slice(5)), datasets: [{ label: 'المشتريات الصافية (تراكمي)', data: ser.net.map(v => (a += v)), borderColor: GOLD, backgroundColor: 'rgba(201,162,39,.12)', fill: true, tension: .25, pointRadius: 0 }, { label: 'تكلفة الخروج من المخزون (تراكمي)', data: ser.cogs.map(v => (b += v)), borderColor: NAVY, tension: .25, pointRadius: 0, borderWidth: 3 }] });
    const steps = [['القيمة بسعر البيع', c.purGross, 't'], ['خصم الموردين', -c.purDis], ['الصافي قبل الضريبة', c.purNet, 't'], ['ضريبة المدخلات', c.purTax], ['الإجمالي', c.pur, 't'], ['مردود المشتريات', -c.pret], ['صافي بعد المردود', c.pur - c.pret, 't']];
    let run = 0; const wf = steps.map(([l, v, t]) => { if (t) { run = v; return [0, v]; } const s0 = run; run += v; return [Math.min(s0, run), Math.max(s0, run)]; });
    chart('pWf', 'bar', { labels: steps.map(x => x[0]), datasets: [{ data: wf, backgroundColor: steps.map(x => x[2] ? NAVY : x[1] < 0 ? '#12805a' : '#e07a6e'), borderRadius: 4, minBarLength: 3 }] }, { scales: { x: { ticks: { autoSkip: false, font: { size: 11 } } } }, plugins: { legend: { display: false }, tooltip: { callbacks: { label: x => ` ${fm(Math.abs(steps[x.dataIndex][1]))} ر.س` } } } });
    const sup = RPT.purSup().rows.filter(r => r.tot > 0), T = sum(sup, r => r.tot) || 1; let cum = 0;
    chart('pPar', 'bar', { labels: sup.map(r => short(r.s, 22)), datasets: [{ label: 'المشتريات', data: sup.map(r => r.tot), backgroundColor: NAVY, borderRadius: 4, order: 2 }, { type: 'line', label: 'النسبة التراكمية %', data: sup.map(r => +((cum += r.tot) / T * 100).toFixed(1)), borderColor: GOLD, yAxisID: 'y1', order: 1, tension: .2 }] }, { scales: { y1: { position: 'left', min: 0, max: 100, grid: { display: false }, ticks: { callback: v => v + '%' } } } });
    chart('pBub', 'bubble', { datasets: sup.map((r, i) => ({ label: r.s, data: [{ x: r.tot, y: r.gross ? +(r.dis / r.gross * 100).toFixed(1) : 0, r: 6 + Math.min(26, r.n * 2.5) }], backgroundColor: COLORS[i % COLORS.length] + 'bb' })) }, { plugins: { legend: { display: sup.length <= 10 } }, scales: { x: { title: { display: true, text: 'إجمالي المشتريات' }, ticks: { callback: v => fm(v) } }, y: { title: { display: true, text: 'متوسط الخصم %' } } } });
    const gp = {}, gs = {}; for (const h of c.ph) for (const l of h.lines) { const p = S.D.P[l.p]; if (p) gp[p.gname] = (gp[p.gname] || 0) + l.net; } for (const h of S.D.SH) if (inP(h.d) && !h.w) for (const l of h.lines) { const p = S.D.P[l.p]; if (p) gs[p.gname] = (gs[p.gname] || 0) + l.tot; }
    const G = [...new Set([...Object.keys(gp), ...Object.keys(gs)])], tp = sum(Object.values(gp)) || 1, ts = sum(Object.values(gs)) || 1;
    chart('pMix', 'bar', { labels: G, datasets: [{ label: 'حصة المشتريات %', data: G.map(g => +((gp[g] || 0) / tp * 100).toFixed(1)), backgroundColor: GOLD, borderRadius: 4 }, { label: 'حصة المبيعات الحقيقية %', data: G.map(g => +((gs[g] || 0) / ts * 100).toFixed(1)), backgroundColor: NAVY, borderRadius: 4 }] });
    const H = {}, cat = (p) => p.flags.includes('dead') ? 'راكد' : (p.nextExp && days(TODAY, p.nextExp) <= 90) ? 'قرب انتهاء' : (p.vel > 0 && p.cover > 90) ? 'زائد' : 'سليم';
    for (const p of Object.values(S.D.P)) if (p.st > 0) { const o = H[p.gname] || (H[p.gname] = { 'سليم': 0, 'زائد': 0, 'قرب انتهاء': 0, 'راكد': 0 }); o[cat(p)] += p.st * p.cost; }
    const HG = Object.keys(H), HC = { 'سليم': '#12805a', 'زائد': '#e67e22', 'قرب انتهاء': '#c0392b', 'راكد': '#a86b00' };
    chart('pHealth', 'bar', { labels: HG, datasets: Object.keys(HC).map(k => ({ label: k, data: HG.map(g => H[g][k]), backgroundColor: HC[k] })) }, { indexAxis: 'y', scales: { x: { stacked: true }, y: { stacked: true } } });
    const pi = RPT.purItems().rows.filter(r => fin(r.chg)), CB = [-1, -.1, -.05, -.001, .001, .05, .1, 9], CL = ['انخفاض +10%', '5–10% انخفاض', 'انخفاض حتى 5%', 'ثابت', 'ارتفاع حتى 5%', '5–10% ارتفاع', 'ارتفاع +10%'], cc = Array(7).fill(0);
    for (const r of pi) for (let i = 0; i < 7; i++) if (r.chg >= CB[i] && r.chg < CB[i + 1]) { cc[i]++; break; }
    chart('pCost', 'bar', { labels: CL, datasets: [{ label: 'عدد الأصناف', data: cc, backgroundColor: ['#12805a', '#27ae60', '#7dcea0', '#9aa8bf', '#f0b27a', '#e67e22', '#c0392b'], borderRadius: 4 }] }, { plugins: { legend: { display: false } } });
    const nd = days(S.from, S.to) + 1, dc = {}, dv = {}; for (const p of Object.values(S.D.P)) if (p.st > 0) dv[p.gname] = (dv[p.gname] || 0) + p.st * p.cost; for (const h of S.D.SH) if (inP(h.d)) for (const l of h.lines) { const p = S.D.P[l.p]; if (p) dc[p.gname] = (dc[p.gname] || 0) + l.cost; }
    const DG = Object.keys(dv).filter(g => dc[g]); chart('pDio', 'bar', { labels: DG, datasets: [{ label: 'أيام', data: DG.map(g => Math.round(dv[g] / (dc[g] / nd))), backgroundColor: DG.map(g => dv[g] / (dc[g] / nd) > 90 ? '#c0392b' : dv[g] / (dc[g] / nd) > 45 ? '#e67e22' : '#12805a'), borderRadius: 4 }] }, { plugins: { legend: { display: false } } });
  }
};

/* ================= التصدير الشامل ================= */
function exportAll() {
  const sheets = [];
  const c = C();
  sheets.push({ name: 'الملخص', title: 'ملخص الأداء', subtitle: periodText(), columns: [{ h: 'البند', t: 'text', w: 40 }, { h: 'القيمة', t: 'money', w: 22 }], rows: [['إجمالي المبيعات', c.sales], ['المرتجعات', c.ret], ['صافي المبيعات', c.netSales], ['ضريبة المبيعات', c.tax], ['التكلفة', c.cost], ['مجمل الربح', c.profit], ['الهامش %', c.margin], ['عدد الفواتير', c.n], ['متوسط الفاتورة', c.basket], ['المشتريات', c.pur], ['خصم الموردين', c.purDis], ['ضريبة المشتريات', c.purTax], ['مردود المشتريات', c.pret], ['قيمة المخزون بالتكلفة', sum(Object.values(S.D.P), p => p.st > 0 ? p.st * p.cost : 0)]] });
  for (const k of ['salesDaily', 'salesInv', 'salesItems', 'groups', 'employees', 'retInv', 'retItems', 'wasfaty', 'purInv', 'purSup', 'purItems', 'pretInv', 'pretItems']) { const T = RPT[k](); sheets.push(sheetOf(T)); }
  sheets.push(sheetOf(RPT.stock(''))); sheets.push(sheetOf(RPT.expiry(''))); sheets.push(sheetOf(RPT.tax())); sheets.push(sheetOf(RPT.offers(''))); sheets.push(sheetOf(RPT.market(false))); sheets.push(sheetOf(RPT.alerts()));
  exportSheets(`تقرير ${S.set.pharmacy || 'الصيدلية'} ${S.from} إلى ${S.to}.xlsx`, sheets);
}

/* ================= الفترة والتحكم ================= */
function setPreset(v) {
  const t = TODAY, mx = S.D ? S.D.maxD : t, mn = S.D ? S.D.minD : t;
  const end = t;
  const r = { today: [t, t], yesterday: [addD(t, -1), addD(t, -1)], '7': [addD(end, -6), end], '30': [addD(end, -29), end], '90': [addD(end, -89), end], month: [t.slice(0, 8) + '01', end], lastmonth: (() => { const d = pd(t.slice(0, 8) + '01'); d.setDate(0); const e = ds(d); return [e.slice(0, 8) + '01', e]; })(), all: [mn, mx > t ? mx : t] }[v];
  if (r) { S.from = r[0]; S.to = r[1]; $('#from').value = S.from; $('#to').value = S.to; }
}
function bind() {
  document.addEventListener('click', async e => {
    const b = e.target.closest('[data-page],[data-sub],[data-tx],[data-pdf],[data-pg],[data-th],[data-al],[data-cdel],#modeSeg button,#mkImport,#saveSet,#pickBk,#bulkWa,#kpiXs,#kpiXp,#waSend,#waCancel,#copyMid,#activate,#pickLogo,#rmLogo,#cAdd,#wzSave,#wzPick'); if (!b) return;
    if (b.dataset.al) openWa('one', b.dataset.al);
    else if (b.dataset.cdel) { S.contacts.splice(+b.dataset.cdel, 1); await window.api.setContacts(S.contacts); render(); }
    else if (b.id === 'bulkWa') openWa('list', 'مدير المشتريات');
    else if (b.id === 'kpiXs') exportSheets(`مؤشرات أداء المبيعات ${S.from} إلى ${S.to}.xlsx`, [kpiSheet('مؤشرات أداء المبيعات', SKPI, S._sk.cur, S._sk.prev)]);
    else if (b.id === 'kpiXp') exportSheets(`مؤشرات أداء المشتريات ${S.from} إلى ${S.to}.xlsx`, [kpiSheet('مؤشرات أداء المشتريات', PKPI, S._pk.cur, S._pk.prev)]);
    else if (b.id === 'waSend') sendWa();
    else if (b.id === 'waCancel') $('#modal').classList.remove('on');
    else if (b.id === 'copyMid') { try { await navigator.clipboard.writeText(S.lic.mid); toast('تم نسخ رمز الجهاز'); } catch { toast('انسخ الرمز يدوياً'); } }
    else if (b.id === 'activate') { const r = await window.api.activate($('#licKey').value); if (r.ok) { S.lic = r.state; toast('تم تفعيل البرنامج'); renderNav(); if (!S.D) refresh(); else go('overview'); } else $('#licMsg').textContent = r.why; }
    else if (b.id === 'pickLogo') { const r = await window.api.pickLogo(); if (r && r.error) toast(r.error); else if (r) { S.set.logo = r.data; await window.api.setSettings(S.set); applyBrand(); render(); } }
    else if (b.id === 'rmLogo') { S.set.logo = ''; await window.api.setSettings(S.set); applyBrand(); render(); }
    else if (b.id === 'cAdd') { const name = $('#cName').value.trim(), phone = normPhone($('#cPhone').value); if (!name || phone.length < 9) return toast('اكتب الاسم ورقم واتساب صحيحاً'); S.contacts.push({ name, role: $('#cRole').value, phone }); await window.api.setContacts(S.contacts); render(); }
    else if (b.id === 'wzPick') { const f = await window.api.pickFile(); if (f) $('#wzPath').value = f; }
    else if (b.id === 'wzSave') { const n = $('#wzName').value.trim(); if (!n) return toast('اكتب اسم الصيدلية'); Object.assign(S.set, { pharmacy: n, phone: $('#wzPhone').value.trim(), backupPath: $('#wzPath').value.trim(), password: $('#wzPass').value }); await window.api.setSettings(S.set); applyBrand(); $('#modal').classList.remove('on'); refresh(true); }
    else if (b.dataset.page) go(b.dataset.page);
    else if (b.dataset.sub) { S.sub[b.dataset.sub] = b.dataset.v; render(); }
    else if (b.dataset.tx) { const T = S.tables[b.dataset.tx]; exportSheets(`${T.title} ${S.from} إلى ${S.to}.xlsx`, [sheetOf(T)]); }
    else if (b.dataset.pdf) openPrint(b.dataset.pdf);
    else if (b.dataset.pg) { const T = S.tables[b.dataset.pg]; T.pg = Math.max(0, T.pg + +b.dataset.d); drawTable(b.dataset.pg); }
    else if (b.dataset.th) { const T = S.tables[b.dataset.th], h = b.dataset.h; T.sort = T.sort && T.sort.k === h ? { k: h, dir: -T.sort.dir } : { k: h, dir: -1 }; drawTable(b.dataset.th); }
    else if (b.dataset.mode) { $$('#modeSeg button').forEach(x => x.classList.toggle('on', x === b)); S.mode = b.dataset.mode; S.cache = {}; render(); }
    else if (b.id === 'mkImport') importMarket();
    else if (b.id === 'saveSet') { const s = { ...S.set }; $$('[data-set]').forEach(i => s[i.dataset.set] = i.type === 'number' ? +i.value : i.value); S.set = s; await window.api.setSettings(s); applyBrand(); refresh(true); }
    else if (b.id === 'pickBk') { const f = await window.api.pickFile(); if (f) { const i = $('[data-set="backupPath"]'); if (i) i.value = f; } }
  });
  document.addEventListener('input', e => { const q = e.target.dataset.tq; if (q) { S.tables[q].q = e.target.value.trim(); S.tables[q].pg = 0; drawTable(q); } });
  document.addEventListener('change', async e => {
    const t = e.target;
    if (t.id === 'waRole') { refreshPerson(); return; }
    if (t.id === 'empSel') { S.sub.emp = t.value; render(); return; }
    if (t.id === 'waPerson') { $('#waNew').hidden = t.value !== 'new'; return; }
    if (t.dataset.mp) { const v = parseFloat(t.value); if (fin(v) && v > 0) S.market[t.dataset.mp] = v; else delete S.market[t.dataset.mp]; await window.api.setMarket(S.market); S.cache = {}; toast('حُفظ سعر السوق'); }
    else if (t.id === 'preset') { if (t.value !== 'custom') { setPreset(t.value); S.cache = {}; render(); } }
    else if (t.id === 'from' || t.id === 'to') { $('#preset').value = 'custom'; S.from = $('#from').value; S.to = $('#to').value; if (S.from > S.to) [S.from, S.to] = [S.to, S.from]; S.cache = {}; render(); }
  });
  $('#btnRefresh').onclick = refresh; $('#btnExportAll').onclick = () => S.D && exportAll();
  $('#modal').onclick = e => { if (e.target.id === 'modal') $('#modal').classList.remove('on'); };
  window.api.onProgress(m => $('#loadMsg').textContent = m);
}
async function importMarket() {
  const r = await window.api.importMarket(); if (!r || !r.head) return;
  const H = r.head, n = s => String(s || '').toLowerCase().replace(/[أإآ]/g, 'ا').replace(/ة/g, 'ه');
  const fi = re => H.findIndex(h => re.test(n(h)));
  const ib = fi(/باركود|barcode|كود|code/), iname = fi(/اسم|name|الصنف|product/), ip = [fi(/متوسط|average|avg/), fi(/سعر السوق|market/), fi(/سعر|price/)].find(i => i >= 0);
  if (ip === undefined || ip < 0) { toast('لم أجد عمود السعر في الملف'); return; }
  const byCode = new Map(), byName = new Map(); for (const p of Object.values(S.D.P)) { if (p.code) byCode.set(String(p.code).trim(), p); byName.set(n(p.name).trim(), p); }
  let k = 0; for (const row of r.rows) { const v = parseFloat(String(row[H[ip]] ?? '').replace(/[^\d.]/g, '')); if (!fin(v) || v <= 0) continue; const p = (ib >= 0 && byCode.get(String(row[H[ib]] ?? '').trim())) || (iname >= 0 && byName.get(n(row[H[iname]]).trim())); if (p) { S.market[p.id] = +v.toFixed(2); k++; } }
  await window.api.setMarket(S.market); S.cache = {}; toast(`تم استيراد ${k} سعر سوق`); render();
}
function showLoader(on, msg) { $('#loader').style.display = on ? 'flex' : 'none'; if (msg) $('#loadMsg').textContent = msg; }
function setSrcInfo() { const m = S.raw?.meta; $('#srcInfo').innerHTML = m ? `آخر تحديث: ${new Date(m.loadedAt).toLocaleString('ar-SA-u-nu-latn')}<br>${m.source === 'live' ? 'القاعدة الحية' : 'النسخة الاحتياطية'} بتاريخ ${new Date(m.fileTime).toLocaleString('ar-SA-u-nu-latn')}<br>البيانات من ${S.D.minD} إلى ${S.D.maxD}` : '—'; }
async function refresh(ev) {
  if (!S.lic.active) { go('license'); return; }
  const force = ev === true || !!(ev && ev.shiftKey), quiet = ev === 'quiet' && !!S.raw;
  if (S._loading) return; S._loading = true;
  const btn = $('#btnRefresh'); btn && btn.classList.add('busy');
  if (quiet) $('#srcInfo').insertAdjacentHTML('afterbegin', '<span class="chk" id="chkUpd">⟳ جارٍ التحقق من وجود بيانات جديدة…<br></span>');
  else showLoader(true, 'جارٍ قراءة بيانات أوريجا سوفت…');
  $('#note').hidden = true;
  try {
    const r = await window.api.load({ force });
    if (r && r.unchanged) { if (!S.raw) { S.raw = await window.api.getCache(); indexData(); render(); renderNav(); } setSrcInfo(); if (!quiet) toast('البيانات محدّثة — لم تتغير النسخة الاحتياطية منذ آخر قراءة (Shift + تحديث لإعادة القراءة كاملة)'); }
    else { S.raw = r; S.cache = {}; indexData(); setSrcInfo(); render(); renderNav(); toast('تم تحديث البيانات'); try { window.mobileAutoUpload && window.mobileAutoUpload(); } catch (e) { /* */ } }
    if (S.lic.mode === 'trial') { $('#note').hidden = false; $('#note').innerHTML = `نسخة تجريبية — متبقٍ ${S.lic.trialLeft} يوم. <a href="#" data-page="license">تفعيل البرنامج</a>`; }
  }
  catch (e) { $('#note').hidden = false; $('#note').innerHTML = `<b>تعذّرت قراءة البيانات:</b> ${esc(String(e.message || e).replace(/^Error invoking remote method '[^']+': (Error: )?/, ''))} — <a href="#" data-page="settings">الإعدادات</a>${S.raw ? ' (تُعرض آخر بيانات محفوظة)' : ''}`; if (!S.raw) render(); }
  finally { S._loading = false; showLoader(false); btn && btn.classList.remove('busy'); const c = document.getElementById('chkUpd'); c && c.remove(); }
}
(async function init() {
  bind();
  S.set = await window.api.getSettings(); S.market = await window.api.getMarket() || {};
  S.lic = await window.api.getLicense(); S.contacts = await window.api.getContacts() || []; S.sent = await window.api.getSent() || {};
  S.prodlog = await window.api.storeGet('prodlog', []) || [];
  S.jard = await window.api.storeGet('jard', {}) || {};
  applyBrand(); setPreset('month'); renderNav();
  if (!S.lic.active) { showLoader(false); go('license'); return; }
  if (S.lic.mode === 'trial') { $('#note').hidden = false; $('#note').innerHTML = `نسخة تجريبية — متبقٍ ${S.lic.trialLeft} يوم. <a href="#" data-page="license">تفعيل البرنامج</a>`; }
  if (!S.set.pharmacy) { showLoader(false); wizard(); return; }
  const cached = await window.api.getCache();
  if (cached) { S.raw = cached; indexData(); setSrcInfo(); render(); renderNav(); }
  showLoader(false);
  refresh(cached ? 'quiet' : undefined);
})();
