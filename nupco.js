'use strict';
/* =========================================================================
   صفحة «سعر نوبكو»: تجميع ما صُرف على وصفتي في أوريجا × سعر نوبكو من ملف القائمة
   => معرفة تكلفة/قيمة المصروف بسعر نوبكو
   ========================================================================= */
(() => {
  const nn = s => (typeof normName === 'function' ? normName(s) : String(s || '').toLowerCase().replace(/\s+/g, ' ').trim());
  const digits = s => String(s || '').replace(/\D/g, '');
  const STATUS_AR = { 'Live': 'نشط', 'Closed': 'مغلق', 'To Be Deleted': 'سيُحذف', 'Closed - To Be Deleted': 'مغلق وسيُحذف', 'Temporary Active': 'مؤقت' };
  const sAr = s => STATUS_AR[s] || s || '';

  const resolve = (p, pid) => (window.WAS ? window.WAS.resolve(p, pid) : { w: null, how: '' });

  function agg() {
    const m = {}, daily = {};
    for (const h of S.D.SH) {
      if (!h.w || !inP(h.d)) continue;
      for (const l of h.lines) {
        const o = m[l.p] || (m[l.p] = { pid: l.p, qty: 0, cost: 0, val: 0 });
        o.qty += l.q; o.cost += l.cost; o.val += l.tot;
        const res = resolve(S.D.P[l.p] || {}, l.p);
        if (res.w && res.w.price) { daily[h.d] = (daily[h.d] || 0) + l.q * res.w.price; }
      }
    }
    const rows = Object.values(m).map(o => {
      const p = S.D.P[o.pid] || {}, res = resolve(p, o.pid), w = res.w;
      const price = w && w.price ? w.price : null;
      return { pid: o.pid, how: res.how, name: p.name || ('صنف #' + o.pid), code: p.code || '', sfda: w ? w.sfda : '', status: w ? w.status : '', qty: o.qty, price, nupco: price != null ? o.qty * price : null, cost: o.cost, val: o.val, diff: price != null ? o.qty * price - o.cost : null, matched: !!w };
    });
    return { rows, daily };
  }

  const cols = (tab) => {
    if (tab === 'un') return [
      { h: 'الصنف', k: 'name', wrap: 1 }, { h: 'الباركود', k: 'code' },
      { h: 'الكمية المصروفة', k: 'qty', t: 'num' },
      { h: 'تكلفة أوريجا', k: 'cost', t: 'money' },
      { h: 'الاقتراح التلقائي من قائمة وصفتي', k: r => r.sug ? r.sug.trade : '', wrap: 1, html: r => r.sug ? `<div><b>${esc(r.sug.trade)}</b>${r.sug.gen ? ` <span class="mut" style="font-size:11px">${esc(r.sug.gen)}</span>` : ''}<br><span class="mut" style="font-size:11px">SFDA ${esc(r.sug.sfda)} · نوبكو ${fm(r.sug.price, 2)} · ${sAr(r.sug.status)}</span></div>` : '<span class="mut">لا اقتراح — اضغط «ربط»</span>' },
      { h: 'الموافقة على الاقتراح', k: () => '', html: r => r.sug ? `<button class="sm pri" data-wnapprove="${r.pid}" data-sfda="${esc(r.sug.sfda)}" title="ربط الصنف بالاقتراح">✔ موافقة</button>` : '—' },
      { h: 'اختيار آخر', k: () => '', html: r => `<button class="sm wlp-btn" data-wnlink="${r.pid}" title="اختيار صنف آخر للربط">🔗 ربط</button>` }
    ];
    return [
      { h: 'الصنف', k: 'name', wrap: 1 }, { h: 'الباركود', k: 'code' }, { h: 'كود SFDA', k: 'sfda' },
      { h: 'الكمية المصروفة', k: 'qty', t: 'num' },
      { h: 'سعر نوبكو', k: r => r.price, t: 'money', html: r => r.price == null ? '<span class="wl-st wlToBeDeleted">لا سعر</span>' : fm(r.price, 2) },
      { h: 'قيمة نوبكو', k: r => r.nupco || 0, t: 'money' },
      { h: 'تكلفة أوريجا', k: 'cost', t: 'money' },
      { h: 'الفرق', k: r => r.diff == null ? 0 : r.diff, t: 'money', html: r => r.diff == null ? '—' : `<span style="color:${r.diff >= 0 ? '#0f7a39' : '#b42318'}">${fm(r.diff, 2)}</span>` },
      { h: 'حالة وصفتي', k: r => sAr(r.status), html: r => r.status ? `<span class="wl-st wl-${(r.status || '').replace(/[^a-z]/gi, '')}">${sAr(r.status)}</span>` : '—' },
      { h: 'طريقة الربط', k: r => r.how || '—' },
      { h: 'ربط', k: () => '', html: r => `<button class="sm wlp-btn" data-wnlink="${r.pid}" title="تعديل الربط">✏️ تعديل الربط</button>` }
    ];
  };

  PAGES.nupco = {
    html() {
      if (!S.wasList) return `<div class="iq-empty"><div class="iq-bigic">💠</div><h3>لا توجد قائمة وصفتي بعد</h3><p>ارفع ملف <b>Wasfaty_List.xlsx</b> من صفحة «وصفتي ← قائمة وصفتي»، ثم عُد هنا لحساب تكلفة المصروف بسعر نوبكو.</p></div>`;
      const A = agg(), r = A.rows;
      const qty = sum(r, x => x.qty), nupco = sum(r, x => x.nupco || 0), cost = sum(r, x => x.cost), val = sum(r, x => x.val);
      const linked = r.filter(x => x.matched), unlinked = r.filter(x => !x.matched);
      const matchedQty = sum(linked, x => x.qty);
      const kpis = `<div class="kpis">${kpi('أصناف مصروفة', fm(r.length), 'hl')}${kpi('مرتبطة', fm(linked.length), 'good')}${kpi('غير مرتبطة', fm(unlinked.length), unlinked.length ? 'bad' : '')}${kpi('قيمة المصروف بسعر نوبكو', fm(nupco, 2) + ' ر.س', 'hl')}${kpi('تكلفة أوريجا', fm(cost, 2))}${kpi('الفرق (نوبكو − التكلفة)', fm(nupco - cost, 2), nupco - cost >= 0 ? 'good' : 'bad')}${kpi('نسبة التغطية بالسعر', pc(qty ? matchedQty / qty : 0))}</div>`;
      const tab = S.sub.nup || 'un';
      const show = tab === 'li' ? linked : unlinked;
      if (tab === 'un' && window.WAS) show.forEach(r => { r.sug = window.WAS.suggest({ name: r.name, code: r.code }, 1); });
      const tabs = `<div class="tabs" style="margin:4px 0 12px">
        <button class="${tab === 'un' ? 'on' : ''}" data-sub="nup" data-v="un">🔗 غير مرتبطة <em>(${fm(unlinked.length)})</em></button>
        <button class="${tab === 'li' ? 'on' : ''}" data-sub="nup" data-v="li">✅ مرتبطة <em>(${fm(linked.length)})</em></button>
      </div>`;
      const spec = {
        title: tab === 'li' ? 'المصروف المرتبط (بسعر نوبكو)' : 'المصروف غير المرتبط', sheet: tab === 'li' ? 'مرتبطة' : 'غير مرتبطة',
        rows: show, sort: tab === 'li' ? { k: 'قيمة نوبكو', dir: -1 } : { k: 'الكمية المصروفة', dir: -1 }, cols: cols(tab)
      };
      const banner = tab === 'un'
        ? (unlinked.length ? `<div class="note" style="background:#fdf0ee;border-color:#f3c9bf">${fm(unlinked.length)} صنف مصروف غير مرتبط — بجوار كل صنف <b>أفضل اقتراح تلقائي</b> من قائمة وصفتي: اضغط «✔ موافقة» لربطه بالاقتراح، أو «🔗 ربط» لاختيار صنف آخر. يُربط تلقائياً مع هيئة الغذاء والدواء وينتقل لتبويب «مرتبطة».</div>` : `<div class="note" style="background:#eef7f0;border-color:#cfe8d6">كل الأصناف المصروفة مرتبطة ✅</div>`)
        : (linked.length ? `<div class="note" style="background:#eef7f0;border-color:#cfe8d6">${fm(linked.length)} صنف مرتبط — يُحسب سعر نوبكو لها. اضغط «✏️ تعديل الربط» لتغيير الربط.</div>` : `<div class="note">لا توجد أصناف مرتبطة بعد — ابدأ من تبويب «غير مرتبطة».</div>`);
      return `<div class="note" style="margin:0 0 12px">يُجمَّع ما صُرف فعلياً على <b>وصفتي</b> في أوريجا خلال الفترة، ويُضرب في <b>سعر نوبكو</b> من ملف القائمة (قائمة <b>${esc(S.wasList.meta.label)}</b>) لمعرفة تكلفة/قيمة المصروف بسعر نوبكو.</div>
        ${kpis}
        ${card('قيمة المصروف بسعر نوبكو يومياً', cv('chNup'))}
        ${tabs}
        ${banner}
        ${card(tab === 'li' ? 'الأصناف المرتبطة' : 'الأصناف غير المرتبطة', table('tNup', spec))}`;
    },
    after() {
      if (!S.wasList) return;
      const A = agg(); drawTable('tNup');
      const days = Object.keys(A.daily).sort();
      if (days.length) chart('chNup', 'bar', { labels: days.map(d => d.slice(5)), datasets: [{ label: 'قيمة نوبكو', data: days.map(d => A.daily[d]), backgroundColor: '#8ab4f0', borderRadius: 4 }] }, { plugins: { legend: { display: false } } });
    }
  };

  /* ---------- التسجيل في القائمة ---------- */
  function reg() {
    if (typeof PAGES === 'undefined' || !PAGES.nupco) return;
    try { if (typeof HUBS !== 'undefined' && HUBS.hWas && !HUBS.hWas.tabs.some(t => t[0] === 'nupco')) HUBS.hWas.tabs.push(['nupco', 'سعر نوبكو']); } catch (e) { /* */ }
    try { if (typeof RANGE_PAGES !== 'undefined') RANGE_PAGES.add('nupco'); } catch (e) { /* */ }
    try { if (typeof PAGE_DESC !== 'undefined') PAGE_DESC.nupco = 'تكلفة وقيمة المصروف على وصفتي بسعر نوبكو'; } catch (e) { /* */ }
    try { if (typeof ROLE_DEF !== 'undefined') ['pharm', 'acct'].forEach(k => { if (ROLE_DEF[k] && ROLE_DEF[k].pages && !ROLE_DEF[k].pages.includes('nupco')) ROLE_DEF[k].pages.push('nupco'); }); } catch (e) { /* */ }
  }
  reg();
  if (typeof PAGES === 'undefined' || !PAGES.nupco) document.addEventListener('DOMContentLoaded', reg);
  setTimeout(reg, 1500);
  // زر الربط اليدوي في جدول سعر نوبكو
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-wnlink]'); if (!b) return;
    const pid = b.dataset.wnlink, p = S.D && S.D.P ? (S.D.P[pid] || { name: '', code: '' }) : { name: '', code: '' };
    if (window.WAS) window.WAS.pick(p, pid, () => render()); else toast('أعد تشغيل البرنامج');
  });
  // زر الموافقة على الاقتراح التلقائي
  document.addEventListener('click', e => {
    const b = e.target.closest && e.target.closest('[data-wnapprove]'); if (!b) return;
    const pid = b.dataset.wnapprove, sfda = b.dataset.sfda;
    if (!window.WAS) { toast('أعد تشغيل البرنامج'); return; }
    window.WAS.link(pid, sfda); toast('تم الربط بالاقتراح ✓ — موحّد مع هيئة الغذاء والدواء'); render();
  });
})();
