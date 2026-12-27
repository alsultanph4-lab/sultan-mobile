'use strict';
/* تطبيق جوال صيدلية السلطان — يقرأ data.json (ملخصات محسوبة) ويعرضها بتنقّل مجموعات */
(() => {
  const $ = s => document.querySelector(s);
  const fm = (n, d = 0) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = n => (n == null || isNaN(n)) ? '—' : (n * 100).toFixed(1) + '%';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kpi = (l, v, cls, s) => `<div class="kpi ${cls || ''}"><div class="l">${l}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  const card = (t, body) => `<div class="card"><h3>${t}</h3>${body}</div>`;
  const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  const mName = m => { if (!m) return ''; const [y, mo] = m.split('-'); return (MN[+mo - 1] || m) + ' ' + y; };
  let D = null, GROUP = 'home', SUB = {};

  /* المجموعات وصفحاتها الفرعية */
  const GROUPS = {
    home: { subs: null },
    day: { subs: [['daily', 'اليومية'], ['decisions', 'القرارات'], ['alerts', 'التنبيهات'], ['overview', 'نظرة عامة']] },
    sales: { subs: [['kpi', 'المؤشرات'], ['items', 'الأصناف'], ['returns', 'المردود'], ['offers', 'العروض'], ['crm', 'العملاء'], ['team', 'الموظفون']] },
    was: { subs: [['wasar', 'المستحقات'], ['nupco', 'سعر نوبكو'], ['wsales', 'مبيعات وصفتي']] }
  };

  /* ---------- جلب البيانات ---------- */
  async function load() {
    try {
      const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' }); if (!r.ok) throw 0;
      D = await r.json(); try { localStorage.setItem('sultan_data', JSON.stringify(D)); } catch (e) { } $('#offline').style.display = 'none';
    } catch (e) {
      const c = localStorage.getItem('sultan_data');
      if (c) { D = JSON.parse(c); $('#offline').style.display = 'block'; }
      else { $('#load').innerHTML = '<div class="empty">تعذّر تحميل البيانات.<br>تأكد من الإنترنت.<br><br><button class="rfs" style="background:var(--navy);color:#fff;padding:10px 18px;border-radius:10px" onclick="location.reload()">إعادة المحاولة</button></div>'; return; }
    }
    $('#phName').textContent = D.pharmacy || 'صيدلية السلطان';
    $('#perLbl').textContent = (D.period && D.period.label) || 'الفترة';
    $('#perRange').textContent = D.period ? `${D.period.from} ← ${D.period.to}` : '';
    if (D.generatedAt) $('#updated').textContent = 'آخر تحديث للبيانات: ' + new Date(D.generatedAt).toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' });
    render(); $('#load').style.display = 'none';
  }

  /* ---------- رسم خطي SVG ---------- */
  function lineChart(id, pts, labels) {
    const el = document.getElementById(id); if (!el || !pts || !pts.length) return;
    const W = el.clientWidth || 340, H = 150, pad = { l: 6, r: 6, t: 12, b: 20 }, max = Math.max(...pts, 1), n = pts.length;
    const x = i => pad.l + (n === 1 ? (W - pad.l - pad.r) / 2 : i * (W - pad.l - pad.r) / (n - 1));
    const y = v => pad.t + (1 - v / max) * (H - pad.t - pad.b);
    const line = pts.map((v, i) => (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ');
    const area = `M${x(0).toFixed(1)} ${y(pts[0]).toFixed(1)} ` + pts.map((v, i) => 'L' + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ') + ` L${x(n - 1).toFixed(1)} ${H - pad.b} L${x(0).toFixed(1)} ${H - pad.b} Z`;
    const step = Math.ceil(n / 6); let lbl = '';
    labels.forEach((t, i) => { if (i % step === 0 || i === n - 1) lbl += `<text x="${x(i).toFixed(1)}" y="${H - 5}" font-size="9" fill="#5b6b86" text-anchor="middle">${esc(t)}</text>`; });
    el.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.innerHTML = `<defs><linearGradient id="g_${id}" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2EB6E8" stop-opacity=".25"/><stop offset="1" stop-color="#2EB6E8" stop-opacity="0"/></linearGradient></defs><path d="${area}" fill="url(#g_${id})"/><path d="${line}" fill="none" stroke="#1A2D5A" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>${pts.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.5" fill="#1A2D5A"/>`).join('')}${lbl}`;
  }

  /* ---------- صفحات ---------- */
  const sevIc = s => s === 'عاجل' ? ['🔴', '#fde2de'] : s === 'مهم' ? ['🟠', '#fdf0d8'] : ['🔵', '#e2f4fc'];
  const alRow = a => { const [ic, bg] = sevIc(a.sev); return `<div class="al"><div class="ic" style="background:${bg}">${ic}</div><div class="tx"><b>${esc(a.type)}: ${esc(a.item)}</b><div class="d">${esc(a.det)}</div>${a.act ? `<div class="a">◂ ${esc(a.act)}</div>` : ''}</div></div>`; };

  const PAGES = {
    home() {
      const o = D.overview || {};
      return `<div class="kgrid">${kpi('صافي المبيعات', fm(o.netSales) + ' ر.س', 'hl', 'هامش ' + pc(o.margin))}${kpi('مجمل الربح', fm(o.profit) + ' ر.س', 'good')}${kpi('عدد الفواتير', fm(o.invoices), '', 'متوسط ' + fm(o.basket, 1) + ' ر.س')}${kpi('المرتجعات', fm(o.returns) + ' ر.س', o.returnsPct > .03 ? 'warn' : '', pc(o.returnsPct))}${kpi('المخزون (تكلفة)', fm(o.stockCost) + ' ر.س', '', 'بيع ' + fm(o.stockRetail))}${kpi('مخزون راكد', fm(o.deadStock) + ' ر.س', o.deadStock ? 'warn' : '')}${kpi('نافد عليه طلب', fm(o.outCount), o.outCount ? 'bad' : '', 'صنف')}${kpi('قرب النفاد', fm(o.lowCount), o.lowCount ? 'warn' : '', 'صنف')}</div>
        ${card('المبيعات اليومية', `<svg class="chart" id="chHome"></svg>`)}`;
    },
    // ===== اليوم =====
    day_daily() {
      const d = D.daily || {};
      return `<div class="kgrid">${kpi('مبيعات اليوم', fm(d.net) + ' ر.س', 'hl', d.date || '')}${kpi('فواتير اليوم', fm(d.invoices))}${kpi('نقداً', fm(d.cash) + ' ر.س', 'good')}${kpi('شبكة', fm(d.card) + ' ر.س')}</div>
        ${card('مبيعات الفترة يومياً', `<svg class="chart" id="chDay"></svg>`)}
        ${card('آخر الأيام', ((D.salesDaily || []).slice(-10).reverse().map(x => `<div class="row"><div class="n"><b>${esc(x.d)}</b></div><div class="amt">${fm(x.v)} ر.س</div></div>`).join('')) || '<div class="empty">لا بيانات</div>')}`;
    },
    day_decisions() {
      const L = (D.alerts || []).slice(0, 8);
      return `<div class="kgrid">${kpi('قرارات عاجلة', fm((D.alerts || []).filter(a => a.sev === 'عاجل').length), 'bad')}${kpi('إجمالي القرارات', fm((D.alerts || []).length))}</div>
        ${card('أهم القرارات اليوم (حسب الأثر)', L.length ? L.map(alRow).join('') : '<div class="empty">لا قرارات عاجلة 👍</div>')}`;
    },
    day_alerts() {
      const L = D.alerts || [], urg = L.filter(a => a.sev === 'عاجل').length;
      return `<div class="kgrid">${kpi('عاجل', fm(urg), urg ? 'bad' : '')}${kpi('إجمالي التنبيهات', fm(L.length))}</div>
        ${card('كل التنبيهات', L.length ? L.map(alRow).join('') : '<div class="empty">لا تنبيهات 👍</div>')}`;
    },
    day_overview() { return PAGES.home(); },
    // ===== المبيعات والعملاء =====
    sales_kpi() {
      const k = D.salesKpi || {}, o = D.overview || {};
      return `<div class="kgrid">${kpi('صافي المبيعات', fm(k.net) + ' ر.س', 'hl')}${kpi('مجمل الربح', fm(k.profit) + ' ر.س', 'good', 'هامش ' + pc(k.margin))}${kpi('عدد الفواتير', fm(k.invoices))}${kpi('متوسط الفاتورة', fm(k.basket, 1) + ' ر.س')}${kpi('أصناف/فاتورة (UPT)', fm(k.upt, 1))}${kpi('نسبة المرتجع', pc(k.returnsPct), k.returnsPct > .03 ? 'warn' : '')}${kpi('المشتريات', fm(o.purchases) + ' ر.س')}${kpi('صافي الضريبة', fm(o.taxNet) + ' ر.س')}</div>
        ${card('المبيعات اليومية', `<svg class="chart" id="chKpi"></svg>`)}`;
    },
    sales_items() {
      const t = D.topItems || [];
      return `${card('الأعلى مبيعاً', t.length ? t.map((x, i) => `<div class="row"><div class="rank">${i + 1}</div><div class="n"><b>${esc(x.name)}</b><i>الكمية ${fm(x.qty)} · ربح ${fm(x.profit)} ر.س</i></div><div class="amt g">${fm(x.sales)}</div></div>`).join('') : '<div class="empty">لا بيانات</div>')}`;
    },
    sales_returns() {
      const r = D.returns || {};
      return `<div class="kgrid">${kpi('عدد المرتجعات', fm(r.count), r.count ? 'warn' : '')}${kpi('قيمة المرتجعات', fm(r.value) + ' ر.س', 'bad')}${kpi('نسبة المرتجع', pc(r.pct), r.pct > .03 ? 'warn' : '')}</div>
        ${card('أعلى الأصناف مردوداً', (r.top || []).length ? (r.top).map(x => `<div class="row"><div class="n"><b>${esc(x.name)}</b><i>الكمية ${fm(x.qty)}</i></div><div class="amt r">${fm(x.value)} ر.س</div></div>`).join('') : '<div class="empty">لا مرتجعات 👍</div>')}`;
    },
    sales_offers() {
      const f = D.offers || {};
      const pills = `<div class="kgrid" style="grid-template-columns:repeat(3,1fr)">${['نجوم', f.stars, 'star'].length && ''}
        <div class="pill"><b style="color:var(--gold)">${fm(f.stars)}</b><i>نجوم</i></div>
        <div class="pill"><b>${fm(f.horse)}</b><i>هامش ضعيف</i></div>
        <div class="pill"><b style="color:#6b46c1">${fm(f.puzzle)}</b><i>ربحي قليل البيع</i></div>
        <div class="pill"><b style="color:var(--bad)">${fm(f.dog)}</b><i>راكد/ضعيف</i></div>
        <div class="pill"><b style="color:var(--bad)">${fm(f.expiring)}</b><i>قرب انتهاء</i></div></div>`;
      const cross = (f.cross || []).length ? card('البيع المكمّل (إذا صُرف… اقترح)', (f.cross).map(c => `<div class="row"><div class="n"><b>${esc(c.item)}</b><i>${(c.comps || []).map(esc).join(' · ') || '—'}</i></div></div>`).join('')) : '';
      return pills + cross;
    },
    sales_crm() {
      const c = D.crm || {};
      return `<div class="kgrid">${kpi('إجمالي الآجل', fm(c.creditTotal) + ' ر.س', 'hl', 'غير محصّل')}${kpi('عدد العملاء المدينين', fm(c.customers))}</div>
        ${card('أعلى العملاء رصيداً', (c.top || []).length ? (c.top).map(x => `<div class="row"><div class="n"><b>${esc(x.name)}</b></div><div class="amt">${fm(x.balance)} ر.س</div></div>`).join('') : '<div class="empty">لا أرصدة آجلة</div>')}`;
    },
    sales_team() {
      const e = D.employees || [];
      return `${card('لوحة ترتيب الموظفين', e.length ? e.map((o, i) => `<div class="row"><div class="rank">${i + 1}</div><div class="n"><b>${esc(o.name)}</b><i>درجة ${fm(o.score)} · ${fm(o.invoices)} فاتورة · هامش ${pc(o.margin)}</i></div><div class="amt g">${fm(o.net)}</div></div>`).join('') : '<div class="empty">لا بيانات موظفين</div>')}`;
    },
    // ===== وصفتي =====
    was_wasar() {
      const w = D.wasfaty || {};
      return `<div class="kgrid">${kpi('المستحق من وصفتي', fm(w.due) + ' ر.س', 'hl', 'المتبقي')}${kpi('المحصّل', fm(w.collected) + ' ر.س', 'good')}${kpi('المرفوض/المخصوم', fm(w.rejected) + ' ر.س', w.rejected ? 'warn' : '')}${kpi('عدد الأشهر', fm((w.months || []).length))}</div>
        ${card('المستحقات شهرياً', (w.months || []).length ? `<div class="barlist">${(w.months).slice().reverse().map(m => { const tot = m.claim || 1; return `<div><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px"><b>${esc(mName(m.m))}</b><span class="mut">مستحق ${fm(m.claim)} · متبقٍ ${fm(m.out)}</span></div><div class="bar"><div class="tr"><div class="fl" style="width:${Math.min(100, (m.col / tot) * 100).toFixed(0)}%;background:linear-gradient(90deg,#12805a,#0c6b3c)"></div></div><div class="vv">${pc(m.claim ? m.col / m.claim : 0)}</div></div></div>`; }).join('')}</div>` : '<div class="empty">لا بيانات</div>')}`;
    },
    was_nupco() {
      const nu = D.nupco || {}, mx = Math.max(nu.pub || 0, nu.oreg || 0, nu.nup || 0, 1);
      const bar = (l, v, col) => `<div class="bar"><div class="lb">${l}</div><div class="tr"><div class="fl" style="width:${((v || 0) / mx * 100).toFixed(0)}%;background:${col}"></div></div><div class="vv">${fm(v)}</div></div>`;
      return `<div class="kgrid">${kpi('سعر الجمهور', fm(nu.pub) + ' ر.س', 'hl')}${kpi('تكلفة أوريجا', fm(nu.oreg) + ' ر.س')}${kpi('تكلفة نوبكو', fm(nu.nup) + ' ر.س', nu.cov < .999 ? 'warn' : '', 'تغطية ' + pc(nu.cov))}${kpi('الفرق (أوريجا−نوبكو)', fm(nu.diffOregNup) + ' ر.س', (nu.diffOregNup || 0) >= 0 ? 'good' : 'bad')}</div>
        ${card('مقارنة الأسعار', `<div class="barlist">${bar('الجمهور', nu.pub, 'linear-gradient(90deg,#2EB6E8,#1A2D5A)')}${bar('أوريجا', nu.oreg, 'linear-gradient(90deg,#C9A227,#a8851a)')}${bar('نوبكو', nu.nup, 'linear-gradient(90deg,#12805a,#0c6b3c)')}</div>`)}`;
    },
    was_wsales() {
      const w = D.wasfatySales || {};
      return `<div class="kgrid">${kpi('عدد الوصفات', fm(w.count), 'hl')}${kpi('قيمة المصروف', fm(w.value) + ' ر.س')}${kpi('تكلفة المصروف', fm(w.cost) + ' ر.س')}</div>
        ${card('مبيعات وصفتي يومياً', `<svg class="chart" id="chWS"></svg>`)}`;
    }
  };

  /* ---------- عرض ---------- */
  function curSub() { const g = GROUPS[GROUP]; if (!g.subs) return null; return SUB[GROUP] || g.subs[0][0]; }
  function pageKey() { const s = curSub(); return s ? GROUP + '_' + s : GROUP; }
  function render() {
    // شريط التبويبات الفرعية
    const g = GROUPS[GROUP], sn = $('#subnav');
    if (g.subs) { const cs = curSub(); sn.style.display = 'flex'; sn.innerHTML = g.subs.map(([k, l]) => `<button class="${k === cs ? 'on' : ''}" data-sub="${k}">${l}</button>`).join(''); }
    else sn.style.display = 'none';
    const fn = PAGES[pageKey()] || PAGES.home;
    $('#content').innerHTML = fn();
    // الرسوم
    const sd = (D.salesDaily || []); const pts = sd.map(x => x.v), lbs = sd.map(x => x.d);
    const key = pageKey();
    if (key === 'home' || key === 'day_overview') lineChart('chHome', pts, lbs);
    if (key === 'day_daily') lineChart('chDay', pts, lbs);
    if (key === 'sales_kpi') lineChart('chKpi', pts, lbs);
    if (key === 'was_wsales') { const ws = (D.wasfatySales && D.wasfatySales.daily) || []; lineChart('chWS', ws.map(x => x.v), ws.map(x => x.d)); }
    window.scrollTo(0, 0);
  }

  /* ---------- أحداث ---------- */
  $('#nav').addEventListener('click', e => { const b = e.target.closest('button[data-g]'); if (!b) return; GROUP = b.dataset.g; document.querySelectorAll('.nav button').forEach(x => x.classList.toggle('on', x === b)); render(); });
  $('#subnav').addEventListener('click', e => { const b = e.target.closest('button[data-sub]'); if (!b) return; SUB[GROUP] = b.dataset.sub; render(); });
  $('#btnRf').addEventListener('click', () => { $('#btnRf').textContent = '…'; load().then(() => $('#btnRf').textContent = '↻ تحديث'); });
  window.addEventListener('resize', () => { if (D) render(); });

  load();
})();
