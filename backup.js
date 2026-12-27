'use strict';
/* PharmaDash — النسخ الاحتياطي الدوري لبيانات البرنامج (في الإعدادات) */

let BK = null;
const bkLoad = async () => { if (!window.api.bkState) return null; BK = await window.api.bkState().catch(() => null); return BK; };
const bkSize = b => b > 1048576 ? (b / 1048576).toFixed(1) + ' م.ب' : Math.max(1, Math.round(b / 1024)) + ' ك.ب';
const bkWhen = iso => { if (!iso) return '—'; const d = new Date(iso); return `${d.toLocaleDateString('en-CA')} ${d.toLocaleTimeString('en-GB', { hour: '2-digit', minute: '2-digit' })}`; };

function bkCard() {
  if (!window.api.bkState) return card('النسخ الاحتياطي', '<div class="mut">أعد تشغيل البرنامج لتفعيل النسخ الاحتياطي.</div>');
  if (!BK) { bkLoad().then(() => { if (S.page === 'settings') { const c = document.getElementById('bkCard'); if (c) c.outerHTML = bkCard(); bkBind(); } }); return '<div class="card" id="bkCard"><div class="mut">جارٍ تحميل حالة النسخ الاحتياطي…</div></div>'; }
  const s = S.set, ev = String(s.backupEvery ?? 24), L = BK.list || [];
  const ago = BK.last ? Math.round((Date.now() - new Date(BK.last)) / 3600e3) : null;
  const st = !BK.last ? '<span class="tag t-warn">لم تُحفظ أي نسخة بعد</span>' : ago > Math.max(48, 2 * (+ev || 24)) ? `<span class="tag t-warn">آخر نسخة منذ ${ago} ساعة</span>` : '<span class="tag t-ok">محمي</span>';
  return `<div class="card" id="bkCard"><div class="bk-h"><h3>🛡 النسخ الاحتياطي لبيانات البرنامج</h3>${st}</div>
    <div class="note" style="margin:8px 0 12px">تُحفظ نسخة من كل ما سجّلته في البرنامج (الإعدادات، المهام، العمولات، الآجل والتحصيل، اليومية ومبالغ الشبكة، المصروفات، الضريبة، الأذكار…) في مجلد داخل مجلد البرنامج. لا تُنسخ بيانات أوريجا نفسها لأنها تُقرأ من جديد في كل تحديث. لا تُحفظ نسخة جديدة إذا لم يتغيّر شيء.</div>
    <div class="bk-grid">
      <div class="bk-k"><span>آخر نسخة</span><b>${bkWhen(BK.last)}</b><i>${esc(BK.reason || '')}</i></div>
      <div class="bk-k"><span>عدد النسخ المحفوظة</span><b>${L.length}</b><i>يُحتفظ بآخر ${+s.backupKeep || 30}</i></div>
      <div class="bk-k wide"><span>مجلد النسخ</span><b class="bk-path" dir="ltr" title="${esc(BK.dir)}">${esc(BK.dir)}</b><i><a href="#" id="bkOpen">فتح المجلد</a> · <a href="#" id="bkPick">تغيير المجلد</a>${s.backupDir ? ' · <a href="#" id="bkDef">الرجوع لمجلد البرنامج</a>' : ''}</i></div>
    </div>
    <div class="form" style="margin-top:12px">
      <label>تكرار النسخ التلقائي<select id="bkEvery">${[['1', 'كل ساعة'], ['6', 'كل 6 ساعات'], ['12', 'كل 12 ساعة'], ['24', 'يومياً'], ['168', 'أسبوعياً'], ['0', 'إيقاف النسخ التلقائي']].map(([v, n]) => `<option value="${v}" ${ev === v ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label>عدد النسخ المحتفظ بها<select id="bkKeep">${[7, 14, 30, 60, 90].map(n => `<option ${(+s.backupKeep || 30) === n ? 'selected' : ''}>${n}</option>`).join('')}</select></label>
      <label class="chk-l"><input type="checkbox" id="bkExit" ${s.backupOnExit !== false ? 'checked' : ''}> نسخة عند إغلاق البرنامج (إذا تغيّرت البيانات)</label>
    </div>
    <div style="display:flex;gap:8px;margin:12px 0"><button class="pri" id="bkNow">💾 نسخة احتياطية الآن</button></div>
    ${L.length ? `<div class="tw" style="max-height:300px"><table class="dy-t"><thead><tr><th>التاريخ والوقت</th><th>السبب</th><th>الملفات</th><th>الحجم</th><th></th></tr></thead><tbody>${L.map((b, i) => `<tr${i === 0 ? ' class="strong"' : ''}><td class="n">${bkWhen(b.at)}</td><td>${esc(b.reason)}</td><td class="n">${b.files}</td><td class="n">${bkSize(b.bytes)}</td><td><button class="sm" data-bkres="${esc(b.name)}">استعادة</button></td></tr>`).join('')}</tbody></table></div>` : ''}
  </div>`;
}
function bkBind() {
  const e = id => document.getElementById(id); if (!e('bkCard') || !BK) return;
  const set = (k, v) => { S.set[k] = v; window.api.setSettings(S.set); };
  const reload = async () => { await bkLoad(); const c = e('bkCard'); if (c) { c.outerHTML = bkCard(); bkBind(); } };
  e('bkEvery').onchange = ev => { set('backupEvery', +ev.target.value); toast(+ev.target.value ? 'تم حفظ تكرار النسخ' : 'أُوقف النسخ التلقائي'); reload(); };
  e('bkKeep').onchange = ev => { set('backupKeep', +ev.target.value); reload(); };
  e('bkExit').onchange = ev => set('backupOnExit', ev.target.checked);
  e('bkOpen').onclick = ev => { ev.preventDefault(); window.api.bkOpen(); };
  e('bkPick').onclick = async ev => { ev.preventDefault(); const d = await window.api.bkPick(); if (d) { set('backupDir', d); setTimeout(reload, 300); } };
  if (e('bkDef')) e('bkDef').onclick = ev => { ev.preventDefault(); set('backupDir', ''); setTimeout(reload, 300); };
  e('bkNow').onclick = async () => {
    const b = e('bkNow'); b.disabled = true; b.textContent = 'جارٍ الحفظ…';
    const r = await window.api.bkNow(); b.disabled = false;
    if (r && r.error) toast('تعذّر حفظ النسخة: ' + r.error + ' — جرّب اختيار مجلد آخر', 6000); else toast(`تم حفظ نسخة احتياطية (${r.files} ملف)`);
    reload();
  };
  document.querySelectorAll('[data-bkres]').forEach(btn => btn.onclick = async () => {
    const b = (BK.list || []).find(x => x.name === btn.dataset.bkres);
    if (!confirm(`استعادة بيانات البرنامج من نسخة ${bkWhen(b && b.at)}؟\n\nسيُحفظ الوضع الحالي أولاً في نسخة «قبل الاستعادة»، ثم يُعاد تشغيل البرنامج.`)) return;
    const r = await window.api.bkRestore(btn.dataset.bkres);
    if (r && r.error) toast('تعذّرت الاستعادة: ' + r.error, 6000); else toast('تمت الاستعادة — جارٍ إعادة تشغيل البرنامج…', 4000);
  });
}
(function () {
  const P = PAGES.settings, h0 = P.html, a0 = P.after;
  P.html = function () { return h0.call(this) + bkCard(); };
  P.after = function () { a0 && a0.call(this); bkBind(); if (BK) bkLoad().then(() => { const c = document.getElementById('bkCard'); if (c && S.page === 'settings') { c.outerHTML = bkCard(); bkBind(); } }); };
})();
