'use strict';
/* =========================================================================
   صفحة المبيعات: فتح تفاصيل الفاتورة + تصدير (إجماليات/تفاصيل) Excel/PDF + معاينة طباعة
   ========================================================================= */
(() => {
  const api = window.api || {};
  const money = (v, d = 2) => fm(+v || 0, d);
  const sxTime = h => h.m >= 0 ? `${String(Math.floor(h.m / 60)).padStart(2, '0')}:${String(h.m % 60).padStart(2, '0')}` : (h.h >= 0 ? String(h.h).padStart(2, '0') + ':00' : '');
  const ph = () => S.set.pharmacy || 'صيدلية السلطان';
  // الفواتير المعروضة حالياً (تحترم البحث/الفلتر في الجدول)
  const invRows = () => { const T = S.tables && S.tables.tInv; const r = T ? (T.view || T.rows) : (S.D ? C().sh : []); return r || []; };

  /* ---------- تفاصيل فاتورة واحدة ---------- */
  function sxInvoice(id) {
    const h = (S.D.SH || []).find(x => x.id === id); if (!h) { toast('تعذّر العثور على الفاتورة'); return; }
    const pr = h.tot - h.tax - h.cost;
    const lines = (h.lines || []).map((l, i) => { const p = S.D.P[l.p] || {}, unit = l.q ? l.tot / l.q : l.tot, lpr = l.tot - (l.tax || 0) - (l.cost || 0); return `<tr><td class="n">${i + 1}</td><td class="c">${esc(p.code || '')}</td><td>${esc(p.name || ('صنف #' + l.p))}</td><td class="n">${f2(l.q)}</td><td class="n">${money(unit)}</td><td class="n">${money(l.tot)}</td><td class="n">${money(l.tax || 0)}</td><td class="n">${money(l.cost || 0)}</td><td class="n">${money(lpr)}</td></tr>`; }).join('');
    const kp = (l, v) => `<div class="ci-k"><span>${l}</span><b>${v}</b></div>`;
    modal(`<style>
      .ci{min-width:min(900px,94vw);max-width:96vw}
      .ci-h{display:flex;justify-content:space-between;align-items:flex-start;gap:12px;margin-bottom:12px}
      .ci-h h3{margin:0;font-size:18px;color:var(--ink,#1a2440)} .ci-h .sub{color:var(--mut,#667);font-size:12px;margin-top:3px}
      .ci-tag{display:inline-block;font-size:11px;padding:2px 8px;border-radius:20px;margin-inline-start:6px;background:#e6f0fc;color:#12477a}
      .ci-tag.w{background:#f0e7fb;color:#6b3fa0}
      .ci-kp{display:grid;grid-template-columns:repeat(auto-fit,minmax(110px,1fr));gap:8px;margin-bottom:12px}
      .ci-k{background:var(--card2,#f4f7fc);border:1px solid var(--bd,#e2e8f3);border-radius:10px;padding:8px 10px;display:flex;flex-direction:column;gap:2px}
      .ci-k span{font-size:11px;color:var(--mut,#667)} .ci-k b{font-size:15px;color:var(--ink,#12477a)}
      .ci-tw{max-height:50vh;overflow:auto;border:1px solid var(--bd,#e2e8f3);border-radius:10px}
      .ci-t{width:100%;border-collapse:collapse;font-size:13px}
      .ci-t th,.ci-t td{border-bottom:1px solid var(--bd,#eef2f8);padding:6px 9px;text-align:right}
      .ci-t th{background:var(--card2,#eef3fb);position:sticky;top:0;color:#12477a;font-size:12px}
      .ci-t td.n,.ci-t th.n{text-align:center} .ci-t td.c{text-align:center;direction:ltr;font-size:11px;color:#667}
      .ci-act{display:flex;gap:8px;margin-top:12px;flex-wrap:wrap}
    </style>
    <div class="ci">
      <div class="ci-h"><div><h3>فاتورة مبيعات <span class="mut" dir="ltr">#${h.id}</span>${h.w ? '<span class="ci-tag w">وصفتي</span>' : '<span class="ci-tag">حقيقية</span>'}</h3>
        <div class="sub">${h.d}${sxTime(h) ? ' — ' + sxTime(h) : ''} · ${esc(h.acc || 'عميل نقدي')} · ${esc(h.u || '—')}</div></div>
        <button class="ico-btn" id="ciX" title="إغلاق">✕</button></div>
      <div class="ci-kp">${kp('الإجمالي', money(h.tot))}${kp('قبل الضريبة', money(h.tot - h.tax))}${kp('الضريبة', money(h.tax))}${kp('التكلفة', money(h.cost))}${kp('الربح', money(pr))}${kp('الهامش', (h.tot - h.tax) ? (pr / (h.tot - h.tax) * 100).toFixed(1) + '%' : '—')}${kp('عدد الأصناف', fm((h.lines || []).length))}</div>
      <div class="ci-tw"><table class="ci-t"><thead><tr><th class="n">#</th><th class="c">الباركود</th><th>الصنف</th><th class="n">الكمية</th><th class="n">سعر الوحدة</th><th class="n">الإجمالي</th><th class="n">الضريبة</th><th class="n">التكلفة</th><th class="n">الربح</th></tr></thead>
        <tbody>${lines || '<tr><td colspan="9" class="n">لا أصناف</td></tr>'}</tbody></table></div>
      <div class="ci-act"><button class="sm pri" id="ciPrint">🖨 طباعة الفاتورة</button><button class="sm" id="ciPdf">PDF</button><button class="sm" id="ciClose">إغلاق</button></div>
    </div>`);
    const box = $('#mbox');
    box.onclick = e => { const i = e.target.id; if (i === 'ciX' || i === 'ciClose') return closeModal(); if (i === 'ciPrint') return sxInvPrint(h); if (i === 'ciPdf') return sxInvPdf(h); };
  }
  function sxInvDoc(h) {
    const pr = h.tot - h.tax - h.cost;
    const css = '<style>*{margin:0;padding:0;box-sizing:border-box;font-family:Cairo,Tahoma,Arial,sans-serif}body{direction:rtl;color:#1a2440;padding:16px;font-size:12px}h1{font-size:17px;margin:0 0 2px}.hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid #2f6fd6;padding-bottom:8px;margin-bottom:10px}.mut{color:#667}table{width:100%;border-collapse:collapse;font-size:11px;margin-top:8px}th,td{border:1px solid #cdd6e6;padding:4px 6px;text-align:right}th{background:#eef3fb}.n{text-align:center}.tot{display:flex;justify-content:flex-end;gap:22px;margin-top:10px;font-size:13px}.tot b{color:#12477a}</style>';
    const rows = (h.lines || []).map((l, i) => { const p = S.D.P[l.p] || {}, u = l.q ? l.tot / l.q : l.tot; return `<tr><td class="n">${i + 1}</td><td class="n" dir="ltr">${esc(p.code || '')}</td><td>${esc(p.name || ('صنف #' + l.p))}</td><td class="n">${f2(l.q)}</td><td class="n">${money(u)}</td><td class="n">${money(l.tot)}</td></tr>`; }).join('');
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${css}</head><body><div class="hd"><div><h1>${esc(ph())}</h1><div class="mut">فاتورة مبيعات رقم ${h.id} — ${h.d}${sxTime(h) ? ' ' + sxTime(h) : ''}${h.w ? ' — وصفتي' : ''}</div></div><div class="mut">${esc(h.acc || 'عميل نقدي')} · ${esc(h.u || '')}</div></div><table><thead><tr><th class="n">#</th><th class="n">الباركود</th><th>الصنف</th><th class="n">الكمية</th><th class="n">سعر الوحدة</th><th class="n">الإجمالي</th></tr></thead><tbody>${rows || '<tr><td colspan="6" class="n">لا أصناف</td></tr>'}</tbody></table><div class="tot"><span>الإجمالي <b>${money(h.tot)}</b></span><span>الضريبة <b>${money(h.tax)}</b></span><span>التكلفة <b>${money(h.cost)}</b></span><span>الربح <b>${money(pr)}</b></span></div></body></html>`;
  }
  async function sxInvPrint(h) { if (!api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة'); const r = await api.printHtml(sxInvDoc(h), { paper: 'A4', margins: { s: 12, v: 12 } }); if (r === true) toast('أُرسلت للطابعة'); else if (r) toast('تعذّرت الطباعة: ' + r, 5000); }
  async function sxInvPdf(h) { if (!api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل PDF'); const f = await api.pdfPaper('فاتورة ' + h.id + '.pdf', sxInvDoc(h), { paper: 'A4', margins: { s: 12, v: 12 } }); if (f) { toast('حُفظ الملف'); api.showFile && api.showFile(f); } }

  /* ---------- تقرير: إجماليات / تفاصيل ---------- */
  function sxReportDoc(mode, o) {
    o = o || {}; const fs = +o.fs || 100, bw = !!o.bw;
    const rows = invRows();
    const head = `<style>*{margin:0;padding:0;box-sizing:border-box;font-family:Cairo,Tahoma,Arial,sans-serif}
      body{direction:rtl;color:#1a2440;padding:14px;font-size:${(10.5 * fs / 100).toFixed(1)}px}
      h1{font-size:${(16 * fs / 100).toFixed(1)}px;margin:0 0 2px}
      .hd{display:flex;justify-content:space-between;align-items:center;border-bottom:2px solid ${bw ? '#000' : '#2f6fd6'};padding-bottom:6px;margin-bottom:8px}
      .mut{color:${bw ? '#333' : '#667'}} table{width:100%;border-collapse:collapse}
      th,td{border:1px solid ${bw ? '#999' : '#cdd6e6'};padding:3px 5px;text-align:right}
      th{background:${bw ? '#eee' : '#eef3fb'};color:${bw ? '#000' : '#12477a'}} .n{text-align:center}
      tfoot td{font-weight:800;background:${bw ? '#f3f3f3' : '#f6f9ff'}}
      .inv{margin:8px 0 4px;font-weight:800;color:${bw ? '#000' : '#12477a'};font-size:${(11.5 * fs / 100).toFixed(1)}px;border-bottom:1px solid ${bw ? '#000' : '#c9a227'};padding-bottom:2px}
      .sub{font-size:${(10 * fs / 100).toFixed(1)}px}
      ${bw ? '*{color:#000!important}' : ''}</style>`;
    const header = `<div class="hd"><div><h1>${esc(ph())}</h1><div class="mut">${mode === 'details' ? 'تقرير المبيعات — تفاصيل كل فاتورة' : 'تقرير المبيعات — إجماليات الفواتير'}</div></div><div class="mut sub">${esc(periodText())}</div></div>`;
    if (mode === 'details') {
      const blocks = rows.map(h => {
        const lns = (h.lines || []).map((l, i) => { const p = S.D.P[l.p] || {}, u = l.q ? l.tot / l.q : l.tot; return `<tr><td class="n">${i + 1}</td><td class="n" dir="ltr">${esc(p.code || '')}</td><td>${esc(p.name || ('صنف #' + l.p))}</td><td class="n">${f2(l.q)}</td><td class="n">${money(u)}</td><td class="n">${money(l.tot)}</td><td class="n">${money(l.tax || 0)}</td></tr>`; }).join('');
        return `<div class="inv">فاتورة #${h.id} — ${h.d}${sxTime(h) ? ' ' + sxTime(h) : ''} — ${esc(h.acc || 'عميل نقدي')} — ${esc(h.u || '')}${h.w ? ' — وصفتي' : ''} — الإجمالي ${money(h.tot)} ر.س</div>
        <table><thead><tr><th class="n">#</th><th class="n">باركود</th><th>الصنف</th><th class="n">كمية</th><th class="n">سعر</th><th class="n">إجمالي</th><th class="n">ضريبة</th></tr></thead><tbody>${lns || '<tr><td colspan="7" class="n">لا أصناف</td></tr>'}</tbody></table>`;
      }).join('');
      return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${head}</head><body>${header}<div class="mut" style="margin-bottom:6px">عدد الفواتير: ${fm(rows.length)}</div>${blocks}</body></html>`;
    }
    const tr = rows.map(h => { const pr = h.tot - h.tax - h.cost; return `<tr><td class="n">${h.id}</td><td class="n">${h.d}</td><td class="n">${sxTime(h)}</td><td class="n">${h.w ? 'وصفتي' : 'حقيقية'}</td><td>${esc(h.u || '')}</td><td>${esc(h.acc || 'نقدي')}</td><td class="n">${fm((h.lines || []).length)}</td><td class="n">${money(h.tot)}</td><td class="n">${money(h.tax)}</td><td class="n">${money(h.cost)}</td><td class="n">${money(pr)}</td></tr>`; }).join('');
    const T = { tot: sum(rows, h => h.tot), tax: sum(rows, h => h.tax), cost: sum(rows, h => h.cost) }; T.pr = T.tot - T.tax - T.cost;
    return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8">${head}</head><body>${header}
      <table><thead><tr><th class="n">رقم</th><th class="n">التاريخ</th><th class="n">الساعة</th><th class="n">النوع</th><th>الموظف</th><th>العميل</th><th class="n">أصناف</th><th class="n">الإجمالي</th><th class="n">الضريبة</th><th class="n">التكلفة</th><th class="n">الربح</th></tr></thead>
      <tbody>${tr || '<tr><td colspan="11" class="n">لا فواتير</td></tr>'}</tbody>
      <tfoot><tr><td colspan="7" class="n">الإجمالي (${fm(rows.length)} فاتورة)</td><td class="n">${money(T.tot)}</td><td class="n">${money(T.tax)}</td><td class="n">${money(T.cost)}</td><td class="n">${money(T.pr)}</td></tr></tfoot></table></body></html>`;
  }

  function sxExcel(mode) {
    const rows = invRows();
    if (mode === 'details') {
      const cols = [{ h: 'رقم الفاتورة', t: 'int' }, { h: 'التاريخ', t: 'text' }, { h: 'الساعة', t: 'text' }, { h: 'النوع', t: 'text' }, { h: 'الموظف', t: 'text' }, { h: 'العميل', t: 'text' }, { h: 'الباركود', t: 'text' }, { h: 'الصنف', t: 'text' }, { h: 'الكمية', t: 'num', sum: 1 }, { h: 'سعر الوحدة', t: 'money' }, { h: 'الإجمالي', t: 'money', sum: 1 }, { h: 'الضريبة', t: 'money', sum: 1 }, { h: 'التكلفة', t: 'money', sum: 1 }, { h: 'الربح', t: 'money', sum: 1 }];
      const data = [];
      for (const h of rows) for (const l of (h.lines || [])) { const p = S.D.P[l.p] || {}, u = l.q ? l.tot / l.q : l.tot, lpr = l.tot - (l.tax || 0) - (l.cost || 0); data.push([h.id, h.d, sxTime(h), h.w ? 'وصفتي' : 'حقيقية', h.u || '', h.acc || 'نقدي', p.code || '', p.name || ('صنف #' + l.p), l.q, u, l.tot, l.tax || 0, l.cost || 0, lpr]); }
      exportSheets(`تفاصيل فواتير المبيعات ${S.from} إلى ${S.to}.xlsx`, [{ name: 'تفاصيل الفواتير', title: 'تفاصيل فواتير المبيعات', subtitle: periodText(), columns: cols, rows: data }]);
    } else {
      const T = S.tables && S.tables.tInv; if (T) exportSheets(`إجماليات فواتير المبيعات ${S.from} إلى ${S.to}.xlsx`, [sheetOf(T)]); else toast('الجدول غير جاهز');
    }
  }
  async function sxPdf(mode, o) { if (!api.pdfPaper) return toast('أعد تشغيل البرنامج لتفعيل PDF'); const f = await api.pdfPaper(`${mode === 'details' ? 'تفاصيل' : 'إجماليات'} فواتير المبيعات.pdf`, sxReportDoc(mode, o), { paper: (o && o.paper) || 'A4', landscape: !!(o && o.land), margins: sxMg(o) }); if (f) { toast('حُفظ الملف'); api.showFile && api.showFile(f); } }

  /* ---------- معاينة الطباعة ---------- */
  const SX_MG = { t: { s: 8, v: 8 }, n: { s: 12, v: 12 }, w: { s: 18, v: 16 } };
  const sxPO = () => { const o = S.set.sxPO ||= {}; o.mode ||= 'totals'; o.paper ||= 'A4'; o.land ??= true; o.mg ||= 'n'; o.fs ||= 100; o.copies ||= 1; o.bw ??= false; o.printer ??= ''; return o; };
  const sxMg = o => (o && SX_MG[o.mg]) || SX_MG.n;
  async function sxPrint(o) { if (!api.printHtml) return toast('أعد تشغيل البرنامج لتفعيل الطباعة'); const b = $('#pvGo'); if (b) { b.disabled = true; b.textContent = 'جارٍ…'; } const r = await api.printHtml(sxReportDoc(o.mode, o), { paper: o.paper, printer: o.printer, copies: +o.copies || 1, landscape: !!o.land, color: !o.bw, margins: sxMg(o) }); if (b) { b.disabled = false; b.textContent = '🖨 طباعة'; } if (r === true) { toast('أُرسل للطابعة'); const bx = $('#mbox'); if (bx) bx.classList.remove('pv-box'); closeModal(); } else if (r) toast('تعذّرت الطباعة: ' + r, 5000); }
  let _sxPr = null;
  async function sxPrev() {
    if (!S.D) { toast('لا توجد بيانات'); return; }
    const o = sxPO();
    if (!_sxPr && api.printers) _sxPr = await api.printers().catch(() => []);
    const P = _sxPr || [], sw = (k, v) => `<button data-pv="${k}" data-v="${v}" class="${String(o[k]) === String(v) ? 'on' : ''}">`;
    modal(`<div class="pv">
      <div class="pv-side">
        <div class="pv-h"><b>👁 معاينة تقرير المبيعات</b><button class="ico-btn" id="pvX">✕</button></div>
        <div class="pv-g"><label>المحتوى</label><div class="tgl-grp">${sw('mode', 'totals')}الإجماليات</button>${sw('mode', 'details')}كل فاتورة بتفاصيلها</button></div><small class="mut" id="sxCnt"></small></div>
        <div class="pv-g"><label>الطابعة</label><select id="pvPr"><option value="">اختيار من نافذة ويندوز</option>${P.map(x => `<option value="${esc(x.name)}" ${o.printer === x.name ? 'selected' : ''}>${esc(x.displayName || x.name)}${x.isDefault ? ' (الافتراضية)' : ''}</option>`).join('')}</select></div>
        <div class="pv-g"><label>مقاس الورق</label><div class="tgl-grp">${sw('paper', 'A4')}A4</button>${sw('paper', 'A5')}A5</button></div></div>
        <div class="pv-g"><label>الاتجاه</label><div class="tgl-grp">${sw('land', false)}طولي</button>${sw('land', true)}عرضي</button></div></div>
        <div class="pv-g"><label>الهوامش</label><div class="tgl-grp">${[['t', 'ضيقة'], ['n', 'عادية'], ['w', 'واسعة']].map(([k, n]) => `${sw('mg', k)}${n}</button>`).join('')}</div></div>
        <div class="pv-g"><label>حجم الخط <b id="pvFsL">${o.fs}%</b></label><input type="range" id="pvFs" min="70" max="130" step="5" value="${o.fs}"></div>
        <div class="pv-g pv-row"><label>عدد النسخ</label><div class="pv-num"><button id="pvC-">−</button><input id="pvC" type="number" min="1" max="20" value="${o.copies}"><button id="pvC+">+</button></div></div>
        <div class="pv-g"><label>الألوان</label><div class="tgl-grp">${sw('bw', false)}ملوّن</button>${sw('bw', true)}أبيض وأسود</button></div></div>
        <div class="pv-act"><button class="pri" id="pvGo">🖨 طباعة</button><button id="pvPdf">PDF</button><button id="pvXls">Excel</button><button id="pvCancel">إلغاء</button></div>
      </div>
      <div class="pv-stage"><div class="pv-info" id="pvInfo"></div><div class="pv-paper" id="pvPaper"><iframe id="pvFrame" title="معاينة"></iframe></div></div>
    </div>`);
    const box = $('#mbox'); box.classList.add('pv-box');
    const draw = () => {
      const f = $('#pvFrame'), k = o.paper === 'A5' ? .707 : 1, pw = (o.land ? 297 : 210) * k, M = sxMg(o);
      const wpx = Math.round(pw * 3.78), ipx = Math.round((pw - 2 * M.s) * 3.78), pad = Math.round(M.s * 3.78), padV = Math.round(M.v * 3.78);
      const cnt = $('#sxCnt'); if (cnt) cnt.textContent = `${fm(invRows().length)} فاتورة معروضة` + (o.mode === 'details' ? ' — قد يكون التقرير طويلاً' : '');
      f.style.width = ipx + 'px'; const pp = $('#pvPaper'), stage = $('.pv-stage'), sc = Math.min(1, (stage.clientWidth - 60) / wpx);
      pp.style.cssText = `transform:scale(${sc});width:${wpx}px;padding:${padV}px ${pad}px;box-sizing:border-box`;
      f.onload = () => { try { const hh = f.contentDocument.documentElement.scrollHeight; f.style.height = hh + 'px'; const tot = hh + 2 * padV; pp.style.height = tot + 'px'; pp.style.marginBottom = (tot * sc - tot) + 'px'; const ph2 = (o.land ? 210 : 297) * k; const pages = Math.max(1, Math.ceil(hh / ((ph2 - 2 * M.v) * 3.78))); const inf = $('#pvInfo'); if (inf) inf.innerHTML = `${o.paper} ${o.land ? 'عرضي' : 'طولي'} — تقريباً <b>${pages}</b> ${pages > 1 ? 'صفحات' : 'صفحة'}`; } catch (e) { /* */ } };
      f.style.height = '40px'; pp.style.height = ''; f.srcdoc = sxReportDoc(o.mode, o);
    };
    const save = () => { S.set.sxPO = o; api.setSettings && api.setSettings(S.set); };
    const close = () => { closeModal(); box.classList.remove('pv-box'); box.onclick = box.onchange = box.oninput = null; };
    box.onclick = e => {
      const b = e.target.closest('[data-pv]');
      if (b) { const k = b.dataset.pv; o[k] = (k === 'paper' || k === 'mg' || k === 'mode') ? b.dataset.v : b.dataset.v === 'true'; b.parentElement.querySelectorAll('button').forEach(x => x.classList.toggle('on', x === b)); save(); draw(); return; }
      const id = e.target.id;
      if (id === 'pvX' || id === 'pvCancel') return close();
      if (id === 'pvC-' || id === 'pvC+') { o.copies = Math.max(1, Math.min(20, (+o.copies || 1) + (id === 'pvC+' ? 1 : -1))); $('#pvC').value = o.copies; save(); return; }
      if (id === 'pvGo') return sxPrint(o);
      if (id === 'pvPdf') return sxPdf(o.mode, o);
      if (id === 'pvXls') return sxExcel(o.mode);
    };
    box.onchange = e => { if (e.target.id === 'pvPr') { o.printer = e.target.value; save(); } else if (e.target.id === 'pvC') { o.copies = Math.max(1, Math.min(20, +e.target.value || 1)); e.target.value = o.copies; save(); } };
    box.oninput = e => { if (e.target.id === 'pvFs') { o.fs = +e.target.value; $('#pvFsL').textContent = o.fs + '%'; clearTimeout(box._t); box._t = setTimeout(() => { save(); draw(); }, 140); } };
    draw();
  }

  /* ---------- حقن الأزرار في جدول فواتير المبيعات ---------- */
  function salesInject() {
    if (S.page !== 'sales') return;
    const tbl = document.querySelector('#tInv'); if (!tbl) return;
    const tools = tbl.closest('.card') ? tbl.closest('.card').querySelector('.tbl-tools') : tbl.parentElement.querySelector('.tbl-tools');
    if (!tools || tools.querySelector('#sxPrev')) return;
    const x = tools.querySelector('[data-tx]'); // زر «تصدير Excel» الافتراضي (إجماليات)
    const grp = document.createElement('span'); grp.style.cssText = 'display:inline-flex;gap:6px;flex-wrap:wrap';
    grp.innerHTML = `<button class="sm pri" id="sxPrev" title="معاينة وطباعة">👁 معاينة وطباعة</button><button class="sm" id="sxXlsD" title="تصدير كل فاتورة بتفاصيلها Excel">Excel تفاصيل</button><button class="sm" id="sxPdfT" title="PDF إجماليات">PDF إجماليات</button><button class="sm" id="sxPdfD" title="PDF تفاصيل">PDF تفاصيل</button>`;
    if (x) x.insertAdjacentElement('afterend', grp); else tools.appendChild(grp);
    grp.querySelector('#sxPrev').onclick = sxPrev;
    grp.querySelector('#sxXlsD').onclick = () => sxExcel('details');
    grp.querySelector('#sxPdfT').onclick = () => sxPdf('totals', sxPO());
    grp.querySelector('#sxPdfD').onclick = () => sxPdf('details', sxPO());
  }

  // توسيع after لصفحة المبيعات لحقن الأزرار
  function wrap() {
    if (typeof PAGES === 'undefined' || !PAGES.sales || PAGES.sales._sx) return;
    const af = PAGES.sales.after;
    PAGES.sales.after = function () { if (af) af.apply(this, arguments); setTimeout(salesInject, 0); };
    PAGES.sales._sx = 1;
  }
  wrap();
  // في حال لم تكن sales جاهزة وقت التحميل
  if (typeof PAGES === 'undefined' || !PAGES.sales) document.addEventListener('DOMContentLoaded', wrap);
  // نقر رقم الفاتورة في أي جدول يعرض فواتير المبيعات
  document.addEventListener('click', e => { const a = e.target.closest && e.target.closest('[data-sxinv]'); if (a) { e.preventDefault(); const id = +a.dataset.sxinv; if (S.D) sxInvoice(id); } });
  // إعادة الحقن عند التنقّل (احتياطي)
  setTimeout(wrap, 1500);
})();
