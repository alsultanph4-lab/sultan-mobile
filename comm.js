'use strict';
/* PharmaDash — عمولة أصناف القائمة للصيدلي: هدف المبيعات، اختيار الموظفين، لوحة مؤشرات، تقارير PDF و Excel */

const _incHtml = PAGES.incentives.html, _commissions0 = commissions;
const cellTxt = v => v && typeof v === 'object' ? (v.richText ? v.richText.map(t => t.text).join('') : v.text ?? v.result ?? '') : v;
const icCfg = () => { const c = S.com || {}; return { items: c.items || [], emps: c.emps || [], tgt: { value: +((c.tgt || {}).value) || 0, per: (c.tgt || {}).per || {}, rule: (c.tgt || {}).rule || 'full' } }; };
const saveCom = async patch => { S.com = { ...DEF_COM, ...(S.com || {}), ...patch }; await store.set('commission', S.com); };
const allEmps = () => [...new Set(S.D.SH.filter(h => !h.w && h.u && h.u !== '—' && !/وصفت/.test(h.u)).map(h => h.u))].sort();
const RULE_N = { full: 'عند تحقيق الهدف: العمولة على كامل مبيعات القائمة', above: 'عند تحقيق الهدف: العمولة على ما يتجاوز الهدف فقط' };
const ST = { hit: ['حقق الهدف', 't-ok', '#12805a'], track: ['في الطريق', 't-info', SKY], late: ['متأخر عن الهدف', 't-bad', '#c0392b'], none: ['بلا هدف', 't-info', '#9aa8bf'] };

function icCalc() {
  if (S.cache.ic) return S.cache.ic;
  const cfg = icCfg(), M = new Map(); for (const it of cfg.items) if (it.pid != null) M.set(+it.pid, it);
  const emps = allEmps(), sel = cfg.emps.length ? cfg.emps.filter(u => emps.includes(u)) : emps, selSet = new Set(sel);
  const HM = new Map(S.D.SH.map(h => [h.id, h])), E = {};
  const G = u => E[u] ||= { u, ex: 0, q: 0, full: 0, tot: 0, inv: new Set(), daily: {}, det: new Map() };
  const add = (u, it, q, ex, d, inv) => { const o = G(u), c = ex * it.pct / 100; o.ex += ex; o.q += q; o.full += c; o.daily[d] = (o.daily[d] || 0) + ex; if (inv) o.inv.add(inv); const k = o.det.get(it) || o.det.set(it, { u, it, q: 0, ex: 0, com: 0 }).get(it); k.q += q; k.ex += ex; k.com += c; };
  for (const h of S.D.SH) { if (!inP(h.d) || h.w) continue; let any = false; for (const l of h.lines) { G(h.u).tot += l.tot - l.tax; const it = M.get(l.p); if (it) { add(h.u, it, l.q, l.tot - l.tax, h.d, h.id); any = true; } } }
  for (const r of S.D.RH) { if (!inP(r.d) || r.w) continue; const o = HM.get(r.oh), u = o ? o.u : r.u; for (const l of r.lines) { G(u).tot -= l.tot - l.tax; const it = M.get(l.p); if (it) add(u, it, -l.q, -(l.tot - l.tax), r.d, null); } }
  const end = S.to < S.D.maxD ? S.to : S.D.maxD, pEnd = S.to >= S.D.maxD && S.to.slice(0, 7) === S.from.slice(0, 7) ? mEnd(S.from.slice(0, 7)) : S.to, total = days(S.from, pEnd) + 1, elapsed = Math.max(1, Math.min(total, days(S.from, end) + 1)), left = Math.max(0, total - elapsed);
  const R = sel.map(u => {
    const o = G(u), tgt = +(cfg.tgt.per[u] ?? cfg.tgt.value) || 0, hit = !(tgt > 0) || o.ex >= tgt;
    const com = !hit || o.ex <= 0 ? 0 : cfg.tgt.rule === 'above' && tgt > 0 ? o.full * (o.ex - tgt) / o.ex : o.full;
    const proj = o.ex / elapsed * total, gap = Math.max(0, tgt - o.ex);
    const st = !(tgt > 0) ? 'none' : hit ? 'hit' : proj >= tgt ? 'track' : 'late';
    return { u, ex: o.ex, q: o.q, full: o.full, com, pend: hit || cfg.tgt.rule === 'above' ? 0 : o.full, tgt, ach: tgt > 0 ? o.ex / tgt : NaN, gap, proj, projAch: tgt > 0 ? proj / tgt : NaN, need: left > 0 && gap > 0 ? gap / left : NaN, st, rate: o.ex ? o.full / o.ex : 0, share: o.tot ? o.ex / o.tot : NaN, totSales: o.tot, inv: o.inv.size, daily: o.daily, det: [...o.det.values()].sort((a, b) => b.ex - a.ex) };
  });
  const items = cfg.items.map(it => { const x = { it, q: 0, ex: 0, com: 0 }; for (const r of R) { const d = r.det.find(k => k.it === it); if (d) { x.q += d.q; x.ex += d.ex; x.com += d.com * (r.full ? r.com / r.full : 0); } } return x; });
  return (S.cache.ic = { cfg, emps, sel, R, items, miss: cfg.items.filter(it => it.pid == null), total, elapsed, left, end, pEnd });
}
commissions = function () { const ic = icCalc(), m = new Map(ic.R.map(r => [r.u, r.com])); return _commissions0().map(r => { const z = m.get(r.o.u) || 0; return { ...r, z, tot: r.tot + z }; }); };

/* ---------- الصفحة ---------- */
PAGES.incentives.html = function () {
  let h = _incHtml.call(this);
  const i = h.lastIndexOf('<div class="card"'); if (i > 0) h = h.slice(0, i);
  h += card('الحوافز المستحقة للفترة', table('tCom', { title: 'الحوافز والعمولات', sheet: 'الحوافز', rows: commissions(), sort: { k: 'الإجمالي', dir: -1 }, cols: [{ h: 'الموظف', k: r => r.o.u }, { h: 'مجمل الربح', k: r => r.o.gp, t: 'money', sum: 1 }, { h: 'عمولة الربح', k: 'a', t: 'money', sum: 1 }, { h: 'أيام تحقيق الهدف', k: r => r.o.daysHit, t: 'int' }, { h: 'مكافأة الأيام', k: 'b', t: 'money', sum: 1 }, { h: 'البيع المكمّل', k: r => r.o.cross, t: 'pct' }, { h: 'مكافأة البيع المكمّل', k: 'x', t: 'money', sum: 1 }, { h: 'عالية الهامش', k: r => r.o.hiShare, t: 'pct' }, { h: 'مكافأتها', k: 'y', t: 'money', sum: 1 }, { h: 'عمولة أصناف القائمة', k: 'z', t: 'money', sum: 1 }, { h: 'الإجمالي', k: 'tot', t: 'money', sum: 1 }] }));
  return h + icSection();
};
function icSection() {
  const ic = icCalc(), cfg = ic.cfg, R = ic.R, F = S.sub.icF && R.find(r => r.u === S.sub.icF) ? S.sub.icF : '';
  const head = `<h3 class="kgrp" id="icTop">عمولة أصناف القائمة للصيدلي</h3>
  <div class="note" style="margin:0 0 12px">ارفع ملف Excel بالأعمدة: <b>الباركود</b>، <b>اسم الصنف</b>، <b>العمولة %</b>. العمولة = النسبة × قيمة البيع <b>بعد خصم الضريبة</b>، للمبيعات الحقيقية فقط (بدون وصفتي)، والمرتجع يُخصم من بائع الفاتورة الأصلية. الهدف يُقاس على الفترة المحددة أعلى الصفحة (اختر «هذا الشهر» للهدف الشهري).</div>
  <div style="display:flex;gap:8px;flex-wrap:wrap;margin-bottom:12px"><button class="pri" id="icImp">رفع ملف أصناف العمولة</button><button id="icTpl">تنزيل نموذج فارغ</button>${cfg.items.length ? `<button class="gold" id="icPdf">تقرير PDF للمحدد</button><button id="icXl">تقرير Excel للمحدد</button><button id="icClr" class="link">حذف القائمة</button>` : ''}<span class="mut small" style="align-self:center">${cfg.items.length ? `القائمة: ${fm(cfg.items.length)} صنف — رُفعت ${esc((S.com || {}).itemsAt || '')}${(S.com || {}).itemsFile ? ' من «' + esc(S.com.itemsFile) + '»' : ''}` : 'لم تُرفع قائمة بعد'}</span></div>`;
  if (!cfg.items.length) return head;
  const allSel = !cfg.emps.length;
  const setup = card('الهدف والموظفون المشمولون', `<div class="form"><label>هدف مبيعات القائمة لكل موظف (ر.س بعد خصم الضريبة)<input type="number" id="icTgtV" value="${cfg.tgt.value || ''}" placeholder="0 = بلا هدف"></label><label>طريقة الاستحقاق<select id="icRule">${Object.entries(RULE_N).map(([k, v]) => `<option value="${k}" ${cfg.tgt.rule === k ? 'selected' : ''}>${v}</option>`).join('')}</select></label></div>
    <div style="margin-top:12px"><label style="display:inline-flex;gap:6px;align-items:center;font-weight:800"><input type="checkbox" id="icAll" ${allSel ? 'checked' : ''} style="width:auto"> كل الموظفين</label></div>
    <div class="tw" style="margin-top:8px"><table><thead><tr><th>مشمول</th><th>الموظف</th><th>هدف خاص (اختياري)</th><th>الهدف المطبّق</th></tr></thead><tbody>${ic.emps.map(u => { const on = allSel || cfg.emps.includes(u), ov = cfg.tgt.per[u]; return `<tr><td><input type="checkbox" data-icemp="${esc(u)}" ${on ? 'checked' : ''} style="width:auto"></td><td><b>${esc(u)}</b></td><td><input type="number" data-ictgt="${esc(u)}" value="${ov ?? ''}" placeholder="الافتراضي ${fm(cfg.tgt.value)}" style="width:150px"></td><td class="n">${fm(+(ov ?? cfg.tgt.value) || 0)}</td></tr>`; }).join('')}</tbody></table></div>
    <p class="mut small">اترك «الهدف الخاص» فارغاً ليُطبّق الهدف العام. إذا لم يحقق الموظف الهدف تظهر عمولته «معلّقة» ولا تُضاف لحافزه.</p>`);
  const sx = sum(R, r => r.ex), st = sum(R, r => r.tgt), done = R.filter(r => r.st === 'hit').length, wt = R.filter(r => r.tgt > 0).length, com = sum(R, r => r.com), pend = sum(R, r => r.pend), proj = sum(R, r => r.proj), totS = sum(R, r => r.totSales);
  const kp = `<div class="kpis">${kpi('مبيعات القائمة (بعد خصم الضريبة)', fm(sx) + ' ر.س', 'hl', `${R.length} موظف — ${fm(sum(R, r => r.q))} وحدة`)}${kpi('الهدف الإجمالي', st ? fm(st) + ' ر.س' : 'بلا هدف', '', st ? 'الإنجاز ' + pc(sx / st) : '')}${kpi('حققوا الهدف', wt ? `${done} من ${wt}` : '—', wt && done === wt ? 'ok' : wt && !done ? 'warn' : '')}${kpi('العمولة المستحقة', fm(com, 2) + ' ر.س', 'ok')}${kpi('العمولة المعلّقة', fm(pend, 2) + ' ر.س', pend > 0 ? 'warn' : '', 'تُستحق عند تحقيق الهدف')}${kpi('المتوقع بنهاية الفترة', fm(proj) + ' ر.س', '', st ? 'إنجاز متوقع ' + pc(proj / st) : '')}${kpi('نصيب القائمة من مبيعات الموظفين', pc(totS ? sx / totS : NaN))}${kpi('أيام الفترة', `${ic.elapsed} من ${ic.total}`, '', ic.left ? `متبقي ${ic.left} يوم` : 'الفترة اكتملت')}</div>`;
  const cards = `<div class="grid" style="grid-template-columns:repeat(auto-fill,minmax(300px,1fr));gap:12px;margin-bottom:14px">${R.map(r => { const s = ST[r.st], a = fin(r.ach) ? Math.min(1, r.ach) : 1; return `<div class="card icc ${F === r.u ? 'on' : ''}" data-icf="${esc(r.u)}" style="cursor:pointer;margin:0;border-inline-start:5px solid ${s[2]}"><div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:16px">${esc(r.u)}</b><span class="tag ${s[1]}">${s[0]}</span></div>
    <div style="display:flex;justify-content:space-between;margin-top:8px"><span class="mut small">المبيعات</span><b>${fm(r.ex)} ${r.tgt ? '<span class="mut small">/ ' + fm(r.tgt) + '</span>' : ''}</b></div>
    <div class="pbar"><i style="width:${(a * 100).toFixed(1)}%;background:${s[2]}"></i>${r.tgt && fin(r.projAch) && r.projAch < 1.5 ? `<u style="inset-inline-start:${Math.min(100, r.projAch * 100).toFixed(1)}%" title="المتوقع"></u>` : ''}</div>
    <div class="mut small" style="display:flex;justify-content:space-between"><span>${r.tgt ? 'الإنجاز ' + pc(r.ach) : 'بلا هدف'}</span><span>${r.gap > 0 ? 'باقي ' + fm(r.gap) + (fin(r.need) ? ' — ' + fm(r.need) + '/يوم' : '') : r.tgt ? 'تجاوز الهدف ' + fm(r.ex - r.tgt) : ''}</span></div>
    <div style="display:flex;justify-content:space-between;margin-top:8px"><span>العمولة</span><b style="color:${r.com ? 'var(--ok)' : 'var(--mut)'}">${fm(r.com, 2)} ر.س</b></div>${r.pend > 0.005 ? `<div class="mut small">معلّقة ${fm(r.pend, 2)} ر.س حتى تحقيق الهدف</div>` : ''}
    <div style="display:flex;gap:6px;margin-top:10px"><button class="sm" data-icpdf1="${esc(r.u)}">PDF</button><button class="sm" data-icwa="${esc(r.u)}">واتساب</button></div></div>`; }).join('')}</div>`;
  const charts = `<div class="grid g2">${card('الإنجاز مقابل الهدف لكل موظف <span class="mut small">(اضغط على موظف للتفاصيل)</span>', cv('icAch'))}${card('إنجاز الفريق', cv('icG'))}</div>
    <div class="grid g2">${card(`المبيعات التراكمية مقابل الهدف${F ? ' — ' + esc(F) : ''}`, cv('icCum'))}${card(`المبيعات اليومية لأصناف القائمة${F ? ' — ' + esc(F) : ''}`, cv('icDay'))}</div>
    <div class="grid g2">${card(`أعلى الأصناف مبيعاً${F ? ' — ' + esc(F) : ''}`, cv('icTopI'))}${card(`توزيع العمولة على الأصناف${F ? ' — ' + esc(F) : ''}`, cv('icMix'))}</div>`;
  const det = R.filter(r => !F || r.u === F).flatMap(r => r.det.map(d => ({ ...d, earned: r.full ? d.com * r.com / r.full : 0 })));
  const tables = card('ملخص الموظفين', table('tIcS', { title: 'ملخص عمولة أصناف القائمة', sheet: 'الملخص', rows: R, sort: { k: 'المبيعات بعد خصم الضريبة', dir: -1 }, cols: [{ h: 'الموظف', k: 'u' }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'فواتير فيها أصناف القائمة', k: 'inv', t: 'int', sum: 1 }, { h: 'المبيعات بعد خصم الضريبة', k: 'ex', t: 'money', sum: 1 }, { h: 'الهدف', k: 'tgt', t: 'money', sum: 1 }, { h: 'الإنجاز', k: 'ach', t: 'pct' }, { h: 'المتوقع بنهاية الفترة', k: 'proj', t: 'money', sum: 1 }, { h: 'متوسط نسبة العمولة', k: 'rate', t: 'pct' }, { h: 'العمولة المحتسبة', k: 'full', t: 'money', sum: 1 }, { h: 'العمولة المستحقة', k: 'com', t: 'money', sum: 1 }, { h: 'المعلّقة', k: 'pend', t: 'money', sum: 1 }, { h: 'الحالة', k: r => ST[r.st][0], html: r => `<span class="tag ${ST[r.st][1]}">${ST[r.st][0]}</span>` }] }))
    + card(`تفصيل الأصناف${F ? ' — ' + esc(F) : ' — كل الموظفين المحددين'}`, (F ? `<button class="sm link" data-icf="">عرض الكل</button>` : '') + table('tIcD', { title: 'تفصيل عمولة أصناف القائمة' + (F ? ' — ' + F : ''), sheet: 'التفصيل', rows: det, sort: { k: 'المبيعات بعد خصم الضريبة', dir: -1 }, cols: [{ h: 'الموظف', k: 'u' }, { h: 'الباركود', k: x => x.it.code }, { h: 'اسم الصنف', k: x => x.it.name, wrap: 1 }, { h: 'النسبة', k: x => x.it.pct / 100, t: 'pct' }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'المبيعات بعد خصم الضريبة', k: 'ex', t: 'money', sum: 1 }, { h: 'العمولة المحتسبة', k: 'com', t: 'money', sum: 1 }, { h: 'العمولة المستحقة', k: 'earned', t: 'money', sum: 1 }] }))
    + card('قائمة أصناف العمولة', table('tIcI', { title: 'قائمة أصناف العمولة', sheet: 'أصناف العمولة', rows: ic.items, sort: { k: 'المبيعات بعد خصم الضريبة', dir: -1 }, cols: [{ h: 'الباركود', k: x => x.it.code }, { h: 'اسم الصنف (الملف)', k: x => x.it.name, wrap: 1 }, { h: 'الصنف في البرنامج', k: x => (S.D.P[x.it.pid] || {}).name || '', wrap: 1 }, { h: 'المطابقة', k: x => x.it.how }, { h: 'النسبة', k: x => x.it.pct / 100, t: 'pct' }, { h: 'الرصيد', k: x => (S.D.P[x.it.pid] || {}).st ?? '', t: 'num' }, { h: 'الكمية', k: 'q', t: 'num', sum: 1 }, { h: 'المبيعات بعد خصم الضريبة', k: 'ex', t: 'money', sum: 1 }, { h: 'العمولة المستحقة', k: 'com', t: 'money', sum: 1 }] }))
    + (ic.miss.length ? card('أصناف في الملف لم تُطابق', table('tIcM', { title: 'أصناف لم تُطابق', sheet: 'غير مطابق', rows: ic.miss, cols: [{ h: 'الباركود', k: 'code' }, { h: 'اسم الصنف', k: 'name', wrap: 1 }, { h: 'النسبة', k: x => x.pct / 100, t: 'pct' }] }) + '<p class="mut small">صحّح الباركود أو الاسم في الملف ثم ارفعه مرة أخرى.</p>') : '');
  return head + setup + (R.length ? kp + cards + charts + tables : '<div class="empty">اختر موظفاً واحداً على الأقل.</div>');
}
const _incAfter2 = PAGES.incentives.after;
PAGES.incentives.after = function () {
  if (_incAfter2) _incAfter2.call(this);
  const ic = icCalc(); if (!ic.cfg.items.length || !ic.R.length) return;
  const R = ic.R, F = S.sub.icF && R.find(r => r.u === S.sub.icF) ? S.sub.icF : '', RF = R.filter(r => !F || r.u === F);
  chart('icAch', 'bar', { labels: R.map(r => r.u), datasets: [{ label: 'المبيعات بعد خصم الضريبة', data: R.map(r => +r.ex.toFixed(2)), backgroundColor: R.map(r => ST[r.st][2]), borderRadius: 6 }, { label: 'المتوقع بنهاية الفترة', data: R.map(r => +r.proj.toFixed(2)), backgroundColor: 'rgba(46,182,232,.25)', borderRadius: 6 }, { type: 'line', label: 'الهدف', data: R.map(r => r.tgt || null), borderColor: GOLD, borderWidth: 0, pointStyle: 'line', pointRadius: 26, pointBorderWidth: 4, pointBorderColor: GOLD, showLine: false }] },
    { onClick: (e, els, ch) => { if (!els.length) return; const u = ch.data.labels[els[0].index]; S.sub.icF = S.sub.icF === u ? '' : u; S.cache.ic = null; render(); setTimeout(() => $('#icTop') && $('#icTop').scrollIntoView(), 50); }, onHover: (e, els) => { e.native.target.style.cursor = els.length ? 'pointer' : 'default'; } });
  const st = sum(R, r => r.tgt), sx = sum(R, r => r.ex);
  if (st > 0) gauge('icG', sx / st * 100, 120, 'إنجاز الفريق', sx >= st ? 'ok' : sum(R, r => r.proj) >= st ? '' : 'warn', v => fm(v) + '%');
  else chart('icG', 'doughnut', { labels: R.map(r => r.u), datasets: [{ data: R.map(r => +r.ex.toFixed(2)), backgroundColor: COLORS }] }, { plugins: { legend: { position: 'bottom' } } });
  const D = dayList(S.from, ic.end), cols = COLORS;
  const cum = RF.map((r, i) => { let c = 0; return { label: r.u, data: D.map(d => +(c += r.daily[d] || 0).toFixed(2)), borderColor: cols[i % cols.length], backgroundColor: cols[i % cols.length], tension: .25, pointRadius: 0, borderWidth: 3 }; });
  const tl = RF.filter(r => r.tgt > 0).map((r, i) => ({ label: 'هدف ' + r.u, data: dayList(S.from, ic.pEnd).map((_, j, a) => +(r.tgt * (j + 1) / a.length).toFixed(2)).slice(0, D.length), borderColor: cols[R.indexOf(r) % cols.length], borderDash: [6, 5], pointRadius: 0, borderWidth: 1.5, fill: false }));
  chart('icCum', 'line', { labels: D.map(d => d.slice(5)), datasets: [...cum, ...tl] }, { plugins: { tooltip: { mode: 'index', intersect: false } } });
  chart('icDay', 'bar', { labels: D.map(d => d.slice(5)), datasets: RF.map((r, i) => ({ label: r.u, data: D.map(d => +(r.daily[d] || 0).toFixed(2)), backgroundColor: cols[R.indexOf(r) % cols.length], stack: 's' })) }, { scales: { x: { stacked: true }, y: { stacked: true } } });
  const im = new Map(); for (const r of RF) for (const d of r.det) { const o = im.get(d.it) || im.set(d.it, { it: d.it, ex: 0, com: 0 }).get(d.it); o.ex += d.ex; o.com += r.full ? d.com * r.com / r.full : 0; o.cf = (o.cf || 0) + d.com; }
  const I = [...im.values()].sort((a, b) => b.ex - a.ex).slice(0, 12);
  chart('icTopI', 'bar', { labels: I.map(x => short(x.it.name, 30)), datasets: [{ label: 'المبيعات بعد خصم الضريبة', data: I.map(x => +x.ex.toFixed(2)), backgroundColor: NAVY, borderRadius: 4 }] }, { indexAxis: 'y', plugins: { legend: { display: false } } });
  const IC = [...im.values()].sort((a, b) => b.cf - a.cf), top = IC.slice(0, 7), rest = sum(IC.slice(7), x => x.cf);
  chart('icMix', 'doughnut', { labels: [...top.map(x => short(x.it.name, 26)), ...(rest > 0 ? ['أصناف أخرى'] : [])], datasets: [{ data: [...top.map(x => +x.cf.toFixed(2)), ...(rest > 0 ? [+rest.toFixed(2)] : [])], backgroundColor: COLORS }] }, { plugins: { legend: { position: 'bottom' } } });
};

/* ---------- رفع الملف ---------- */
async function importItemCom() {
  const r = await window.api.readExcel(); if (!r || !r.head) return;
  const H = r.head, n = h => normName(h).replace(/[.\s_]/g, '');
  const kC = H.find(h => /^(مالصنف|رقمالصنف|كودالصنف|الكود|كود|code|itemcode|id|الباركود|باركود|barcode)$/.test(n(h))) || H.find(h => /باركود|barcode/.test(n(h)));
  const kN = H.find(h => /اسم|name/.test(n(h))), kP = H.find(h => /عمول|نسب|commission|%/.test(n(h)));
  if (!kP || (!kC && !kN)) return toast('يحتاج الملف أعمدة: الباركود، اسم الصنف، العمولة %', 5000);
  const isBc = kC && /باركود|barcode/.test(n(kC));
  const raw = r.rows.map(row => ({ code: String(cellTxt(row[kC]) ?? '').trim(), name: String(cellTxt(row[kN]) ?? '').trim(), v: cellTxt(row[kP]) })).filter(x => (x.code || x.name) && x.v !== '' && x.v != null);
  const nums = raw.map(x => typeof x.v === 'number' ? x.v : parseFloat(String(x.v).replace(/[^\d.]/g, ''))), frac = nums.filter(fin).length && nums.filter(fin).every(v => v <= 1) && !raw.some(x => /%/.test(String(x.v)));
  const byId = new Map(), byCode = new Map(), byName = new Map();
  for (const p of Object.values(S.D.P)) { byId.set(String(p.id), p); if (p.code) byCode.set(String(p.code).replace(/^0+/, ''), p); byName.set(normName(p.name), p); }
  const items = [];
  raw.forEach((x, i) => { const v = nums[i]; if (!fin(v) || v < 0) return; const pct = frac ? v * 100 : v; const c = x.code.replace(/\.0$/, ''), bc0 = c.replace(/^0+/, ''), bc = bc0.length >= 4 ? bc0 : '\u0000';
    let p = null, how = ''; if (c && (isBc || c.length >= 8) && byCode.has(bc)) { p = byCode.get(bc); how = 'الباركود'; } else if (c && !isBc && byId.has(c)) { p = byId.get(c); how = 'رقم الصنف'; } else if (c && byCode.has(bc)) { p = byCode.get(bc); how = 'الباركود'; } else if (x.name && byName.has(normName(x.name))) { p = byName.get(normName(x.name)); how = 'الاسم'; }
    items.push({ code: c, name: x.name || (p ? p.name : ''), pct: +pct.toFixed(4), pid: p ? p.id : null, how: how || '—' }); });
  await saveCom({ items, itemsAt: TODAY, itemsFile: r.file || '' }); S.cache.ic = null;
  const miss = items.filter(x => x.pid == null).length; toast(`رُفع ${items.length} صنفاً${miss ? ` — ${miss} لم يُطابق` : ' — كلها مطابقة'}${frac ? ' (النسب قُرئت ككسور: 0.05 = 5%)' : ''}`, 5000); render();
}

/* ---------- التقارير ---------- */
function icExcel(only) {
  const ic = icCalc(), R = ic.R.filter(r => !only || r.u === only), sel = only || (ic.cfg.emps.length ? R.map(r => r.u).join('، ') : 'كل الموظفين');
  const sub = `الفترة ${S.from} إلى ${S.to} — الموظفون: ${sel} — الهدف: ${ic.cfg.tgt.value ? fm(ic.cfg.tgt.value) + ' ر.س' : 'بلا هدف'} — ${RULE_N[ic.cfg.tgt.rule]}`;
  const sheets = [{ name: 'الملخص', title: 'ملخص عمولة أصناف القائمة', subtitle: sub, columns: [{ h: 'الموظف', t: 'text', w: 18 }, { h: 'الكمية', t: 'num', sum: 1 }, { h: 'فواتير', t: 'int', sum: 1 }, { h: 'المبيعات بعد خصم الضريبة', t: 'money', sum: 1 }, { h: 'الهدف', t: 'money', sum: 1 }, { h: 'الإنجاز', t: 'pct' }, { h: 'المتوقع بنهاية الفترة', t: 'money', sum: 1 }, { h: 'العمولة المحتسبة', t: 'money', sum: 1 }, { h: 'العمولة المستحقة', t: 'money', sum: 1 }, { h: 'المعلّقة', t: 'money', sum: 1 }, { h: 'الحالة', t: 'text' }], rows: R.map(r => [r.u, r.q, r.inv, +r.ex.toFixed(2), r.tgt, fin(r.ach) ? r.ach : '', +r.proj.toFixed(2), +r.full.toFixed(2), +r.com.toFixed(2), +r.pend.toFixed(2), ST[r.st][0]]) }];
  sheets.push({ name: 'تفصيل الأصناف', title: 'تفصيل الأصناف والعمولة', subtitle: sub, columns: [{ h: 'الموظف', t: 'text' }, { h: 'الباركود', t: 'text', w: 16 }, { h: 'اسم الصنف', t: 'text', w: 44 }, { h: 'النسبة', t: 'pct' }, { h: 'الكمية', t: 'num', sum: 1 }, { h: 'المبيعات بعد خصم الضريبة', t: 'money', sum: 1 }, { h: 'العمولة المحتسبة', t: 'money', sum: 1 }, { h: 'العمولة المستحقة', t: 'money', sum: 1 }], rows: R.flatMap(r => r.det.map(d => [r.u, d.it.code, d.it.name, d.it.pct / 100, d.q, +d.ex.toFixed(2), +d.com.toFixed(2), +(r.full ? d.com * r.com / r.full : 0).toFixed(2)])) });
  const D = dayList(S.from, ic.end); sheets.push({ name: 'يومي', title: 'المبيعات اليومية لأصناف القائمة', subtitle: sub, columns: [{ h: 'التاريخ', t: 'date' }, ...R.map(r => ({ h: r.u, t: 'money', sum: 1 })), { h: 'الإجمالي', t: 'money', sum: 1 }], rows: D.map(d => [d, ...R.map(r => +(r.daily[d] || 0).toFixed(2)), +sum(R, r => r.daily[d] || 0).toFixed(2)]) });
  sheets.push({ name: 'قائمة الأصناف', title: 'قائمة أصناف العمولة', columns: [{ h: 'الباركود', t: 'text', w: 16 }, { h: 'اسم الصنف', t: 'text', w: 44 }, { h: 'النسبة', t: 'pct' }, { h: 'المطابقة', t: 'text' }], rows: ic.cfg.items.map(it => [it.code, it.name, it.pct / 100, it.how]) });
  exportSheets(`عمولة أصناف القائمة ${only || 'المحدد'} ${S.from} إلى ${S.to}.xlsx`, sheets);
}
function icReportHtml(only) {
  const ic = icCalc(), R = ic.R.filter(r => !only || r.u === only), s = S.set, P = s.primary || NAVY, G = s.gold || GOLD;
  const m = (v, d = 2) => fm(v, d), bar = (a, c) => `<div class="pb"><i style="width:${Math.max(0, Math.min(100, (fin(a) ? a : 1) * 100)).toFixed(1)}%;background:${c}"></i></div>`;
  const hdr = `<div class="hd"><div>${s.logo ? `<img src="${esc(s.logo)}">` : ''}</div><div><h1>${esc(s.pharmacy || 'الصيدلية')}</h1><div class="sub">تقرير عمولة أصناف القائمة${only ? ' — ' + esc(only) : ''}</div><div class="sub2">الفترة: ${S.from} إلى ${S.to} (${hijri(S.from)} – ${hijri(S.to)})</div></div></div>`;
  const rules = `<div class="rules">العمولة = النسبة × قيمة البيع بعد خصم الضريبة، للمبيعات الحقيقية فقط (بدون وصفتي)، والمرتجعات مخصومة. الهدف: <b>${ic.cfg.tgt.value ? m(ic.cfg.tgt.value, 0) + ' ر.س' : 'بلا هدف'}</b> لكل موظف ما لم يُحدد هدف خاص — ${RULE_N[ic.cfg.tgt.rule]}.</div>`;
  const kb = (l, v, x = '') => `<div class="kb"><span>${l}</span><b>${v}</b>${x ? `<i>${x}</i>` : ''}</div>`;
  const sx = sum(R, r => r.ex), st = sum(R, r => r.tgt);
  let html = `<section>${hdr}${rules}<div class="kg">${kb('مبيعات القائمة', m(sx, 0) + ' ر.س')}${kb('الهدف', st ? m(st, 0) + ' ر.س' : '—', st ? 'إنجاز ' + pc(sx / st) : '')}${kb('العمولة المستحقة', m(sum(R, r => r.com)) + ' ر.س')}${kb('العمولة المعلّقة', m(sum(R, r => r.pend)) + ' ر.س')}</div>
    <h2>ملخص الموظفين</h2><table><thead><tr><th>الموظف</th><th>الكمية</th><th>المبيعات بعد الضريبة</th><th>الهدف</th><th style="width:22%">الإنجاز</th><th>العمولة المستحقة</th><th>المعلّقة</th><th>الحالة</th></tr></thead><tbody>${R.map(r => `<tr><td><b>${esc(r.u)}</b></td><td>${f2(r.q)}</td><td>${m(r.ex)}</td><td>${r.tgt ? m(r.tgt, 0) : '—'}</td><td>${bar(r.ach, ST[r.st][2])}<small>${r.tgt ? pc(r.ach) : 'بلا هدف'}</small></td><td><b>${m(r.com)}</b></td><td>${m(r.pend)}</td><td><span class="tg" style="background:${ST[r.st][2]}">${ST[r.st][0]}</span></td></tr>`).join('')}</tbody><tfoot><tr><td>الإجمالي</td><td>${f2(sum(R, r => r.q))}</td><td>${m(sx)}</td><td>${st ? m(st, 0) : '—'}</td><td></td><td>${m(sum(R, r => r.com))}</td><td>${m(sum(R, r => r.pend))}</td><td></td></tr></tfoot></table></section>`;
  for (const r of R) {
    html += `<section class="pg">${hdr}<h2>كشف عمولة: ${esc(r.u)}</h2><div class="kg">${kb('المبيعات بعد خصم الضريبة', m(r.ex) + ' ر.س', f2(r.q) + ' وحدة — ' + r.inv + ' فاتورة')}${kb('الهدف', r.tgt ? m(r.tgt, 0) + ' ر.س' : '—', r.tgt ? (r.gap > 0 ? 'باقي ' + m(r.gap, 0) : 'تجاوز بـ ' + m(r.ex - r.tgt, 0)) : '')}${kb('الإنجاز', r.tgt ? pc(r.ach) : '—', r.tgt ? 'المتوقع ' + pc(r.projAch) : '')}${kb('العمولة المستحقة', m(r.com) + ' ر.س', r.pend > 0.005 ? 'معلّقة ' + m(r.pend) : '')}</div>
      ${r.tgt ? `<div class="big">${bar(r.ach, ST[r.st][2])}<div class="st" style="color:${ST[r.st][2]}">${ST[r.st][0]}${r.st !== 'hit' ? ' — العمولة غير مستحقة حتى تحقيق الهدف' : ''}</div></div>` : ''}
      <table><thead><tr><th>#</th><th>الباركود</th><th>اسم الصنف</th><th>النسبة</th><th>الكمية</th><th>المبيعات بعد الضريبة</th><th>العمولة المحتسبة</th><th>المستحقة</th></tr></thead><tbody>${r.det.map((d, i) => `<tr><td>${i + 1}</td><td class="ltr">${esc(d.it.code)}</td><td class="nm">${esc(d.it.name)}</td><td>${f2(d.it.pct)}%</td><td>${f2(d.q)}</td><td>${m(d.ex)}</td><td>${m(d.com)}</td><td><b>${m(r.full ? d.com * r.com / r.full : 0)}</b></td></tr>`).join('') || '<tr><td colspan="8">لا مبيعات لأصناف القائمة في الفترة</td></tr>'}</tbody><tfoot><tr><td colspan="4">الإجمالي</td><td>${f2(r.q)}</td><td>${m(r.ex)}</td><td>${m(r.full)}</td><td>${m(r.com)}</td></tr></tfoot></table>
      <div class="sig"><div>توقيع الموظف<br><br>..............................</div><div>اعتماد المدير<br><br>..............................</div></div></section>`;
  }
  return `<!DOCTYPE html><html lang="ar" dir="rtl"><head><meta charset="utf-8"><base href="%BASE%"><style>
  @font-face{font-family:Cairo;font-weight:400;src:url(vendor/fonts/cairo-arabic-400-normal.woff2)}@font-face{font-family:Cairo;font-weight:700;src:url(vendor/fonts/cairo-arabic-700-normal.woff2)}@font-face{font-family:Cairo;font-weight:900;src:url(vendor/fonts/cairo-arabic-900-normal.woff2)}
  @font-face{font-family:CairoL;font-weight:400;src:url(vendor/fonts/cairo-latin-400-normal.woff2)}@font-face{font-family:CairoL;font-weight:700;src:url(vendor/fonts/cairo-latin-700-normal.woff2)}
  *{box-sizing:border-box}body{margin:0;font:11.5px/1.55 Cairo,CairoL,Tahoma,sans-serif;color:#13203d;-webkit-print-color-adjust:exact;print-color-adjust:exact}
  section{padding:4px 2px}.pg{page-break-before:always}.hd{display:flex;gap:14px;align-items:center;border-bottom:3px solid ${P};padding-bottom:8px;margin-bottom:10px}.hd img{height:58px;border-radius:8px}
  h1{margin:0;font-size:20px;color:${P};font-weight:900}.sub{font-weight:700;font-size:14px;color:${G}}.sub2{color:#5b6b86;font-size:11px}h2{font-size:14px;color:${P};margin:14px 0 6px;font-weight:900}
  .rules{background:#fbf6e6;border:1px solid #efe1ae;border-radius:8px;padding:6px 10px;font-size:10.5px}
  .kg{display:grid;grid-template-columns:repeat(4,1fr);gap:8px;margin:10px 0}.kb{border:1px solid #dde5f0;border-radius:10px;padding:7px 10px}.kb span{display:block;color:#5b6b86;font-size:10px}.kb b{font-size:16px;font-weight:900;color:${P}}.kb i{display:block;font-style:normal;color:#5b6b86;font-size:9.5px}
  table{width:100%;border-collapse:collapse;font-size:10.5px}th{background:${P};color:#fff;padding:5px 6px;font-weight:700;text-align:right}td{padding:4px 6px;border-bottom:1px solid #e6ecf4}tbody tr:nth-child(even) td{background:#f6f9fc}tfoot td{background:#fbf3d9;font-weight:900;border-top:2px solid ${G}}
  thead{display:table-header-group}tr{page-break-inside:avoid}.nm{max-width:260px}.ltr{direction:ltr;text-align:right}
  .pb{height:9px;background:#e8eef6;border-radius:6px;overflow:hidden}.pb i{display:block;height:100%;border-radius:6px}td small{color:#5b6b86}.tg{color:#fff;border-radius:6px;padding:1px 7px;font-size:9.5px;font-weight:700;white-space:nowrap}
  .big{margin:6px 0 10px}.big .pb{height:16px}.st{font-weight:900;margin-top:4px}.sig{display:flex;justify-content:space-between;margin-top:30px;font-weight:700}.sig div{width:40%;text-align:center}
  </style></head><body>${html}<div style="margin-top:14px;color:#8a97ad;font-size:9px;text-align:center">أُنشئ ${new Date().toLocaleString('ar-SA-u-nu-latn')} — PharmaDash</div></body></html>`;
}
async function icPdf(only) {
  if (!window.api.pdfHtml) return toast('حدّث البرنامج لتفعيل تقارير PDF');
  toast('جارٍ تجهيز التقرير…', 1500);
  const f = await window.api.pdfHtml(`عمولة أصناف القائمة ${only || 'المحدد'} ${S.from} إلى ${S.to}.pdf`, icReportHtml(only), false);
  if (f) { toast('حُفظ التقرير'); window.api.showFile(f); }
}
function icWa(u) {
  const r = icCalc().R.find(x => x.u === u); if (!r) return;
  const top = r.det.slice(0, 8).map((d, i) => `${i + 1}) ${d.it.name} — ${f2(d.q)} × ${f2(d.it.pct)}% = ${fm(d.com, 2)}`).join('\n');
  waCompose({ title: 'إرسال كشف العمولة لـ ' + u, role: 'الصيدلي', text: `*كشف عمولة أصناف القائمة — ${S.set.pharmacy || ''}*\nالموظف: ${u}\nالفترة: ${S.from} إلى ${S.to}\n\nالمبيعات بعد خصم الضريبة: ${fm(r.ex, 2)} ر.س${r.tgt ? `\nالهدف: ${fm(r.tgt)} ر.س — الإنجاز ${pc(r.ach)}${r.gap > 0 ? `\nالباقي للهدف: ${fm(r.gap)} ر.س${fin(r.need) ? ` (${fm(r.need)} ر.س يومياً)` : ''}` : ' ✅'}` : ''}\nالعمولة المستحقة: ${fm(r.com, 2)} ر.س${r.pend > 0.005 ? `\nعمولة معلّقة حتى تحقيق الهدف: ${fm(r.pend, 2)} ر.س` : ''}\n\nأعلى الأصناف:\n${top || '—'}` });
}

/* ---------- الأحداث ---------- */
document.addEventListener('click', async e => {
  const b = e.target.closest('#icImp,#icTpl,#icClr,#icPdf,#icXl,[data-icpdf1],[data-icwa],[data-icf]'); if (!b) return; const d = b.dataset;
  if (d.icpdf1 !== undefined) { e.stopPropagation(); icPdf(d.icpdf1); }
  else if (d.icwa !== undefined) { e.stopPropagation(); icWa(d.icwa); }
  else if (d.icf !== undefined) { S.sub.icF = S.sub.icF === d.icf ? '' : d.icf; S.cache.ic = null; render(); setTimeout(() => $('#icTop') && $('#icTop').scrollIntoView(), 50); }
  else if (b.id === 'icImp') importItemCom();
  else if (b.id === 'icPdf') icPdf();
  else if (b.id === 'icXl') icExcel();
  else if (b.id === 'icTpl') exportSheets('نموذج أصناف العمولة.xlsx', [{ name: 'أصناف العمولة', title: 'أصناف عمولة الصيدلي', subtitle: 'العمولة نسبة مئوية من سعر البيع بعد خصم الضريبة', columns: [{ h: 'الباركود', t: 'text', w: 18 }, { h: 'اسم الصنف', t: 'text', w: 44 }, { h: 'العمولة %', t: 'num' }], rows: Object.values(S.D.P).filter(p => p.code && p.vel > 0 && p.margin0 > .3).sort((a, b) => b.vel * unitProfit(b) - a.vel * unitProfit(a)).slice(0, 30).map(p => [String(p.code), p.name, 0]) }]);
  else if (b.id === 'icClr') { await saveCom({ items: [], itemsAt: '', itemsFile: '' }); S.cache.ic = null; render(); }
}, true);
document.addEventListener('change', async e => {
  const t = e.target, d = t.dataset, cfg = icCfg();
  if (t.id === 'icTgtV') await saveCom({ tgt: { ...cfg.tgt, value: +t.value || 0 } });
  else if (t.id === 'icRule') await saveCom({ tgt: { ...cfg.tgt, rule: t.value } });
  else if (d.ictgt !== undefined) { const per = { ...cfg.tgt.per }; if (t.value === '') delete per[d.ictgt]; else per[d.ictgt] = +t.value || 0; await saveCom({ tgt: { ...cfg.tgt, per } }); }
  else if (t.id === 'icAll') await saveCom({ emps: [] });
  else if (d.icemp !== undefined) { const all = allEmps(); let L = cfg.emps.length ? [...cfg.emps] : [...all]; L = t.checked ? [...new Set([...L, d.icemp])] : L.filter(u => u !== d.icemp); await saveCom({ emps: L.length === all.length ? [] : L.length ? L : [d.icemp] }); if (!L.length) toast('يجب اختيار موظف واحد على الأقل'); }
  else return;
  S.cache.ic = null; render();
}, true);
