'use strict';
/* PharmaDash — الصفحة الرئيسية: الشعار والترحيب وأزرار التنقل السريع مع موشن جرافيك */

NAV.unshift(['home', 'الرئيسية']);
NODATA.push('home');
TIER_PAGES.basic.push('home');

const HI = {
  today: '<path d="M13 2 4 14h7l-1 8 9-12h-7z"/>',
  salesKpi: '<path d="M3 3v18h18"/><path d="M7 15l4-4 3 3 5-6"/><circle cx="19" cy="8" r="1.5"/>',
  alerts: '<path d="M6 8a6 6 0 1 1 12 0c0 7 3 8 3 8H3s3-1 3-8"/><path d="M10 21a2 2 0 0 0 4 0"/>',
  offers: '<path d="M20.6 13.4 13.4 20.6a2 2 0 0 1-2.8 0L3 13V3h10l7.6 7.6a2 2 0 0 1 0 2.8z"/><circle cx="7.5" cy="7.5" r="1.5"/>',
  po: '<circle cx="9" cy="20" r="1.5"/><circle cx="18" cy="20" r="1.5"/><path d="M2 3h3l2.7 12.4a2 2 0 0 0 2 1.6h7.6a2 2 0 0 0 2-1.5L21 8H6"/>',
  stock: '<path d="M21 8 12 3 3 8v8l9 5 9-5z"/><path d="M3 8l9 5 9-5M12 13v8"/>',
  expiry: '<path d="M6 2h12M6 22h12M7 2c0 6 10 6 10 10S7 16 7 22M17 2c0 6-10 6-10 10"/>',
  employees: '<circle cx="9" cy="8" r="3.5"/><path d="M2 21c0-4 3-6.5 7-6.5s7 2.5 7 6.5"/><circle cx="17.5" cy="9" r="2.5"/><path d="M17 14.5c3 0 5 2 5 5"/>',
  incentives: '<circle cx="12" cy="9" r="6"/><path d="M8.5 14 7 22l5-3 5 3-1.5-8"/><path d="m10 9 1.5 1.5L14.5 7.5"/>',
  vat: '<path d="M5 2h14v20l-3-2-2 2-2-2-2 2-2-2-3 2z"/><path d="m9 15 6-6"/><circle cx="9.5" cy="9.5" r="1"/><circle cx="14.5" cy="14.5" r="1"/>',
  finance: '<rect x="2" y="6" width="20" height="14" rx="3"/><path d="M2 10h20"/><circle cx="17" cy="15" r="1.5"/><path d="M6 6V4h12v2"/>',
  audit: '<path d="M12 2 4 5v6c0 5 3.5 9.5 8 11 4.5-1.5 8-6 8-11V5z"/><path d="m8.5 12 2.5 2.5L16 9.5"/>',
  ai: '<path d="M12 3l1.8 4.7L18.5 9.5l-4.7 1.8L12 16l-1.8-4.7L5.5 9.5l4.7-1.8z"/><path d="M19 15l.8 2.2L22 18l-2.2.8L19 21l-.8-2.2L16 18l2.2-.8z"/>',
  crm: '<path d="M20.8 4.6a5.5 5.5 0 0 0-7.8 0L12 5.7l-1-1.1a5.5 5.5 0 0 0-7.8 7.8L12 21l8.8-8.6a5.5 5.5 0 0 0 0-7.8z"/><path d="M3 12h4l2-3 3 6 2-3h7"/>',
  settings: '<circle cx="12" cy="12" r="3"/><path d="M19.4 15a1.7 1.7 0 0 0 .3 1.8l.1.1a2 2 0 1 1-2.8 2.8l-.1-.1a1.7 1.7 0 0 0-1.8-.3 1.7 1.7 0 0 0-1 1.5V21a2 2 0 1 1-4 0v-.1a1.7 1.7 0 0 0-1.1-1.5 1.7 1.7 0 0 0-1.8.3l-.1.1a2 2 0 1 1-2.8-2.8l.1-.1a1.7 1.7 0 0 0 .3-1.8 1.7 1.7 0 0 0-1.5-1H3a2 2 0 1 1 0-4h.1a1.7 1.7 0 0 0 1.5-1.1 1.7 1.7 0 0 0-.3-1.8l-.1-.1a2 2 0 1 1 2.8-2.8l.1.1a1.7 1.7 0 0 0 1.8.3H9a1.7 1.7 0 0 0 1-1.5V3a2 2 0 1 1 4 0v.1a1.7 1.7 0 0 0 1 1.5 1.7 1.7 0 0 0 1.8-.3l.1-.1a2 2 0 1 1 2.8 2.8l-.1.1a1.7 1.7 0 0 0-.3 1.8V9a1.7 1.7 0 0 0 1.5 1H21a2 2 0 1 1 0 4h-.1a1.7 1.7 0 0 0-1.5 1z"/>',
  lock: '<rect x="5" y="11" width="14" height="10" rx="2"/><path d="M8 11V7a4 4 0 0 1 8 0v4"/>',
  refresh: '<path d="M21 12a9 9 0 1 1-2.6-6.4L21 8"/><path d="M21 3v5h-5"/>',
};
const ico = (k, cls = '') => `<svg class="${cls}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round">${HI[k] || HI.today}</svg>`;
const HOME_TILES = [
  ['today', 'مركز القرارات', 'قرارات اليوم مرتبة بالأثر', '#1A2D5A', '#2EB6E8'], ['salesKpi', 'مؤشرات المبيعات', 'KPIs ولوحات تفاعلية', '#0f766e', '#34d399'], ['alerts', 'التنبيهات', 'نواقص ورواكد وصلاحية', '#b91c1c', '#f97316'],
  ['offers', 'العروض والبيع المكمّل', 'Cross & Upselling', '#a16207', '#facc15'], ['po', 'أوامر الشراء', 'طلبيات ذكية للموردين', '#1d4ed8', '#60a5fa'], ['stock', 'المخزون', 'الدوران والتغطية', '#4338ca', '#a78bfa'],
  ['expiry', 'الصلاحية', 'التشغيلات القريبة', '#9f1239', '#fb7185'], ['employees', 'الموظفون', 'الأداء والأوقات', '#0e7490', '#22d3ee'], ['incentives', 'الحوافز والعمولات', 'أهداف وعمولة الأصناف', '#a16207', '#C9A227'],
  ['vat', 'الإقرار الضريبي', 'القيمة المضافة', '#334155', '#94a3b8'], ['finance', 'الأرباح والمصروفات', 'قائمة الدخل', '#15803d', '#86efac'], ['audit', 'التدقيق ومنع الهدر', 'الحذف والتعديلات', '#7c2d12', '#fb923c'],
  ['crm', 'العملاء وتذكير الصرف', 'المرضى المزمنون', '#be185d', '#f9a8d4'], ['ai', 'المساعد الذكي', 'اسأل عن صيدليتك', '#6d28d9', '#c4b5fd'], ['settings', 'الإعدادات', 'الهوية ومصدر البيانات', '#475569', '#cbd5e1'],
];
const greet = () => { const h = new Date().getHours(); return h < 12 ? 'صباح الخير' : h < 17 ? 'نهارك سعيد' : 'مساء الخير'; };
const nowTxt = () => new Date().toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit', second: '2-digit', hourCycle: 'h23' });

function homeStats() {
  if (!S.D) return null;
  try {
    const d = S.D.maxD, m = S.mode; S.mode = 'real';
    let st; try { st = inRange(d, d, salesStats); } finally { S.mode = m; }
    const mst = (() => { const mm = S.mode; S.mode = 'real'; try { return inRange(d.slice(0, 8) + '01', d, salesStats); } finally { S.mode = mm; } })();
    const urgent = alertsList().filter(a => a.sev === 'عاجل').length, tasks = (S.tasks || []).filter(t => t.status !== 'done').length;
    return [['مبيعات آخر يوم', st.net, 'ر.س', d], ['فواتير آخر يوم', st.n, '', 'متوسط ' + f2(st.atv) + ' ر.س'], ['مبيعات الشهر', mst.net, 'ر.س', 'هامش ' + pc(mst.gpm)], ['تنبيهات عاجلة', urgent, '', 'مهام مفتوحة ' + tasks]];
  } catch (e) { window.api.log && window.api.log('home ' + e.message); return null; }
}

PAGES.home = {
  html() {
    const s = S.set, ST = homeStats(), name = s.pharmacy || 'صيدليتك';
    const caps = [[8, 18, 0, 46, 14], [78, 12, 2, 38, 18], [64, 70, 4, 30, 16], [20, 72, 1, 26, 20], [90, 55, 3, 22, 13], [40, 8, 5, 20, 22]];
    const plus = [[30, 30, 1, 18], [86, 32, 3, 14], [52, 82, 2, 16], [12, 48, 4, 12]];
    return `<div class="home">
      <section class="hero">
        <div class="hero-bg"></div>
        ${caps.map(([x, y, dl, w, du], i) => `<svg class="flt cap" style="left:${x}%;top:${y}%;width:${w}px;animation-delay:-${dl}s;animation-duration:${du}s" viewBox="0 0 40 16"><rect x="1" y="1" width="38" height="14" rx="7" fill="none" stroke="currentColor" stroke-width="1.6"/><path d="M20 1v14" stroke="currentColor" stroke-width="1.6"/><rect x="1" y="1" width="19" height="14" rx="7" fill="currentColor" opacity=".35"/></svg>`).join('')}
        ${plus.map(([x, y, dl, w]) => `<svg class="flt pls" style="left:${x}%;top:${y}%;width:${w}px;animation-delay:-${dl}s" viewBox="0 0 20 20"><path d="M7 1h6v6h6v6h-6v6H7v-6H1V7h6z" fill="currentColor"/></svg>`).join('')}
        <svg class="ecg" viewBox="0 0 1200 120" preserveAspectRatio="none"><path d="M0 70 H300 l20-30 20 60 25-95 25 115 20-50 h220 l15-20 15 40 15-20 H900 l20-30 20 60 25-95 25 115 20-50 H1200"/></svg>
        <div class="hero-in">
          <div class="logo-wrap"><span class="ring r1"></span><span class="ring r2"></span><div class="logo">${s.logo ? `<img src="${esc(s.logo)}" alt="">` : `<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M9 2h6v7h7v6h-7v7H9v-7H2V9h7z"/></svg>`}</div></div>
          <div class="hello"><h1 class="shine">مرحباً</h1><div class="hsub">${greet()} — <b>${esc(name)}</b></div><div class="hdate"><span>${new Date().toLocaleDateString('ar-SA-u-ca-gregory-nu-latn', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}</span><span class="dot"></span><span>${hijri(TODAY)}</span><span class="dot"></span><span id="hClock">${nowTxt()}</span></div></div>
        </div>
      </section>
      ${ST ? `<section class="hstats">${ST.map(([l, v, u, sub], i) => `<div class="hst" style="--d:${i * 90 + 250}ms"><span>${l}</span><b data-count="${+v || 0}" data-dec="${u ? 0 : 0}">0</b>${u ? `<em>${u}</em>` : ''}<i>${esc(sub)}</i></div>`).join('')}</section>` : `<section class="hstats empty-st"><div class="hst" style="--d:250ms;flex:1"><span>لا توجد بيانات محمّلة بعد</span><b style="font-size:18px">اضغط «تحديث البيانات» لقراءة نسخة أوريجا</b></div></section>`}
      <h3 class="htitle">الوصول السريع</h3>
      <section class="tiles">${HOME_TILES.map(([k, t, d, c1, c2], i) => { const lock = S.lic.active && typeof allowed === 'function' && !allowed(k); return `<button class="tile" data-page="${k}" style="--c1:${c1};--c2:${c2};--d:${i * 55 + 350}ms"><span class="tic">${ico(lock ? 'lock' : k)}</span><b>${t}</b><small>${lock ? 'غير متاح في باقتك' : d}</small><span class="arr">←</span></button>`; }).join('')}</section>
      <section class="hfoot"><span>${S.raw && S.raw.meta ? `آخر قراءة للبيانات: ${new Date(S.raw.meta.loadedAt).toLocaleString('ar-SA-u-nu-latn')}` : 'لم تُقرأ البيانات بعد'}</span><button class="sm pri" id="homeRefresh">${ico('refresh', 'mini')} تحديث البيانات</button></section>
    </div>`;
  },
  after() {
    const red = window.matchMedia && matchMedia('(prefers-reduced-motion: reduce)').matches;
    document.querySelectorAll('.hst b[data-count]').forEach((el, i) => { const to = +el.dataset.count, t0 = performance.now() + i * 90 + 300, dur = red ? 1 : 1300;
      const step = now => { const k = Math.max(0, Math.min(1, (now - t0) / dur)), e = 1 - Math.pow(1 - k, 3); el.textContent = fm(to * e); if (k < 1 && el.isConnected) requestAnimationFrame(step); }; requestAnimationFrame(step); });
    clearInterval(S._homeClk); S._homeClk = setInterval(() => { const c = document.getElementById('hClock'); if (!c) return clearInterval(S._homeClk); c.textContent = nowTxt(); }, 1000);
  }
};

const _renderH = render;
render = function () {
  if (S.page !== 'home') { clearInterval(S._homeClk); return _renderH(); }
  for (const k in S.charts) S.charts[k].destroy(); S.charts = {}; S.tables = {};
  $('#pageTitle').textContent = 'الرئيسية'; $('#modeSeg').style.visibility = 'hidden';
  $('#view').innerHTML = PAGES.home.html(); PAGES.home.after(); $('#view').scrollTop = 0;
  if ($('#hijri')) $('#hijri').textContent = '';
};
document.addEventListener('click', e => { if (e.target.closest('#homeRefresh')) { document.getElementById('btnRefresh').click(); } else if (e.target.closest('.brand')) go('home'); }, true);
S.page = 'home';
renderNav(); render();
