'use strict';
/* تطبيق جوال صيدلية السلطان — يقرأ data.json (ملخصات محسوبة من جهاز الصيدلية) ويعرضها */
(() => {
  const $ = s => document.querySelector(s);
  const fm = (n, d = 0) => (n == null || isNaN(n)) ? '—' : Number(n).toLocaleString('en-US', { minimumFractionDigits: d, maximumFractionDigits: d });
  const pc = n => (n == null || isNaN(n)) ? '—' : (n * 100).toFixed(1) + '%';
  const esc = s => String(s == null ? '' : s).replace(/[&<>"]/g, c => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
  const kpi = (l, v, cls, s) => `<div class="kpi ${cls || ''}"><div class="l">${l}</div><div class="v">${v}</div>${s ? `<div class="s">${s}</div>` : ''}</div>`;
  let DATA = null;

  /* ---------- جلب البيانات (الشبكة أولاً ثم المحفوظة) ---------- */
  async function load(force) {
    try {
      const r = await fetch('data.json?t=' + Date.now(), { cache: 'no-store' });
      if (!r.ok) throw new Error(r.status);
      DATA = await r.json();
      try { localStorage.setItem('sultan_data', JSON.stringify(DATA)); } catch (e) { }
      $('#offline').style.display = 'none';
    } catch (e) {
      const cached = localStorage.getItem('sultan_data');
      if (cached) { DATA = JSON.parse(cached); $('#offline').style.display = 'block'; }
      else { $('#load').innerHTML = '<div class="empty">تعذّر تحميل البيانات.<br>تأكد من اتصال الإنترنت ثم أعد المحاولة.<br><br><button class="rfs" style="background:var(--navy);color:#fff;padding:10px 18px;border-radius:10px" onclick="location.reload()">إعادة المحاولة</button></div>'; return; }
    }
    render();
    $('#load').style.display = 'none';
  }

  /* ---------- رسم بياني بسيط (SVG) ---------- */
  function lineChart(el, pts, labels) {
    if (!pts || !pts.length) { el.innerHTML = ''; return; }
    const W = el.clientWidth || 340, H = 150, pad = { l: 6, r: 6, t: 12, b: 20 };
    const max = Math.max(...pts, 1), n = pts.length;
    const x = i => pad.l + (n === 1 ? (W - pad.l - pad.r) / 2 : i * (W - pad.l - pad.r) / (n - 1));
    const y = v => pad.t + (1 - v / max) * (H - pad.t - pad.b);
    let d = '', area = '';
    pts.forEach((v, i) => { d += (i ? 'L' : 'M') + x(i).toFixed(1) + ' ' + y(v).toFixed(1) + ' '; });
    area = `M${x(0).toFixed(1)} ${y(pts[0]).toFixed(1)} ` + pts.map((v, i) => 'L' + x(i).toFixed(1) + ' ' + y(v).toFixed(1)).join(' ') + ` L${x(n - 1).toFixed(1)} ${H - pad.b} L${x(0).toFixed(1)} ${H - pad.b} Z`;
    const step = Math.ceil(n / 6);
    let lbl = '';
    labels.forEach((t, i) => { if (i % step === 0 || i === n - 1) lbl += `<text x="${x(i).toFixed(1)}" y="${H - 5}" font-size="9" fill="#5b6b86" text-anchor="middle">${esc(t)}</text>`; });
    el.setAttribute('viewBox', `0 0 ${W} ${H}`);
    el.innerHTML = `<defs><linearGradient id="g1" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="#2EB6E8" stop-opacity=".25"/><stop offset="1" stop-color="#2EB6E8" stop-opacity="0"/></linearGradient></defs>
      <path d="${area}" fill="url(#g1)"/><path d="${d}" fill="none" stroke="#1A2D5A" stroke-width="2.5" stroke-linejoin="round" stroke-linecap="round"/>
      ${pts.map((v, i) => `<circle cx="${x(i).toFixed(1)}" cy="${y(v).toFixed(1)}" r="2.5" fill="#1A2D5A"/>`).join('')}${lbl}`;
  }

  /* ---------- العرض ---------- */
  function render() {
    const d = DATA, o = d.overview || {};
    $('#phName').textContent = d.pharmacy || 'صيدلية السلطان';
    $('#perLbl').textContent = (d.period && d.period.label) || 'الفترة';
    $('#perRange').textContent = d.period ? `${d.period.from} ← ${d.period.to}` : '';

    // الرئيسية
    $('#homeKpis').innerHTML =
      kpi('صافي المبيعات', fm(o.netSales) + ' ر.س', 'hl', 'هامش ' + pc(o.margin)) +
      kpi('مجمل الربح', fm(o.profit) + ' ر.س', 'good') +
      kpi('عدد الفواتير', fm(o.invoices), '', 'متوسط ' + fm(o.basket, 1) + ' ر.س') +
      kpi('المرتجعات', fm(o.returns) + ' ر.س', o.returnsPct > .03 ? 'warn' : '', pc(o.returnsPct)) +
      kpi('نافد عليه طلب', fm(o.outCount), o.outCount ? 'bad' : '', 'صنف') +
      kpi('قرب النفاد', fm(o.lowCount), o.lowCount ? 'warn' : '', 'صنف');
    lineChart($('#chHome'), (d.salesDaily || []).map(x => x.v), (d.salesDaily || []).map(x => x.d));

    // المبيعات
    $('#salesKpis').innerHTML =
      kpi('صافي المبيعات', fm(o.netSales) + ' ر.س', 'hl') +
      kpi('مجمل الربح', fm(o.profit) + ' ر.س', 'good', 'هامش ' + pc(o.margin)) +
      kpi('المشتريات', fm(o.purchases) + ' ر.س') +
      kpi('وصفتي (تسجيل)', fm(o.wasfatyCount), '', 'تكلفة ' + fm(o.wasfatyCost) + ' ر.س') +
      kpi('المخزون (تكلفة)', fm(o.stockCost) + ' ر.س', '', 'بيع ' + fm(o.stockRetail)) +
      kpi('صافي الضريبة', fm(o.taxNet) + ' ر.س');
    $('#topItems').innerHTML = (d.topItems || []).length ? (d.topItems).map(t =>
      `<div class="row"><div class="n"><b>${esc(t.name)}</b><i>الكمية ${fm(t.qty)} · ربح ${fm(t.profit)} ر.س</i></div><div class="amt g">${fm(t.sales)}</div></div>`).join('') : '<div class="empty">لا بيانات</div>';

    // النواقص والتنبيهات
    const urg = (d.alerts || []).filter(a => a.sev === 'عاجل').length;
    $('#alKpis').innerHTML =
      kpi('تنبيهات عاجلة', fm(urg), urg ? 'bad' : '', 'تحتاج إجراءً فورياً') +
      kpi('إجمالي التنبيهات', fm((d.alerts || []).length)) +
      kpi('نافد عليه طلب', fm(o.outCount), o.outCount ? 'bad' : '') +
      kpi('قرب النفاد', fm(o.lowCount), o.lowCount ? 'warn' : '');
    const sevIc = s => s === 'عاجل' ? ['🔴', '#fde2de'] : s === 'مهم' ? ['🟠', '#fdf0d8'] : ['🔵', '#e2f4fc'];
    $('#alertsList').innerHTML = (d.alerts || []).length ? (d.alerts).map(a => { const [ic, bg] = sevIc(a.sev); return `<div class="al"><div class="ic" style="background:${bg}">${ic}</div><div class="tx"><b>${esc(a.type)}: ${esc(a.item)}</b><div class="d">${esc(a.det)}</div><div class="a">◂ ${esc(a.act)}</div></div></div>`; }).join('') : '<div class="empty">لا توجد تنبيهات 👍</div>';
    $('#shortList').innerHTML = (d.shortages || []).length ? (d.shortages).map(s =>
      `<div class="row"><div class="n"><b>${esc(s.name)}</b><i>يُباع ${fm(s.vel, 1)} يومياً · يكفي ${fm(s.cover)} يوم</i></div><div class="amt">${esc(s.suggest)}</div></div>`).join('') : '<div class="empty">لا نواقص 👍</div>';

    // المستحقات
    const w = d.wasfaty || {};
    $('#waKpis').innerHTML =
      kpi('المستحق من وصفتي', fm(w.due) + ' ر.س', 'hl', 'المتبقي') +
      kpi('المحصّل', fm(w.collected) + ' ر.س', 'good') +
      kpi('المرفوض/المخصوم', fm(w.rejected) + ' ر.س', w.rejected ? 'warn' : '') +
      kpi('عدد الأشهر', fm((w.months || []).length));
    $('#waMonths').innerHTML = (w.months || []).length ? `<div class="barlist">${(w.months).slice().reverse().map(m => {
      const tot = m.claim || 1; return `<div><div style="display:flex;justify-content:space-between;font-size:12px;margin-bottom:3px"><b>${esc(mName(m.m))}</b><span class="mut">مستحق ${fm(m.claim)} · متبقٍ ${fm(m.out)}</span></div><div class="bar"><div class="tr"><div class="fl" style="width:${Math.min(100, (m.col / tot) * 100).toFixed(0)}%;background:linear-gradient(90deg,#12805a,#0c6b3c)"></div></div><div class="vv">${pc(m.claim ? m.col / m.claim : 0)}</div></div></div>`;
    }).join('')}</div>` : '<div class="empty">لا بيانات مستحقات</div>';

    // سعر نوبكو
    const nu = d.nupco || {};
    $('#nupKpis').innerHTML =
      kpi('سعر الجمهور', fm(nu.pub) + ' ر.س', 'hl', 'مبيعات وصفتي') +
      kpi('تكلفة أوريجا', fm(nu.oreg) + ' ر.س') +
      kpi('تكلفة نوبكو', fm(nu.nup) + ' ر.س', nu.cov < .999 ? 'warn' : '', 'تغطية ' + pc(nu.cov)) +
      kpi('الفرق (أوريجا−نوبكو)', fm(nu.diffOregNup) + ' ر.س', (nu.diffOregNup || 0) >= 0 ? 'good' : 'bad');
    const mx = Math.max(nu.pub || 0, nu.oreg || 0, nu.nup || 0, 1);
    const bar = (l, v, col) => `<div class="bar"><div class="lb">${l}</div><div class="tr"><div class="fl" style="width:${((v || 0) / mx * 100).toFixed(0)}%;background:${col}"></div></div><div class="vv">${fm(v)}</div></div>`;
    $('#nupBars').innerHTML = bar('الجمهور', nu.pub, 'linear-gradient(90deg,#2EB6E8,#1A2D5A)') + bar('أوريجا', nu.oreg, 'linear-gradient(90deg,#C9A227,#a8851a)') + bar('نوبكو', nu.nup, 'linear-gradient(90deg,#12805a,#0c6b3c)');

    // آخر تحديث
    if (d.generatedAt) { const dt = new Date(d.generatedAt); $('#updated').textContent = 'آخر تحديث للبيانات: ' + dt.toLocaleString('ar-SA', { dateStyle: 'medium', timeStyle: 'short' }); }
  }

  const MN = ['يناير', 'فبراير', 'مارس', 'أبريل', 'مايو', 'يونيو', 'يوليو', 'أغسطس', 'سبتمبر', 'أكتوبر', 'نوفمبر', 'ديسمبر'];
  function mName(m) { if (!m) return ''; const [y, mo] = m.split('-'); return (MN[+mo - 1] || m) + ' ' + y; }

  /* ---------- التنقل ---------- */
  $('#nav').addEventListener('click', e => {
    const b = e.target.closest('button[data-p]'); if (!b) return;
    document.querySelectorAll('.nav button').forEach(x => x.classList.toggle('on', x === b));
    document.querySelectorAll('.page').forEach(p => p.classList.toggle('on', p.id === 'p-' + b.dataset.p));
    if (DATA) lineChart($('#chHome'), (DATA.salesDaily || []).map(x => x.v), (DATA.salesDaily || []).map(x => x.d));
    window.scrollTo(0, 0);
  });
  $('#btnRf').addEventListener('click', () => { $('#btnRf').textContent = '…'; load(true).then(() => $('#btnRf').textContent = '↻ تحديث'); });
  window.addEventListener('resize', () => { if (DATA && $('#p-home').classList.contains('on')) lineChart($('#chHome'), (DATA.salesDaily || []).map(x => x.v), (DATA.salesDaily || []).map(x => x.d)); });

  load();
})();
