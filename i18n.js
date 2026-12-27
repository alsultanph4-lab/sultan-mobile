'use strict';
/* PharmaDash — اللغة (عربي/English)، الوضع الليلي، وحجم العرض */

const I18N = (() => {
  const DICT = window.I18N_AR_EN || {}, AR = /[؀-ۿ]/;
  const keys = Object.keys(DICT).filter(k => k.length >= 2).sort((a, b) => b.length - a.length);
  const reEsc = s => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
  const RE = new RegExp('(?<![\\u0600-\\u06FF])(' + keys.map(reEsc).join('|') + ')(?![\\u0600-\\u06FF])', 'g');
  const PUN = { '،': ',', '؛': ';', '؟': '?', '«': '“', '»': '”', 'ـ': '' };
  const cache = new Map();
  let names = new Set();
  const isEn = () => (S.set || {}).lang === 'en';
  function refreshNames() {
    names = new Set();
    if (S.D) { for (const p of Object.values(S.D.P)) if (AR.test(p.name)) names.add(p.name.trim()); for (const h of S.D.PH) names.add(String(h.sup).trim()); }
    for (const v of [S.set.pharmacy, S.set.address]) if (v) names.add(String(v).trim());
    cache.clear();
  }
  function tr(s) {
    if (s == null || typeof s !== 'string' || !AR.test(s)) return s;
    const t = s.trim(); if (!t || names.has(t)) return s;
    if (cache.has(s)) return cache.get(s);
    let out;
    if (DICT[t] !== undefined) out = s.replace(t, DICT[t]);
    else out = s.replace(RE, m => DICT[m]).replace(/[،؛؟«»ـ]/g, c => PUN[c]);
    if (cache.size > 20000) cache.clear(); cache.set(s, out); return out;
  }
  const SKIP = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'NOSCRIPT']);
  function walk(root) {
    if (!isEn() || !root) return;
    if (root.nodeType === 3) return trText(root);
    if (root.nodeType !== 1 || SKIP.has(root.tagName) || root.closest && root.closest('[data-nt]')) return;
    trAttrs(root);
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT | NodeFilter.SHOW_ELEMENT, { acceptNode: n => n.nodeType === 1 ? (SKIP.has(n.tagName) || n.hasAttribute('data-nt') ? NodeFilter.FILTER_REJECT : NodeFilter.FILTER_SKIP) : NodeFilter.FILTER_ACCEPT });
    let n; while ((n = w.nextNode())) trText(n);
    root.querySelectorAll('[placeholder],[title],[value]').forEach(trAttrs);
  }
  function trText(n) { const v = n.data; if (!AR.test(v)) return; const o = tr(v); if (o !== v) { if (n.__ar === undefined) n.__ar = v; n.data = o; } }
  function trAttrs(el) {
    for (const a of ['placeholder', 'title']) { const v = el.getAttribute && el.getAttribute(a); if (v && AR.test(v)) { const o = tr(v); if (o !== v) { (el.__arA ||= {})[a] = v; el.setAttribute(a, o); } } }
    if ((el.tagName === 'INPUT' && (el.type === 'button' || el.type === 'submit')) && AR.test(el.value)) { const o = tr(el.value); if (o !== el.value) { (el.__arA ||= {}).value = el.value; el.value = o; } }
  }
  function restore(root = document.body) {
    const w = document.createTreeWalker(root, NodeFilter.SHOW_TEXT); let n; while ((n = w.nextNode())) if (n.__ar !== undefined) { n.data = n.__ar; delete n.__ar; }
    root.querySelectorAll('*').forEach(el => { if (el.__arA) { for (const a in el.__arA) a === 'value' ? (el.value = el.__arA[a]) : el.setAttribute(a, el.__arA[a]); delete el.__arA; } });
  }
  const mo = new MutationObserver(ms => { if (!isEn()) return; for (const m of ms) { if (m.type === 'characterData') trText(m.target); else if (m.type === 'attributes') trAttrs(m.target); else for (const n of m.addedNodes) walk(n); } });
  mo.observe(document.body, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ['placeholder', 'title'] });
  function trHtml(html) {
    if (!isEn()) return html;
    return html.replace(/dir="rtl"/g, 'dir="ltr"').replace(/lang="ar"/g, 'lang="en"').replace(/text-align:right/g, 'text-align:left')
      .replace(/(<style[\s\S]*?<\/style>)|>([^<]+)</g, (m, st, txt) => st ? st : '>' + tr(txt) + '<');
  }
  function trDeep(o, depth = 0) { if (depth > 6 || o == null) return o; if (typeof o === 'string') return tr(o); if (Array.isArray(o)) return o.map(x => trDeep(x, depth + 1)); return o; }
  return { tr, walk, restore, trHtml, trDeep, refreshNames, isEn };
})();

/* ---------- ربط الرسوم والتصدير والتقارير ---------- */
const _chartI = chart;
chart = function (id, type, data, opts = {}) {
  if (I18N.isEn() && data) { data = { ...data, labels: I18N.trDeep(data.labels), datasets: (data.datasets || []).map(d => ({ ...d, label: I18N.tr(d.label) })) }; const ct = opts.plugins && opts.plugins.centerText; if (ct) opts = { ...opts, plugins: { ...opts.plugins, centerText: { ...ct, sub: I18N.tr(ct.sub) } } }; }
  if (S.set.dark && data && data.datasets) data = { ...data, datasets: data.datasets.map(d => Array.isArray(d.backgroundColor) && d.backgroundColor.includes('#e8eef6') ? { ...d, backgroundColor: d.backgroundColor.map(c => c === '#e8eef6' ? '#22304f' : c) } : d) };
  return _chartI(id, type, data, opts);
};
const _gaugeI = gauge;
gauge = function (id, val, max, label, good, fmt) { return _gaugeI(id, val, max, I18N.tr(label), good, fmt); };
const _exportI = exportSheets;
exportSheets = function (filename, sheets) {
  if (!I18N.isEn()) return _exportI(filename, sheets);
  const t = I18N.tr, used = new Set();
  const sh = sheets.map(s => { let nm = String(t(s.name) || 'Sheet').replace(/[\\/?*[\]:]/g, ' ').slice(0, 31); while (used.has(nm)) nm = nm.slice(0, 28) + '_' + used.size; used.add(nm);
    return { ...s, name: nm, title: t(s.title), subtitle: t(s.subtitle), columns: (s.columns || []).map(c => ({ ...c, h: t(c.h) })), rows: (s.rows || []).map(r => r.map(v => typeof v === 'string' ? t(v) : v)) }; });
  return _exportI(t(filename), sh);
};
{ const W = f => function (...a) { return I18N.trHtml(f.apply(this, a)); }; icReportHtml = W(icReportHtml); xsPdfHtml = W(xsPdfHtml); mobileHtml = W(mobileHtml); }
const _waComposeI = waCompose;
waCompose = function (o) { if (I18N.isEn()) o = { ...o, title: I18N.tr(o.title), text: I18N.tr(o.text) }; return _waComposeI(o); };

/* ---------- الثيم وحجم العرض واللغة ---------- */
const ZOOMS = [.6, .7, .8, .9, 1, 1.1, 1.2, 1.35, 1.5, 1.75];
function applyTheme() {
  const dark = !!S.set.dark; document.documentElement.dataset.theme = dark ? 'dark' : '';
  if (window.Chart) { Chart.defaults.color = dark ? '#b8c6dd' : '#5b6b86'; Chart.defaults.borderColor = dark ? 'rgba(160,180,215,.14)' : 'rgba(0,0,0,.08)'; }
  const b = document.getElementById('btnTheme'); if (b) { b.innerHTML = dark ? '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><circle cx="12" cy="12" r="4.5"/><path d="M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4"/></svg>' : '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M21 12.8A9 9 0 1 1 11.2 3a7 7 0 0 0 9.8 9.8z"/></svg>'; b.title = I18N.tr(dark ? 'الوضع النهاري' : 'الوضع الليلي'); }
}
function applyZoom() { const z = ZOOMS.includes(+S.set.zoom) ? +S.set.zoom : 1; try { window.api.setZoom ? window.api.setZoom(z) : (document.body.style.zoom = z); } catch { document.body.style.zoom = z; } const l = document.getElementById('zoomLbl'); if (l) l.textContent = Math.round(z * 100) + '%'; }
function applyLang() {
  const en = I18N.isEn(); document.documentElement.lang = en ? 'en' : 'ar'; document.documentElement.dir = en ? 'ltr' : 'rtl';
  const b = document.getElementById('btnLang'); if (b) { b.textContent = en ? 'ع' : 'EN'; b.title = en ? 'العربية' : 'English'; }
  I18N.refreshNames();
  if (en) I18N.walk(document.body); else I18N.restore();
}
async function setPref(k, v) { S.set[k] = v; await window.api.setSettings(S.set); }
(function i18nInit() {
  const old = document.getElementById('btnDark'); if (old) old.remove();
  const bar = document.querySelector('.bar-ctl');
  bar.insertAdjacentHTML('beforeend', `<span class="tgl-grp"><button class="sm" id="zoomOut" title="تصغير">−</button><span id="zoomLbl" class="mut small" style="min-width:42px;text-align:center;display:inline-block">100%</span><button class="sm" id="zoomIn" title="تكبير">+</button></span><button class="sm ico-btn" id="btnTheme"></button><button class="sm ico-btn" id="btnLang" style="font-weight:900">EN</button>`);
  window.api.getSettings().then(s => { S.set = { ...S.set, dark: s.dark, lang: s.lang, zoom: s.zoom }; applyTheme(); applyZoom(); applyLang(); if (S.set.lang === 'en' || S.set.dark) render(); });
})();
const zoomStep = d => { const z = ZOOMS.includes(+S.set.zoom) ? +S.set.zoom : 1, i = Math.max(0, Math.min(ZOOMS.length - 1, ZOOMS.indexOf(z) + d)); setPref('zoom', d === 0 ? 1 : ZOOMS[i]).then(applyZoom); };
document.addEventListener('click', async e => {
  const b = e.target.closest('#zoomIn,#zoomOut,#btnTheme,#btnLang'); if (!b) return;
  if (b.id === 'zoomIn') zoomStep(1); else if (b.id === 'zoomOut') zoomStep(-1);
  else if (b.id === 'btnTheme') { await setPref('dark', !S.set.dark); applyTheme(); render(); }
  else if (b.id === 'btnLang') { await setPref('lang', I18N.isEn() ? 'ar' : 'en'); applyLang(); renderNav(); render(); }
}, true);
document.addEventListener('keydown', e => { if (!(e.ctrlKey || e.metaKey)) return; if (e.key === '+' || e.key === '=') { e.preventDefault(); zoomStep(1); } else if (e.key === '-') { e.preventDefault(); zoomStep(-1); } else if (e.key === '0') { e.preventDefault(); zoomStep(0); } });
document.addEventListener('wheel', e => { if (!e.ctrlKey) return; e.preventDefault(); zoomStep(e.deltaY < 0 ? 1 : -1); }, { passive: false });
const _indexI = indexData;
indexData = function () { _indexI(); I18N.refreshNames(); };

/* ---------- الأداء: إيقاف الحركة عند إخفاء البرنامج أو العمل في برنامج آخر (مثل الكاشير) ---------- */
(function () {
  const root = document.documentElement;
  const idle = on => root.classList.toggle('idle', on);
  document.addEventListener('visibilitychange', () => idle(document.hidden));
  window.addEventListener('blur', () => idle(true));
  window.addEventListener('focus', () => idle(false));
  if (window.Chart) { Chart.defaults.animation.duration = 450; Chart.defaults.transitions.active.animation.duration = 150; }
})();

/* ---------- شريط التمرير التفاعلي + زر الصعود للأعلى ---------- */
(function () {
  const T = new WeakMap();
  const on = el => { if (!el || el.nodeType !== 1) return; el.classList.add('sc-on'); clearTimeout(T.get(el)); T.set(el, setTimeout(() => el.matches(':hover') ? null : el.classList.remove('sc-on'), 1100)); };
  document.addEventListener('scroll', e => on(e.target === document ? document.documentElement : e.target), true);
  // إظهار الشريط وتكبيره عند اقتراب المؤشر من حافته (يسار العنصر في الواجهة العربية)
  let last = null, mvRaf = 0, mv = null;
  const near = () => {
    mvRaf = 0; const e = mv; let el = e.target;
    while (el && el.nodeType === 1 && el !== document.body) { if (el.scrollHeight > el.clientHeight + 4 && /(auto|scroll)/.test(getComputedStyle(el).overflowY)) break; el = el.parentElement; }
    if (!el || el.nodeType !== 1 || el === document.body) el = null;
    let hit = false;
    if (el) { const r = el.getBoundingClientRect(), rtl = getComputedStyle(el).direction === 'rtl'; hit = rtl ? e.clientX < r.left + 28 : e.clientX > r.right - 28; }
    if (hit) { if (last && last !== el) on(last); el.classList.add('sc-on'); clearTimeout(T.get(el)); T.set(el, 0); last = el; }
    else if (last) { on(last); last = null; }
  };
  document.addEventListener('mousemove', e => { mv = e; if (!mvRaf) mvRaf = requestAnimationFrame(near); }, { passive: true });
  // زر الصعود
  const C = 2 * Math.PI * 22;
  const b = document.createElement('button'); b.id = 'toTop'; b.title = 'العودة لأعلى الصفحة';
  b.innerHTML = `<svg viewBox="0 0 50 50"><defs><linearGradient id="ttG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#2EB6E8"/><stop offset="1" stop-color="#C9A227"/></linearGradient></defs><circle class="bg" cx="25" cy="25" r="22"/><circle class="fg" cx="25" cy="25" r="22" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${C.toFixed(1)}"/></svg><b>↑</b><i>0%</i>`;
  document.body.append(b);
  const fg = b.querySelector('.fg'), pct = b.querySelector('i');
  let raf = 0;
  const upd = () => { raf = 0; const v = document.getElementById('view'); if (!v) return; const max = v.scrollHeight - v.clientHeight, p = max > 0 ? v.scrollTop / max : 0; b.classList.toggle('on', v.scrollTop > 350); fg.style.strokeDashoffset = (C * (1 - p)).toFixed(1); pct.textContent = Math.round(p * 100) + '%'; };
  document.addEventListener('scroll', e => { if (e.target && e.target.id === 'view' && !raf) raf = requestAnimationFrame(upd); }, true);
  b.onclick = () => { const v = document.getElementById('view'); v && v.scrollTo({ top: 0, behavior: 'smooth' }); };
  new MutationObserver(() => { if (!raf) raf = requestAnimationFrame(upd); }).observe(document.getElementById('view') || document.body, { childList: true });
})();
