'use strict';
/* PharmaDash — تنظيم الواجهة وسهولة الاستخدام:
   قائمة مجمّعة قابلة للطي • صفحات مدمجة بتبويبات • عرض حسب الدور • المفضلة وآخر ما فُتح • بحث شامل Ctrl+K
   • مهام اليوم • مستويات التنبيهات (تم/تأجيل) • رأس موحّد للصفحات • تبويبات الإعدادات • شرح المؤشرات */

const NAV0 = NAV.slice();
const HUBS = {
  hDaily: { t: 'اليومية والتقفيل', i: '🗓', tabs: [['daily', 'اليومية'], ['closings', 'سجل تقفيلات الأيام']] },
  hSales: { t: 'المبيعات', i: '🧾', tabs: [['salesKpi', 'المؤشرات'], ['sales', 'الفواتير'], ['salesItems', 'الأصناف'], ['returns', 'المردود']] },
  hWas: { t: 'وصفتي', i: '💊', tabs: [['wasfaty', 'مبيعات وصفتي'], ['wasar', 'المستحقات والتحصيل']] },
  hMkt: { t: 'العروض والعملاء', i: '🎯', tabs: [['offers', 'العروض والبيع المكمّل'], ['promo', 'عائد العروض'], ['crm', 'العملاء وتذكير الصرف']] },
  hTeam: { t: 'الفريق والعمولات', i: '👥', tabs: [['employees', 'الموظفون والأوقات'], ['incentives', 'الحوافز والعمولات']] },
  hPur: { t: 'المشتريات', i: '📦', tabs: [['purKpi', 'المؤشرات'], ['purchases', 'الفواتير'], ['purItems', 'الأصناف'], ['purReturns', 'المردود']] },
  hBuy: { t: 'الطلب والموردون', i: '🚚', tabs: [['po', 'أوامر الشراء الذكية'], ['forecast', 'التنبؤ بالطلب'], ['suppliers', 'تقييم الموردين']] },
  hStock: { t: 'المخزون والصلاحية', i: '🏷', tabs: [['stock', 'المخزون والدوران'], ['expiry', 'تواريخ الصلاحية'], ['shrink', 'العجز الجردي']] },
  hPrice: { t: 'التسعير والربحية', i: '💲', tabs: [['pricing', 'الربحية والتكلفة'], ['market', 'سعر السوق'], ['sfda', 'أسعار الهيئة']] },
  hProfit: { t: 'الأرباح والتدفق النقدي', i: '📈', tabs: [['finance', 'الأرباح والمصروفات'], ['cashflow', 'التدفق النقدي'], ['budget', 'الميزانية مقابل الفعلي'], ['draws', 'مسحوبات المالك'], ['ccc', 'دورة النقد']] },
  hAR: { t: 'الآجل والذمم', i: '🤝', tabs: [['credit', 'الآجل والتحصيل'], ['payables', 'ذمم الموردين']] },
  hTax: { t: 'الضريبة والزكاة', i: '🏛', tabs: [['vat', 'ضريبة القيمة المضافة'], ['zakat', 'الزكاة والجرد']] },
  hCtrl: { t: 'الرقابة والمطابقة', i: '🔍', tabs: [['recon', 'المطابقة مع الكاشير'], ['audit', 'التدقيق ومنع الهدر'], ['quality', 'جودة البيانات']] },
  hAI: { t: 'التحليل والمساعد', i: '🧠', tabs: [['insights', 'الأسباب وماذا لو'], ['tips', 'النصائح حسب الدور'], ['ai', 'المساعد الذكي']] },
  hSys: { t: 'النظام والدعم', i: '⚙', tabs: [['settings', 'الإعدادات'], ['branches', 'الفروع'], ['support', 'التحديثات والدعم'], ['license', 'الترخيص']] }
};
const SOLO_I = { home: '🏠', daily: '🗓', today: '⚡', alerts: '🔔', overview: '📊' };
const GROUPS = [
  ['day', 'اليوم', ['home', 'hDaily', 'today', 'alerts', 'overview']],
  ['sales', 'المبيعات والعملاء', ['hSales', 'hWas', 'hMkt', 'hTeam']],
  ['inv', 'المشتريات والمخزون', ['hPur', 'hBuy', 'hStock', 'hPrice']],
  ['acc', 'الحسابات', ['hProfit', 'hAR', 'hTax', 'hCtrl']],
  ['an', 'التحليل', ['hAI']],
  ['sys', 'النظام', ['hSys']]
];
(function () { // أي صفحة لم تُوزَّع تذهب لمجموعة «أخرى» حتى لا تختفي
  const used = new Set([...GROUPS.flatMap(g => g[2]), ...Object.values(HUBS).flatMap(h => h.tabs.map(t => t[0]))]);
  const rest = NAV0.filter(n => n[0] !== 'grp' && !used.has(n[0])).map(n => n[0]);
  if (rest.length) GROUPS.push(['etc', 'أخرى', rest]);
})();
const PAGE_DESC = {
  home: 'الصفحة الرئيسية والاختصارات ومهام اليوم', daily: 'يومية المبيعات والنقدية والطباعة الحرارية', closings: 'كل تقفيلات الأيام: الفعلي مقابل السيستم والعجز والزيادة', today: 'قرارات اليوم مرتبة حسب الأثر المالي', alerts: 'نواقص وصلاحية وأسعار تحتاج تصرفاً', overview: 'ملخص أداء الصيدلية للفترة',
  salesKpi: 'مؤشرات المبيعات والهامش ومتوسط الفاتورة', sales: 'كل فواتير المبيعات بالتفصيل', salesItems: 'مبيعات وربحية كل صنف', returns: 'مرتجعات المبيعات وأسبابها',
  wasfaty: 'وصفات وصفتي وتكلفتها', wasar: 'مطالبات وصفتي الشهرية والتحصيل', offers: 'عروض مقترحة والبيع المكمّل والترقية', promo: 'قياس عائد العروض', crm: 'العملاء وتذكير موعد الصرف',
  employees: 'أداء الموظفين وساعات العمل', incentives: 'الأهداف والحوافز وعمولة الأصناف', purKpi: 'مؤشرات المشتريات', purchases: 'فواتير المشتريات', purItems: 'أصناف المشتريات وتغير التكلفة', purReturns: 'مرتجعات المشتريات',
  po: 'طلبيات مقترحة حسب البيع والرصيد', forecast: 'توقع الطلب للأسابيع القادمة', suppliers: 'تقييم الموردين وأفضل سعر', stock: 'الرصيد والدوران والراكد', expiry: 'التشغيلات القريبة من الانتهاء', shrink: 'نتائج الجرد والعجز والزيادة',
  pricing: 'هامش كل صنف وتسعيره', market: 'مقارنة أسعارك بالسوق', sfda: 'الالتزام بأسعار هيئة الغذاء والدواء', finance: 'الأرباح والمصروفات ونقطة التعادل', cashflow: 'التدفق النقدي الفعلي والمتوقع', budget: 'الميزانية مقابل الفعلي',
  draws: 'مسحوبات المالك', ccc: 'دورة النقد وأيام المخزون والتحصيل والسداد', credit: 'الآجل وتمارا والتحصيل الشهري', payables: 'مستحقات الموردين وأعمار الديون', vat: 'الإقرار الضريبي واستبعاد الفواتير', zakat: 'تقدير الزكاة وجرد آخر السنة',
  recon: 'مطابقة البرنامج مع الكاشير', audit: 'التدقيق ومنع الهدر والتلاعب', quality: 'جودة بيانات الأصناف', insights: 'تحليل الأسباب وسيناريوهات ماذا لو', tips: 'نصائح لكل دور في الصيدلية', ai: 'اسأل المساعد عن بياناتك',
  settings: 'إعدادات البرنامج', branches: 'الفروع', support: 'التحديثات والدعم', license: 'الترخيص والتفعيل'
};
const RANGE_PAGES = new Set(['closings', 'overview', 'salesKpi', 'sales', 'salesItems', 'returns', 'wasfaty', 'employees', 'incentives', 'purKpi', 'purchases', 'purItems', 'purReturns', 'finance', 'insights', 'recon', 'pricing', 'today', 'branches', 'promo', 'stock', 'credit']);
const hubOf = p => Object.keys(HUBS).find(h => HUBS[h].tabs.some(t => t[0] === p)) || null;
const pTitle = k => HUBS[k] ? HUBS[k].t : ((NAV0.find(n => n[0] === k) || [])[1] || k);
const grpOf = k => (GROUPS.find(g => g[2].includes(k) || g[2].includes(hubOf(k))) || [])[1] || '';

/* ---------- الحالة المحفوظة (ux.json) ---------- */
let UX = { fav: ['hDaily', 'hSales', 'hAR'], recent: [], col: {}, last: {}, check: {}, al: {}, hidden: {} };
store.get('ux', null).then(v => { if (v) UX = { ...UX, ...v }; UX.col ||= {}; UX.last ||= {}; UX.check ||= {}; UX.al ||= {}; UX.hidden ||= {}; for (const d of Object.keys(UX.check)) if (d < addD(TODAY, -60)) delete UX.check[d]; renderNav(); if (S.page === 'home' && S.D) render(); });
let _uxT = null; const uxSave = () => { clearTimeout(_uxT); _uxT = setTimeout(() => store.set('ux', UX), 300); };

/* ---------- الأدوار ---------- */
const ROLE_DEF = {
  owner: { n: 'المالك / المدير', all: true },
  pharm: { n: 'الصيدلي', pages: ['home', 'daily', 'closings', 'today', 'alerts', 'sales', 'salesItems', 'returns', 'wasfaty', 'incentives', 'offers', 'crm', 'po', 'forecast', 'stock', 'expiry', 'sfda', 'market', 'tips', 'ai'] },
  acct: { n: 'المحاسب', pages: ['home', 'daily', 'closings', 'today', 'alerts', 'overview', 'salesKpi', 'sales', 'salesItems', 'returns', 'wasfaty', 'wasar', 'purKpi', 'purchases', 'purItems', 'purReturns', 'suppliers', 'payables', 'credit', 'finance', 'cashflow', 'budget', 'ccc', 'vat', 'zakat', 'recon', 'audit', 'quality', 'shrink', 'stock', 'expiry'] }
};
const role = () => ROLE_DEF[S.set.uiRole] ? S.set.uiRole : 'owner';
const rolePages = r => ROLE_DEF[r].all ? null : new Set((S.set.rolePages && S.set.rolePages[r]) || ROLE_DEF[r].pages);
const canSee = p => { if (p === 'home') return true; const R = rolePages(role()); return !R || R.has(p); };
const hubTabs = h => HUBS[h].tabs.filter(t => canSee(t[0]));
const canSeeKey = k => HUBS[k] ? hubTabs(k).length > 0 : canSee(k);
const keyTarget = k => HUBS[k] ? (hubTabs(k).find(t => t[0] === UX.last[k]) || hubTabs(k)[0])[0] : k;

/* ---------- القائمة الجانبية ---------- */
function urgentActive() { if (!S.D) return 0; return alertsList().filter(a => a.sev === 'عاجل' && alState(a) === 'on').length; }
renderNav = function () {
  const nav = $('#nav'); if (!nav) return;
  const cur = S.page, curHub = hubOf(cur), al = urgentActive();
  const isOn = k => k === cur || k === curHub;
  const item = (k, star = true) => { if (!canSeeKey(k) || UX.hidden[k]) return ''; const fav = UX.fav.includes(k); return `<a ${HUBS[k] ? `data-hub="${k}"` : `data-page="${k}"`} class="nv-i ${isOn(k) ? 'on' : ''}" title="${esc(PAGE_DESC[k] || (HUBS[k] ? HUBS[k].tabs.map(t => t[1]).join(' • ') : ''))}"><i class="nv-ic">${HUBS[k] ? HUBS[k].i : SOLO_I[k] || '•'}</i><span class="nv-t">${pTitle(k)}</span>${k === 'alerts' && al ? `<span class="cnt">${al}</span>` : ''}${star ? `<b class="nv-st ${fav ? 'on' : ''}" data-fav="${k}" title="${fav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}">${fav ? '★' : '☆'}</b>` : ''}</a>`; };
  const grp = (id, title, body, cnt) => body ? `<div class="nv-g ${UX.col[id] ? 'col' : ''}"><div class="grp nv-gh" data-grp="${id}"><span>${title}</span>${cnt ? `<em>${cnt}</em>` : ''}<i class="nv-ar">▾</i></div><div class="nv-gb">${body}</div></div>` : '';
  const favs = UX.fav.filter(canSeeKey), rec = UX.recent.filter(k => canSeeKey(k) && !favs.includes(k)).slice(0, 5);
  const nHid = Object.keys(UX.hidden).filter(k => UX.hidden[k]).length;
  const r = role();
  nav.innerHTML = `<button class="nv-search" id="nvSearch"><span>🔍 بحث شامل…</span><kbd>Ctrl+K</kbd></button>
    <div class="nv-role"><span>العرض:</span><select id="nvRole">${Object.entries(ROLE_DEF).map(([k, v]) => `<option value="${k}" ${r === k ? 'selected' : ''}>${v.n}</option>`).join('')}</select></div>
    ${grp('fav', '★ المفضلة', favs.map(k => item(k)).join(''), 0)}
    ${grp('rec', '🕘 آخر ما فُتح', rec.map(k => item(k)).join(''), 0)}
    ${GROUPS.map(([id, t, ks]) => grp(id, t, ks.map(k => item(k)).join(''), 0)).join('')}
    <button class="nv-cust" id="nvCustomize" title="إظهار وإخفاء صفحات القائمة">⚙️ تخصيص القائمة${nHid ? ` <em>${nHid} مخفية</em>` : ''}</button>`;
};
document.addEventListener('click', e => {
  const st = e.target.closest('[data-fav]');
  if (st) { e.preventDefault(); e.stopPropagation(); const k = st.dataset.fav; UX.fav = UX.fav.includes(k) ? UX.fav.filter(x => x !== k) : [...UX.fav, k]; uxSave(); renderNav(); toast(UX.fav.includes(k) ? 'أُضيفت للمفضلة ★' : 'أُزيلت من المفضلة'); return; }
  const g = e.target.closest('[data-grp]'); if (g) { const id = g.dataset.grp; UX.col[id] = !UX.col[id]; uxSave(); g.parentElement.classList.toggle('col', UX.col[id]); return; }
  const h = e.target.closest('[data-hub]'); if (h) { e.preventDefault(); go(keyTarget(h.dataset.hub)); return; }
  if (e.target.closest('#nvSearch')) { uxSearch(); return; }
  if (e.target.closest('#nvCustomize')) { uxCustomize(); return; }
}, true);
document.addEventListener('change', e => {
  if (e.target.id !== 'nvRole') return;
  const to = e.target.value, pin = S.set.ownerPin;
  const apply = () => { S.set.uiRole = to; window.api.setSettings(S.set); if (!canSee(S.page)) S.page = 'home'; renderNav(); render(); toast('العرض الآن: ' + ROLE_DEF[to].n); };
  if (to === 'owner' && pin && role() !== 'owner') {
    modal(`<h3 style="margin-top:0">🔒 عرض المالك</h3><p class="mut">أدخل رمز المالك للعودة لكل الصفحات.</p><input type="password" id="pinIn" inputmode="numeric" style="width:100%;font-size:20px;text-align:center;letter-spacing:6px" autofocus><div style="display:flex;gap:8px;margin-top:12px"><button class="pri" id="pinOk">دخول</button><button id="pinNo">إلغاء</button></div>`);
    const ok = () => { if ($('#pinIn').value === String(pin)) { closeModal(); apply(); } else { $('#pinIn').value = ''; $('#pinIn').classList.add('bad'); toast('الرمز غير صحيح'); } };
    $('#pinOk').onclick = ok; $('#pinIn').onkeydown = ev => ev.key === 'Enter' && ok(); $('#pinNo').onclick = () => { closeModal(); renderNav(); }; setTimeout(() => $('#pinIn') && $('#pinIn').focus(), 50);
    return;
  }
  apply();
});

/* ---------- التنقل: آخر تبويب + آخر ما فُتح + الأدوار ---------- */
const _go0 = go;
go = function (page) {
  if (HUBS[page]) page = keyTarget(page);
  if (!canSee(page)) { toast('هذه الصفحة غير متاحة في عرض «' + ROLE_DEF[role()].n + '»'); return; }
  const h = hubOf(page); if (h) UX.last[h] = page;
  const k = h || page; if (k !== 'home') { UX.recent = [k, ...UX.recent.filter(x => x !== k)].slice(0, 8); }
  uxSave(); _go0(page);
};
const _render1 = render;
render = function () {
  if (S.D && !canSee(S.page) && !['license', 'settings'].includes(S.page)) S.page = 'home';
  _render1();
  if (S.page === 'settings' && PAGES.settings.after && S.lic) { try { PAGES.settings.after(); } catch (e) { window.api.log && window.api.log('settings ' + e.message); } }
  try { uxDecorate(); } catch (e) { window.api.log && window.api.log('ux ' + e.message); }
};
function uxDecorate() {
  const v = $('#view'), p = S.page, bar = $('#bar');
  bar && bar.classList.toggle('norange', !RANGE_PAGES.has(p) && p !== 'daily');
  if (!v || p === 'home' || !S.D && !['settings', 'license'].includes(p)) return;
  const h = hubOf(p), fk = h || p, fav = UX.fav.includes(fk);
  if (h) $('#pageTitle').textContent = HUBS[h].t;
  const rng = p === 'daily' ? '<span class="ph-chip">🗓 التاريخ يُختار من الصفحة</span>' : RANGE_PAGES.has(p) ? `<span class="ph-chip on">📅 حسب الفترة: <b dir="ltr">${S.from}</b> ← <b dir="ltr">${S.to}</b></span>` : '<span class="ph-chip">لا تتأثر بفترة التاريخ</span>';
  const tabs = h ? `<div class="hub-tabs">${hubTabs(h).map(([k, n]) => `<button data-page="${k}" class="${k === p ? 'on' : ''}">${n}</button>`).join('')}</div>` : '';
  v.insertAdjacentHTML('afterbegin', `<div class="ph" data-nt-skip><div class="ph-l"><span class="ph-bc">${grpOf(p)}${h ? ' › ' + HUBS[h].t : ''} › <b>${pTitle(p)}</b></span>${PAGE_DESC[p] ? `<span class="ph-d">${PAGE_DESC[p]}</span>` : ''}</div><div class="ph-r">${rng}<button class="ph-fav ${fav ? 'on' : ''}" data-fav="${fk}" title="${fav ? 'إزالة من المفضلة' : 'إضافة للمفضلة'}">${fav ? '★' : '☆'}</button></div></div>${tabs}`);
}

/* ---------- البحث الشامل Ctrl+K ---------- */
const ACTIONS = [
  ['تحديث البيانات من أوريجا', '🔄', () => $('#btnRefresh').click()],
  ['طباعة يومية اليوم', '🖨', () => { S.sub.dyD = TODAY; S.sub.dyM = 'day'; go('daily'); setTimeout(() => typeof dyPrint === 'function' && dyPrint(), 400); }],
  ['تسجيل تحصيل آجل / تمارا', '🤝', () => go('credit')],
  ['نسخة احتياطية الآن', '💾', async () => { if (!window.api.bkNow) return; const r = await window.api.bkNow(); toast(r && r.error ? 'تعذّر: ' + r.error : 'تم حفظ نسخة احتياطية'); }],
  ['الوضع الليلي / النهاري', '🌙', () => $('#btnTheme') && $('#btnTheme').click()],
  ['English / عربي', '🌐', () => $('#btnLang') && $('#btnLang').click()],
  ['تصدير التقرير الشامل', '📤', () => $('#btnExportAll').click()]
];
function uxSearch() {
  modal(`<div class="ks"><div class="ks-in"><span>🔍</span><input id="ksQ" placeholder="اكتب اسم صفحة أو صنف أو باركود أو رقم فاتورة أو اسم عميل…" autocomplete="off"><kbd>Esc</kbd></div><div class="ks-res" id="ksR"></div><div class="ks-ft mut small">↑↓ للتنقل • Enter للفتح • Ctrl+K في أي وقت</div></div>`);
  $('#mbox').classList.add('ks-box');
  let sel = 0, items = [];
  const close = () => { closeModal(); $('#mbox').classList.remove('ks-box'); document.removeEventListener('keydown', key, true); };
  const draw = () => {
    const q = $('#ksQ').value.trim(), nq = normName(q), out = [];
    const pages = [...new Set([...Object.keys(HUBS), ...NAV0.filter(n => n[0] !== 'grp').map(n => n[0])])].filter(canSeeKey);
    const pm = pages.map(k => ({ k, t: pTitle(k), d: PAGE_DESC[k] || (HUBS[k] ? HUBS[k].tabs.map(t => t[1]).join(' • ') : '') })).filter(x => !q || normName(x.t + ' ' + x.d).includes(nq));
    if (!q) { const rec = UX.recent.filter(canSeeKey).slice(0, 5); out.push(...rec.map(k => ({ g: 'آخر ما فُتح', ic: HUBS[k] ? HUBS[k].i : SOLO_I[k] || '📄', t: pTitle(k), d: PAGE_DESC[k] || '', run: () => go(k) }))); }
    out.push(...pm.slice(0, q ? 8 : 6).map(x => ({ g: 'الصفحات', ic: HUBS[x.k] ? HUBS[x.k].i : SOLO_I[x.k] || '📄', t: x.t, d: x.d, run: () => go(x.k) })));
    out.push(...ACTIONS.filter(a => !q || normName(a[0]).includes(nq)).slice(0, q ? 4 : 7).map(a => ({ g: 'إجراءات سريعة', ic: a[1], t: a[0], d: '', run: a[2] })));
    if (q && S.D) {
      if (/^\d{1,9}$/.test(q)) {
        const h = S.D.SH.find(x => String(x.id) === q), r = S.D.RH.find(x => String(x.id) === q);
        if (h) out.push({ g: 'الفواتير', ic: '🧾', t: `فاتورة مبيعات ${h.id}`, d: `${h.d} — ${fm(h.tot, 2)} ر.س — ${h.acc || ''}${h.w ? ' — وصفتي' : ''}`, run: () => uxInvoice(h, 0) });
        if (r) out.push({ g: 'الفواتير', ic: '↩', t: `مردود مبيعات ${r.id}`, d: `${r.d} — ${fm(r.tot, 2)} ر.س`, run: () => uxInvoice(r, 1) });
      }
      if (q.length >= 2) {
        const P = Object.values(S.D.P), hits = [];
        for (const p of P) { if (p.code && String(p.code) === q) { hits.unshift(p); continue; } if (hits.length < 40 && normName(p.name).includes(nq)) hits.push(p); }
        hits.sort((a, b) => (b.vel || 0) - (a.vel || 0));
        out.push(...hits.slice(0, 7).map(p => ({ g: 'الأصناف', ic: '💊', t: p.name, d: `رصيد ${f2(p.st)} — سعر ${fm(p.price, 2)} — ${p.gname}`, run: () => uxProduct(p) })));
        if (typeof crLedger === 'function' && typeof CR !== 'undefined' && CR) {
          const L = crLedger().filter(o => normName(o.name).includes(nq)).slice(0, 4);
          out.push(...L.map(o => ({ g: 'حسابات الآجل', ic: '🤝', t: o.name, d: `الرصيد المستحق ${fm(o.bal, 2)} ر.س`, run: () => { S.sub.crA = o.key; go('credit'); } })));
        }
        const sups = Object.values(S.raw.sups || {}).map(s => s[0]).filter(n => n && normName(n).includes(nq)).slice(0, 4);
        out.push(...sups.map(n => ({ g: 'الموردون', ic: '🚚', t: n, d: 'تقييم الموردين والذمم', run: () => go('suppliers') })));
      }
    }
    items = out; sel = Math.min(sel, Math.max(0, out.length - 1));
    let g = '';
    $('#ksR').innerHTML = out.length ? out.map((x, i) => { const hd = x.g !== g ? `<div class="ks-g">${x.g}</div>` : ''; g = x.g; return `${hd}<div class="ks-i ${i === sel ? 'on' : ''}" data-ks="${i}"><i>${x.ic}</i><div><b>${esc(x.t)}</b>${x.d ? `<span>${esc(x.d)}</span>` : ''}</div></div>`; }).join('') : '<div class="ks-empty">لا نتائج — جرّب كلمة أخرى</div>';
    const on = $('#ksR').querySelector('.ks-i.on'); on && on.scrollIntoView({ block: 'nearest' });
  };
  const run = i => { const x = items[i]; if (!x) return; close(); setTimeout(() => x.run(), 30); };
  const key = e => {
    if (!$('#modal').classList.contains('on')) { document.removeEventListener('keydown', key, true); return; }
    if (e.key === 'Escape') { e.preventDefault(); close(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); sel = Math.min(items.length - 1, sel + 1); draw(); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); sel = Math.max(0, sel - 1); draw(); }
    else if (e.key === 'Enter') { e.preventDefault(); run(sel); }
  };
  document.addEventListener('keydown', key, true);
  $('#ksQ').oninput = () => { sel = 0; draw(); };
  $('#ksR').onclick = e => { const i = e.target.closest('[data-ks]'); i && run(+i.dataset.ks); };
  draw(); setTimeout(() => $('#ksQ').focus(), 30);
}
document.addEventListener('keydown', e => { if ((e.ctrlKey || e.metaKey) && (e.key === 'k' || e.key === 'K' || e.code === 'KeyK')) { e.preventDefault(); if (!$('#modal').classList.contains('on')) uxSearch(); } });
function uxProduct(p) {
  const from = addD(TODAY, -30); let q = 0, v = 0, pr = 0;
  for (const h of S.D.SH) { if (h.d < from) continue; for (const l of h.lines) if (l.p === p.id) { q += l.q; v += l.tot; pr += l.tot - l.tax - l.cost; } }
  const B = S.D.B.filter(b => b.p === p && b.q > 0).sort((a, b) => (a.e || '9') < (b.e || '9') ? -1 : 1).slice(0, 4);
  const ex = p.price / (1 + (p.taxp || 0) / 100), mg = ex ? (ex - p.cost) / ex : NaN;
  const kv = (l, x, cls = '') => `<div class="pc-k ${cls}"><span>${l}</span><b>${x}</b></div>`;
  modal(`<div class="pc"><div class="pc-h"><div><h3>${esc(p.name)}</h3><span class="mut">${esc(p.code || '')} — ${esc(p.gname)}</span></div><button class="ico-btn" id="pcX">✕</button></div>
    <div class="pc-g">${kv('سعر البيع', fm(p.price, 2))}${kv('التكلفة', fm(p.cost, 2))}${kv('الهامش', fin(mg) ? pc(mg) : '—', mg < 0 ? 'bad' : '')}${kv('الرصيد', f2(p.st), p.st <= 0 ? 'bad' : '')}${kv('البيع اليومي', f2(p.vel || 0))}${kv('يكفي', p.st > 0 && fin(p.cover) ? f2(p.cover) + ' يوم' : '—')}${kv('مبيعات 30 يوم', `${f2(q)} وحدة — ${fm(v, 2)} ر.س`)}${kv('ربح 30 يوم', fm(pr, 2))}${kv('آخر بيع', p.lastSale || '—')}${kv('آخر شراء', p.lastBuy || '—')}</div>
    ${B.length ? `<h4>أقرب تواريخ الصلاحية</h4><div class="pc-b">${B.map(b => `<span class="tag ${b.dl != null && b.dl <= 30 ? 't-bad' : b.dl != null && b.dl <= 90 ? 't-warn' : 't-info'}">${b.e || '—'} — ${f2(b.q)} وحدة</span>`).join('')}</div>` : ''}
    <div style="display:flex;gap:8px;margin-top:14px;flex-wrap:wrap"><button class="pri" data-pcgo="salesItems">أصناف المبيعات</button><button data-pcgo="stock">المخزون</button><button data-pcgo="expiry">الصلاحية</button><button data-pcgo="pricing">التسعير</button></div></div>`);
  $('#pcX').onclick = closeModal;
  document.querySelectorAll('[data-pcgo]').forEach(b => b.onclick = () => { closeModal(); go(b.dataset.pcgo); setTimeout(() => { const i = document.querySelector('#view input[type=search], #view .tsearch, #view input[placeholder*="بحث"]'); if (i) { i.value = p.name; i.dispatchEvent(new Event('input', { bubbles: true })); } }, 150); });
}
function uxInvoice(h, ret) {
  const L = h.lines.map(l => { const p = S.D.P[l.p] || {}; return `<tr><td>${esc(p.name || '')}</td><td class="n">${f2(l.q)}</td><td class="n">${fm(l.tot, 2)}</td><td class="n">${fm(l.tax, 2)}</td><td class="n">${fm(l.cost, 2)}</td><td class="n">${fm(l.tot - l.tax - l.cost, 2)}</td></tr>`; }).join('');
  const paid = h.inc == null ? h.tot : Math.min(Math.max(h.inc, 0), h.tot);
  modal(`<div class="pc"><div class="pc-h"><div><h3>${ret ? 'مردود مبيعات' : 'فاتورة مبيعات'} ${h.id}${h.w ? ' <span class="tag t-info">وصفتي</span>' : ''}</h3><span class="mut" dir="ltr">${h.d} ${h.m >= 0 ? String(Math.floor(h.m / 60)).padStart(2, '0') + ':' + String(h.m % 60).padStart(2, '0') : ''}</span> <span class="mut">— ${esc(h.u)} — ${esc(h.acc || '')}</span></div><button class="ico-btn" id="pcX">✕</button></div>
    <div class="pc-g">${[['قبل الخصم', fm(h.gr, 2)], ['الخصم', fm(h.gr - h.tot, 2)], ['الإجمالي', fm(h.tot, 2)], ['الضريبة', fm(h.tax, 2)], ['التكلفة', fm(h.cost, 2)], ['الربح', fm(h.tot - h.tax - h.cost, 2)], ...(ret ? [] : [['المدفوع', fm(paid, 2)], ['آجل', fm(h.tot - paid, 2)]])].map(([l, x]) => `<div class="pc-k"><span>${l}</span><b>${x}</b></div>`).join('')}</div>
    <div class="tw" style="max-height:340px;margin-top:10px"><table class="dy-t"><thead><tr><th>الصنف</th><th>الكمية</th><th>الإجمالي</th><th>الضريبة</th><th>التكلفة</th><th>الربح</th></tr></thead><tbody>${L || '<tr><td colspan="6" class="mut">لا أصناف</td></tr>'}</tbody></table></div></div>`);
  $('#pcX').onclick = closeModal;
}

/* ---------- مستويات التنبيهات: تم / تأجيل ---------- */
const SEVL = { 'عاجل': ['urg', 'عاجل', 't-bad'], 'مهم': ['imp', 'مهم', 't-warn'], 'متابعة': ['info', 'للعلم', 't-info'] };
function alState(a) { const s = UX.al[a.key]; if (!s) return 'on'; if (s.st === 'done') return 'done'; if (s.st === 'snz' && s.until > TODAY) return 'snz'; return 'on'; }
PAGES.alerts.html = function () {
  const L = alertsList(), f = S.sub.alF || 'urg';
  const on = L.filter(a => alState(a) === 'on'), cnt = k => on.filter(a => (SEVL[a.sev] || SEVL['متابعة'])[0] === k).length;
  const V = f === 'done' ? L.filter(a => alState(a) === 'done') : f === 'snz' ? L.filter(a => alState(a) === 'snz') : f === 'all' ? on : on.filter(a => (SEVL[a.sev] || SEVL['متابعة'])[0] === f);
  const spec = RPT.alerts();
  spec.rows = V;
  spec.cols = [{ h: 'تصرف', k: () => '', html: r => { const st = alState(r); return st === 'on' ? `<div class="al-act"><button class="sm ok" data-ald="${esc(r.key)}" title="تم التعامل معه">✓ تم</button><button class="sm" data-als="${esc(r.key)}|1" title="تأجيل يوم">يوم</button><button class="sm" data-als="${esc(r.key)}|7" title="تأجيل أسبوع">أسبوع</button></div>` : `<button class="sm" data-alr="${esc(r.key)}">↺ إعادة${st === 'snz' ? ' (مؤجل حتى ' + UX.al[r.key].until + ')' : ''}</button>`; } }, ...spec.cols.map(c => c.h === 'الأهمية' ? { ...c, html: r => { const s = SEVL[r.sev] || SEVL['متابعة']; return `<span class="tag ${s[2]}">${s[1]}</span>`; } } : c)];
  const done = L.filter(a => alState(a) === 'done').length, snz = L.filter(a => alState(a) === 'snz').length;
  const tab = (k, n, c, cls = '') => `<button data-sub="alF" data-v="${k}" class="${f === k ? 'on' : ''} ${cls}">${n}${c != null ? ` <em>${c}</em>` : ''}</button>`;
  return `<div class="kpis">${kpi('عاجل', fm(cnt('urg')), cnt('urg') ? 'bad' : 'ok', 'يظهر عدده في القائمة')}${kpi('مهم', fm(cnt('imp')), cnt('imp') ? 'warn' : '')}${kpi('للعلم', fm(cnt('info')))}${kpi('مؤجّل', fm(snz))}${kpi('تم التعامل معه', fm(done), 'ok')}</div>
    <div class="al-tabs">${tab('urg', '🔴 عاجل', cnt('urg'))}${tab('imp', '🟠 مهم', cnt('imp'))}${tab('info', '🔵 للعلم', cnt('info'))}${tab('all', 'كل المفتوح', on.length)}${tab('snz', '⏸ المؤجّل', snz)}${tab('done', '✓ المنجز', done)}</div>
    ${card('التنبيهات — اضغط «✓ تم» عند التعامل مع التنبيه أو أجّله، ويمكنك إرساله واتساب كمهمة', table('tAl', spec), `<button class="sm gold" id="bulkWa">إرسال قائمة مهام لمسؤول</button>`)}`;
};
document.addEventListener('click', e => {
  const d = e.target.closest('[data-ald],[data-als],[data-alr]'); if (!d) return;
  e.preventDefault(); e.stopPropagation();
  if (d.dataset.ald) UX.al[d.dataset.ald] = { st: 'done', at: TODAY };
  else if (d.dataset.als) { const v = d.dataset.als, i = v.lastIndexOf('|'), k = v.slice(0, i), n = v.slice(i + 1); UX.al[k] = { st: 'snz', until: addD(TODAY, +n) }; }
  else delete UX.al[d.dataset.alr];
  uxSave(); const sc = $('#view').scrollTop; render(); renderNav(); $('#view').scrollTop = sc;
}, true);

/* ---------- مهام اليوم في الرئيسية ---------- */
let _bkLast = null;
const DAY_TASKS = [
  ['data', 'تحديث بيانات اليوم من أوريجا', '🔄', () => { const m = S.raw && S.raw.meta; return !!m && ((m.fileTime || '').slice(0, 10) === TODAY || (m.loadedAt || '').slice(0, 10) === TODAY); }, () => $('#btnRefresh').click()],
  ['alerts', 'مراجعة التنبيهات العاجلة', '🔔', () => urgentActive() === 0, () => { S.sub.alF = 'urg'; go('alerts'); }],
  ['cards', 'تقفيل اليوم: الكاش والتحويل والشبكة الفعلية', '💳', () => !!(typeof DY !== 'undefined' && DY && DY[TODAY] && DY[TODAY].closed), () => { S.sub.dyD = TODAY; S.sub.dyM = 'day'; go('daily'); }],
  ['print', 'طباعة اليومية', '🖨', () => !!(UX.check[TODAY] && UX.check[TODAY].printed), () => { S.sub.dyD = TODAY; S.sub.dyM = 'day'; go('daily'); setTimeout(() => typeof dyPrint === 'function' && dyPrint(), 400); }],
  ['credit', 'متابعة الآجل المتأخر (تمارا والموظفين)', '🤝', () => { try { return typeof crLedger === 'function' && CR ? sum(crLedger(), o => o.late) < 0.01 : null; } catch { return null; } }, () => go('credit')],
  ['expiry', 'مراجعة الأصناف القريبة من الانتهاء', '⏳', () => null, () => go('expiry')],
  ['backup', 'نسخة احتياطية لبيانات البرنامج', '💾', () => _bkLast ? _bkLast.slice(0, 10) === TODAY : null, async () => { if (!window.api.bkNow) return; const r = await window.api.bkNow(); if (!r.error) { _bkLast = new Date().toISOString(); toast('تم حفظ نسخة احتياطية'); render(); } }]
];
function dayTasksHtml() {
  const man = UX.check[TODAY] || {};
  const L = DAY_TASKS.map(([k, t, ic, auto]) => { const a = auto(); return { k, t, ic, a, done: a === true || !!man[k] }; });
  const n = L.filter(x => x.done).length, C = 2 * Math.PI * 22;
  return `<section class="dt ${UX.col.dt ? 'col' : ''}" id="dayTasks"><div class="dt-h" data-dtt="1"><svg viewBox="0 0 52 52" class="dt-ring"><circle cx="26" cy="26" r="22" class="bg"/><circle cx="26" cy="26" r="22" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - n / L.length)).toFixed(1)}"/></svg><b class="dt-n">${n}/${L.length}</b>
    <div><h3>مهام اليوم</h3><span class="mut small">${n === L.length ? 'أحسنت! أنجزت كل مهام اليوم ✨' : 'خطوات ثابتة لإغلاق اليوم — بعضها يُعلَّم تلقائياً'}</span></div><i class="nv-ar">▾</i></div>
    <div class="dt-l">${L.map(x => `<div class="dt-i ${x.done ? 'done' : ''}"><label class="dt-c"><input type="checkbox" data-dtc="${x.k}" ${x.done ? 'checked' : ''} ${x.a === true ? 'disabled title="تم تلقائياً"' : ''}><span>${x.done ? '✓' : ''}</span></label><i>${x.ic}</i><span class="dt-t">${x.t}${x.a === true ? ' <em>تلقائي</em>' : ''}</span><button class="sm" data-dtg="${x.k}">${x.done ? 'فتح' : 'ابدأ ←'}</button></div>`).join('')}</div></section>`;
}
const _homeAfterU = PAGES.home.after;
PAGES.home.after = function () {
  _homeAfterU.call(this);
  const tiles = document.querySelector('.home .tiles'); if (!tiles || document.getElementById('dayTasks')) return;
  const hd = tiles.previousElementSibling && /الوصول السريع/.test(tiles.previousElementSibling.textContent) ? tiles.previousElementSibling : tiles;
  hd.insertAdjacentHTML('beforebegin', dayTasksHtml());
  if (window.api.bkState && !_bkLast) window.api.bkState().then(s => { if (s && s.last) { _bkLast = s.last; const d = document.getElementById('dayTasks'); if (d && S.page === 'home') d.outerHTML = dayTasksHtml(); } }).catch(() => {});
};
document.addEventListener('click', e => {
  const t = e.target.closest('[data-dtt]'); if (t) { UX.col.dt = !UX.col.dt; uxSave(); t.parentElement.classList.toggle('col', UX.col.dt); return; }
  const g = e.target.closest('[data-dtg]'); if (g) { const x = DAY_TASKS.find(z => z[0] === g.dataset.dtg); x && x[4](); }
});
document.addEventListener('change', e => {
  const c = e.target.closest('[data-dtc]'); if (!c) return;
  const d = UX.check[TODAY] ||= {}; d[c.dataset.dtc] = c.checked; uxSave();
  const s = document.getElementById('dayTasks'); if (s) s.outerHTML = dayTasksHtml();
});
if (typeof dyDoPrint === 'function') { const _p = dyDoPrint; dyDoPrint = async function (o) { await _p(o); if (!$('#modal').classList.contains('on') && S.sub.dyD === TODAY) { (UX.check[TODAY] ||= {}).printed = new Date().toISOString(); uxSave(); } }; }

/* ---------- تبويبات الإعدادات + المستخدمون والأدوار ---------- */
const SET_TABS = [['id', '🏪 الهوية'], ['data', '🗄 مصدر البيانات والتحليل'], ['int', '🔗 التكامل والمسؤولون'], ['users', '👤 المستخدمون والأدوار'], ['bk', '🛡 النسخ الاحتياطي']];
const setTabOf = t => /الهوية|بيانات الصيدلية/.test(t) ? 'id' : /مصدر البيانات|التحليل/.test(t) ? 'data' : /التكامل|المسؤولين|واتساب/.test(t) ? 'int' : /النسخ الاحتياطي/.test(t) ? 'bk' : /المستخدمون|الأدوار/.test(t) ? 'users' : 'id';
function usersCard() {
  const all = NAV0.filter(n => n[0] !== 'grp' && n[0] !== 'home').map(n => n[0]);
  const rp = r => (S.set.rolePages && S.set.rolePages[r]) || ROLE_DEF[r].pages;
  return `<div class="card" id="usrCard"><h3>👤 المستخدمون والأدوار</h3><div class="note" style="margin:6px 0 12px">اختر من القائمة الجانبية «العرض» المناسب لمن يستخدم الجهاز: الصيدلي يرى صفحات العمل اليومي فقط، والمحاسب يرى الحسابات والضرائب، والمالك يرى كل شيء. ضع رمزاً للمالك حتى لا يعود أحد لعرض المالك إلا به.</div>
    <div class="form"><label>رمز المالك (أرقام)<input type="password" inputmode="numeric" id="usrPin" value="${esc(S.set.ownerPin || '')}" placeholder="بدون رمز"></label><label>العرض الحالي<select id="usrRole">${Object.entries(ROLE_DEF).map(([k, v]) => `<option value="${k}" ${role() === k ? 'selected' : ''}>${v.n}</option>`).join('')}</select></label></div>
    ${['pharm', 'acct'].map(r => `<h4 style="margin:16px 0 8px">صفحات ${ROLE_DEF[r].n} <button class="sm link" data-rreset="${r}">استعادة الافتراضي</button></h4><div class="rp-g">${all.map(k => `<label class="pv-chk"><input type="checkbox" data-rp="${r}|${k}" ${rp(r).includes(k) ? 'checked' : ''}><span>${pTitle(k)}</span></label>`).join('')}</div>`).join('')}</div>`;
}
(function () {
  const P = PAGES.settings, h0 = P.html, a0 = P.after;
  P.html = function () { return h0.call(this) + usersCard(); };
  P.after = function () {
    a0 && a0.call(this);
    const v = $('#view'), cards = [...v.children].filter(c => c.classList.contains('card') && !c.classList.contains('ph'));
    const t = S.sub.setT || 'id'; const saveRow = [...v.children].find(c => c.querySelector && c.querySelector('#saveSet'));
    for (const c of cards) { const h = (c.querySelector('h3') || c).textContent; c.dataset.stab = setTabOf(h); c.hidden = c.dataset.stab !== t; }
    if (saveRow) { saveRow.classList.add('set-save'); saveRow.hidden = !['id', 'data', 'int'].includes(t); }
    const strip = `<div class="hub-tabs set-tabs">${SET_TABS.map(([k, n]) => `<button data-sub="setT" data-v="${k}" class="${k === t ? 'on' : ''}">${n}</button>`).join('')}</div>`;
    const ph = v.querySelector('.hub-tabs:not(.set-tabs)'); (ph || v.querySelector('.ph') || v.firstChild).insertAdjacentHTML(ph || v.querySelector('.ph') ? 'afterend' : 'beforebegin', strip);
    const e = id => document.getElementById(id);
    if (e('usrPin')) e('usrPin').onchange = ev => { S.set.ownerPin = ev.target.value.replace(/\s/g, ''); window.api.setSettings(S.set); toast(S.set.ownerPin ? 'تم حفظ رمز المالك' : 'أُلغي رمز المالك'); };
    if (e('usrRole')) e('usrRole').onchange = ev => { const n = $('#nvRole'); if (n) { n.value = ev.target.value; n.dispatchEvent(new Event('change', { bubbles: true })); } };
    document.querySelectorAll('[data-rp]').forEach(c => c.onchange = () => { const [r, k] = c.dataset.rp.split('|'); S.set.rolePages ||= {}; const cur = new Set((S.set.rolePages[r]) || ROLE_DEF[r].pages); c.checked ? cur.add(k) : cur.delete(k); S.set.rolePages[r] = [...cur]; window.api.setSettings(S.set); renderNav(); });
    document.querySelectorAll('[data-rreset]').forEach(b => b.onclick = () => { if (S.set.rolePages) delete S.set.rolePages[b.dataset.rreset]; window.api.setSettings(S.set); render(); });
  };
})();

/* ---------- شرح المؤشرات (؟) ---------- */
const KPI_HELP = [
  [/صافي الربح/, 'صافي الربح = مجمل الربح ناقص المصروفات التشغيلية (الإيجار والرواتب والكهرباء…).'],
  [/مجمل الربح|^الربح$|إجمالي الربح/, 'الربح = المبيعات بعد الخصم وبدون ضريبة ناقص تكلفة الأصناف المباعة.'],
  [/نسبة الربح|الهامش|هامش/, 'هامش الربح = الربح ÷ المبيعات بدون ضريبة. مثال: 30% تعني أن كل 100 ريال مبيعات تترك 30 ريال ربحاً قبل المصروفات.'],
  [/DPO|سداد الموردين/, 'أيام سداد الموردين: متوسط عدد الأيام التي تأخذها لسداد فواتير الموردين. كلما زادت (دون تأخير) كان أفضل للسيولة.'],
  [/DIO|أيام المخزون/, 'أيام المخزون: كم يوماً يكفي المخزون الحالي بمعدل البيع الحالي. القيمة الكبيرة تعني مالاً مجمّداً على الرفوف.'],
  [/DSO|أيام التحصيل/, 'أيام التحصيل: متوسط المدة بين البيع واستلام المال (وصفتي والآجل).'],
  [/دورة النقد/, 'دورة النقد = أيام المخزون + أيام التحصيل − أيام سداد الموردين. كلما قلّت دار المال أسرع.'],
  [/رأس المال العامل/, 'المال المحجوز في دورة التشغيل (مخزون + مستحقات − ذمم الموردين).'],
  [/متوسط الفاتورة/, 'متوسط الفاتورة = صافي المبيعات ÷ عدد الفواتير. رفعه بالبيع المكمّل أسهل طريق لزيادة المبيعات.'],
  [/أصناف (لكل|في) الفاتورة|متوسط الأصناف/, 'متوسط عدد الأصناف في الفاتورة (UPT). أعلى من 1.5 يدل على بيع مكمّل جيد.'],
  [/نقطة التعادل/, 'المبيعات الشهرية اللازمة لتغطية كل المصروفات بدون ربح ولا خسارة.'],
  [/راكد/, 'أصناف لها رصيد ولم تُبع منذ فترة طويلة — مال مجمّد يُفضّل تصريفه بعرض أو إرجاعه للمورد.'],
  [/نافد|نفاد/, 'أصناف رصيدها صفر أو يكفي أياماً قليلة وعليها طلب — كل يوم نفاد = مبيعات ضائعة.'],
  [/أيام التغطية/, 'كم يوماً يكفي الرصيد بمعدل البيع اليومي الحالي.'],
  [/ضريبة المخرجات|ضريبة المبيعات/, 'ضريبة القيمة المضافة المحصلة من العملاء على المبيعات (15%).'],
  [/ضريبة المدخلات|ضريبة المشتريات/, 'ضريبة القيمة المضافة المدفوعة للموردين على المشتريات، وتُخصم من ضريبة المبيعات.'],
  [/صافي الضريبة/, 'صافي الضريبة = ضريبة المخرجات − ضريبة المدخلات. الموجب يُسدد للزكاة والضريبة والسالب رصيد مسترد.'],
  [/معرّضة للرفض/, 'ضريبة مشتريات من موردين رقمهم الضريبي ناقص أو خاطئ — قد لا تقبلها الهيئة.'],
  [/الزكاة/, 'تقدير الزكاة = الوعاء الزكوي × النسبة. تقدير للتخطيط فقط وليس إقراراً رسمياً.'],
  [/وصفتي/, 'وصفات برنامج وصفتي: تُصرف للمريض وتُحصّل قيمتها لاحقاً من البرنامج.'],
  [/المرتجع|المردود/, 'قيمة البضاعة المرتجعة من العملاء، وتُخصم من المبيعات.'],
  [/الخصومات|الخصم/, 'الفرق بين السعر قبل الخصم والمبلغ الذي دفعه العميل فعلاً.'],
  [/تمارا|التقسيط/, 'مبيعات بالتقسيط: تُحوّل شركة التقسيط المبلغ لاحقاً بعد خصم عمولتها.'],
  [/الآجل/, 'المبيعات غير المدفوعة وقت البيع على حسابات العملاء أو الموظفين أو شركات التقسيط، وتُحصّل شهرياً.'],
  [/متأخر/, 'مبالغ تجاوزت موعد تحصيلها أو سدادها المتوقع.'],
  [/قيمة المخزون|المخزون بالتكلفة/, 'قيمة الرصيد الحالي محسوبة بسعر التكلفة.'],
  [/سريع الدوران/, 'أصناف تُباع بسرعة — احرص على عدم نفادها.'],
  [/مخزون زائد/, 'أصناف رصيدها يكفي أكثر بكثير من حاجة فترة التغطية.'],
  [/الرصيد النقدي/, 'تقدير النقد المتوفر = الرصيد الافتتاحي + الداخل − الخارج المسجل.'],
  [/صافي التدفق/, 'الداخل النقدي ناقص الخارج النقدي خلال الفترة.'],
  [/العمولة/, 'عمولة الموظف على أصناف القائمة حسب النسبة المحددة لكل صنف.'],
  [/الهدف/, 'الهدف المطلوب تحقيقه، ونسبة الإنجاز حتى الآن مع التوقع لنهاية الشهر.'],
  [/البيع المكمّل|ترقية/, 'بيع صنف مكمّل أو بديل أعلى قيمة مع الطلب الأساسي لرفع متوسط الفاتورة.'],
  [/إنتاجية الساعة/, 'المبيعات ÷ ساعات العمل — تقيس إنتاجية الموظف أو الوردية.'],
  [/جودة البيانات/, 'نسبة الأصناف ذات البيانات السليمة (سعر، تكلفة، قسم، باركود) في الكاشير.'],
  [/المحصّل/, 'المبالغ المستلمة فعلاً.'],
  [/عدد الفواتير/, 'عدد فواتير البيع ذات القيمة في الفترة.'],
  [/صافي المبيعات|إجمالي المبيعات|المبيعات/, 'قيمة المبيعات بعد الخصم وشاملة الضريبة ما لم يُذكر «قبل الضريبة».'],
  [/التكلفة/, 'تكلفة شراء الأصناف المباعة كما في الكاشير.']
];
function kpiHelp(root) {
  (root || document).querySelectorAll('.kpi > span:first-child:not([data-kh])').forEach(sp => {
    sp.dataset.kh = 1; const t = ((sp.firstChild && sp.firstChild.__ar) || sp.textContent || '').trim(); const h = KPI_HELP.find(([re]) => re.test(t));
    if (h) sp.insertAdjacentHTML('beforeend', `<i class="kh" tabindex="0" data-tip="${esc(h[1])}">؟</i>`);
  });
}
new MutationObserver(() => { clearTimeout(kpiHelp._t); kpiHelp._t = setTimeout(() => kpiHelp($('#view')), 60); }).observe(document.getElementById('view'), { childList: true, subtree: true });

if (S.D) { renderNav(); render(); } else renderNav();

/* ---------- تخصيص القائمة: إظهار/إخفاء الصفحات ---------- */
function uxCustomize() {
  const esc = s => String(s ?? '').replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const body = GROUPS.map(([id, t, ks]) => {
    const rows = ks.filter(k => k !== 'home' && canSeeKey(k)).map(k => {
      const hid = !!UX.hidden[k];
      return `<label class="uxc-row ${hid ? 'off' : ''}"><input type="checkbox" data-uxh="${k}" ${hid ? '' : 'checked'}><span class="uxc-ic">${HUBS[k] ? HUBS[k].i : (SOLO_I[k] || '•')}</span><span class="uxc-t">${esc(pTitle(k))}</span><span class="uxc-s">${hid ? 'مخفية' : 'ظاهرة'}</span></label>`;
    }).join('');
    return rows ? `<div class="uxc-grp"><div class="uxc-gh">${esc(t)}</div>${rows}</div>` : '';
  }).join('');
  modal(`<div class="uxc"><div class="uxc-head"><div><h3>⚙️ تخصيص القائمة الجانبية</h3><span class="mut">أزل العلامة لإخفاء الصفحة من القائمة — تقدر تعيدها في أي وقت من هنا</span></div><button class="ico-btn" id="uxcX">✕</button></div>
    <div class="uxc-body">${body}</div>
    <div class="uxc-foot"><button id="uxcAll">إظهار الكل</button><button class="pri" id="uxcDone">تم</button></div></div>`);
  const box = document.getElementById('mbox');
  box.addEventListener('change', e => {
    const c = e.target.closest('[data-uxh]'); if (!c) return;
    const k = c.dataset.uxh; if (c.checked) delete UX.hidden[k]; else UX.hidden[k] = 1;
    const row = c.closest('.uxc-row'); row.classList.toggle('off', !c.checked); row.querySelector('.uxc-s').textContent = c.checked ? 'ظاهرة' : 'مخفية';
    uxSave(); renderNav();
  });
  box.addEventListener('click', e => {
    if (e.target.id === 'uxcX' || e.target.id === 'uxcDone') { closeModal(); return; }
    if (e.target.id === 'uxcAll') { UX.hidden = {}; uxSave(); renderNav(); box.querySelectorAll('[data-uxh]').forEach(c => { c.checked = true; const r = c.closest('.uxc-row'); r.classList.remove('off'); r.querySelector('.uxc-s').textContent = 'ظاهرة'; }); toast('تم إظهار كل الصفحات'); }
  });
}
