'use strict';
/* PharmaDash — عدادات الذكر وورد القرآن اليومي (5 آيات) بالتجويد في الصفحة الرئيسية */

let QD = null, Q_OFF = null, _qLoad = null, DEEN = null, _dLoad = null;
const Q_TOTAL = 6236;
// نص المصحف (2 م.ب) يُحمَّل في الخلفية بعد فتح البرنامج بدلاً من تأخير بدء التشغيل
function qReady() {
  if (QD) return Promise.resolve();
  return _qLoad ||= new Promise((res, rej) => { const sc = document.createElement('script'); sc.src = 'quran-data.js'; sc.onload = () => { QD = window.QURAN; const o = [0]; for (const x of QD.s) o.push(o[o.length - 1] + x.length); Q_OFF = o; res(); }; sc.onerror = () => { _qLoad = null; rej(new Error('quran-data')); }; document.head.append(sc); });
}
// العدادات وموضع الورد في ملف مستقل صغير (deen.json) بدل إعادة كتابة ملف الإعدادات مع كل ضغطة
function deenReady() {
  if (DEEN) return Promise.resolve();
  return _dLoad ||= (async () => {
    const st = await window.api.storeGet('deen', null);
    DEEN = st || { dhikr: S.set.dhikr || { t: 0, i: 0, s: 0 }, quran: S.set.quran || null };
    if (S.set.dhikr || S.set.quran) { delete S.set.dhikr; delete S.set.quran; window.api.storeSet('deen', DEEN); window.api.setSettings(S.set); }
  })();
}
const arNum = n => String(n).replace(/\d/g, d => '٠١٢٣٤٥٦٧٨٩'[d]);
const qLoc = g => { g = ((g % Q_TOTAL) + Q_TOTAL) % Q_TOTAL; let s = 0; while (Q_OFF[s + 1] <= g) s++; return { s, a: g - Q_OFF[s] }; };
const TJ = [['مد لازم ٦ حركات', 'madd6'], ['مد واجب متصل', 'maddw'], ['مد جائز', 'maddj'], ['مد طبيعي', 'madd2'], ['قلقلة', 'qal'], ['تفخيم', 'tfk'], ['غنة وإخفاء وإدغام وإقلاب', 'ghn'], ['لا يُلفظ', 'sil']];
const TJ_CLS = ['madd6', 'maddw', 'maddj', 'madd2', 'qal', 'tfk', 'ghn', 'ghn', 'ghn', 'sil', 'sil', 'sil', 'ghn', 'ghn', 'ghn', 'sil', 'sil', 'sil'];
const DK = [['t', 'سبحان الله', 'SubhanAllah', 33, '#2EB6E8'], ['i', 'أستغفر الله', 'Astaghfirullah', 100, '#34d399'], ['s', 'اللهم صلِّ على محمد ﷺ', 'Salawat upon the Prophet ﷺ', 100, '#C9A227']];

function deenState() {
  const d = DEEN.dhikr ||= { t: 0, i: 0, s: 0 };
  let q = DEEN.quran;
  if (!q || !fin(q.pos)) q = DEEN.quran = { start: TODAY, day: TODAY, pos: 0, today: 0, fs: 22, tj: true };
  else if (q.day < TODAY) { const nx = Math.max(q.far ?? q.pos, q.today ?? q.pos) + 5; if (nx >= Q_TOTAL) q.k = (q.k || 0) + 1; q.today = q.pos = q.far = nx % Q_TOTAL; q.day = TODAY; q.n = (q.n || 1) + 1; deenSave(true); }
  q.n ||= 1; if (!q.fs2) { q.fs = 22; q.fs2 = 1; } q.today ??= q.pos; q.far ??= q.pos;
  return { d, q };
}
let _dkT = null;
function deenSave(now) { clearTimeout(_dkT); const f = () => DEEN && window.api.storeSet('deen', DEEN); if (now) f(); else _dkT = setTimeout(f, 500); }

function dhikrHtml() {
  const { d } = deenState(), C = 2 * Math.PI * 34;
  return `<div class="dk-wrap">${DK.map(([k, ar, en, cyc, col], i) => { const v = d[k] || 0, p = (v % cyc) / cyc; return `<div class="dk" data-dk="${k}" style="--c:${col};--d:${i * 120 + 500}ms" title="اضغط للعدّ">
      <svg class="dk-ring" viewBox="0 0 80 80"><circle cx="40" cy="40" r="34" class="bg"/><circle cx="40" cy="40" r="34" class="fg" stroke-dasharray="${C.toFixed(1)}" stroke-dashoffset="${(C * (1 - p)).toFixed(1)}"/></svg>
      <b class="dk-n">${fm(v)}</b><span class="dk-t" data-nt>${ar}</span><small class="dk-en">${en}</small>
      <button class="dk-r" data-dkr="${k}" title="تصفير">↺</button></div>`; }).join('')}</div>`;
}
let qCur = 0, qTimer = null;
function qAyahHtml(L) {
  const bas = L.a === 0 && L.s !== 0 && L.s !== 8 ? '<span class="qs-bas">بِسْمِ ٱللَّهِ ٱلرَّحْمَـٰنِ ٱلرَّحِيمِ</span>' : '';
  return bas + QD.s[L.s][L.a].map(x => typeof x === 'string' ? esc(x) : `<span class="tj-${TJ_CLS[x[1]]}">${esc(x[0])}</span>`).join('') + `<span class="q-num">﴿${arNum(L.a + 1)}﴾</span>`;
}
function quranHtml(dir = '') {
  const { q } = deenState(), A = [];
  for (let k = 0; k < 5; k++) A.push(qLoc(q.pos + k));
  const F = A[0], Z = A[4], prog = Math.min(100, (q.pos + 5) / Q_TOTAL * 100), isToday = q.pos === q.today;
  const legend = TJ.map(([n, c]) => `<span><i class="tj-${c}">●</i>${n}</span>`).join('');
  return `<section class="qstrip ${q.tj ? '' : 'no-tj'}" id="qCard" data-nt>
    <div class="qs-side"><span class="q-ico">۞</span><div class="qs-lbl"><b>ورد اليوم</b><small>${F.s === Z.s ? `سورة ${QD.names[F.s]} — الآيات ${arNum(F.a + 1)}–${arNum(Z.a + 1)}` : `${QD.names[F.s]} ${arNum(F.a + 1)} — ${QD.names[Z.s]} ${arNum(Z.a + 1)}`}</small><small class="qs-day">اليوم ${arNum(q.n || 1)}</small></div></div>
    <button class="qs-nav" id="qPrev" title="الآيات الخمس السابقة">❯</button>
    <div class="qs-view qs-all"><div class="qs-ay ${dir}" style="font-size:${q.fs || 22}px">${A.map((L, i) => `${L.a === 0 ? `<span class="qs-sura" style="--i:${i}">سورة ${QD.names[L.s]}</span>` : ''}<span class="qs-one" style="--i:${i}">${qAyahHtml(L)}</span>`).join(' ')}</div></div>
    <button class="qs-nav" id="qNext" title="الآيات الخمس التالية">❮</button>
    <div class="qs-tools">
      <div class="qs-btns">${isToday ? '' : '<button id="qToday" title="العودة لورد اليوم">⟲</button>'}<button data-qfs="-2" title="تصغير الخط">ا−</button><button data-qfs="2" title="تكبير الخط">ا+</button><button id="qTj" class="${q.tj ? 'on' : ''}" title="ألوان التجويد">ت</button><span class="qs-leg">${legend}</span></div>
    </div>
    <div class="qs-prog" title="${prog.toFixed(1)}% من الختمة"><i style="width:${prog.toFixed(2)}%"></i></div>
  </section>`;
}
function qFit() {
  const v = document.querySelector('#qCard .qs-view'), a = v && v.querySelector('.qs-ay'); if (!a) return 0;
  a.style.removeProperty('--sx'); a.classList.remove('qs-scroll');
  const over = a.scrollWidth - v.clientWidth;
  if (over > 4) { const t = Math.max(6, over / 70); a.style.setProperty('--sx', over + 'px'); a.style.setProperty('--st', t + 's'); a.classList.add('qs-scroll'); return t * 1000 + 3500; }
  return 0;
}
function qShow(k, dir) {
  const card = document.getElementById('qCard'); if (!card) return;
  const { q } = deenState(); qCur = (k + 5) % 5; const L = qLoc(q.pos + qCur);
  const a = card.querySelector('.qs-ay'); a.classList.add('qs-out');
  setTimeout(() => {
    a.className = 'qs-ay ' + (dir || 'qs-in'); a.innerHTML = qAyahHtml(L);
    card.querySelector('.qs-lbl small').textContent = `سورة ${QD.names[L.s]} — آية ${arNum(L.a + 1)}`;
    card.querySelectorAll('.qs-dots i').forEach((d, j) => d.classList.toggle('on', j === qCur));
    qPlan();
  }, 280);
}
function qPlan() { clearTimeout(qTimer); return; // الآيات الخمس ظاهرة معاً — لا تبديل تلقائي
}
function qPlanOld() {
  clearTimeout(qTimer); const card = document.getElementById('qCard'); if (!card) return;
  const extra = qFit();
  qTimer = setTimeout(function tick() { const c = document.getElementById('qCard'); if (!c) return; if (c.matches(':hover')) { qTimer = setTimeout(tick, 1500); return; } qShow(qCur + 1); }, Math.max(9000, extra));
}
function deenMount() {
  deenReady().then(() => {
    const hin = document.querySelector('.home .hero-in'); if (!hin || hin.querySelector('.dk-wrap')) return;
    hin.insertAdjacentHTML('beforeend', dhikrHtml());
    // ورد القرآن لم يعد يُعرض كشريط في الصفحة؛ يُفتح من أيقونة ۞ في شريط الأدوات داخل نافذة منبثقة
  }).catch(e => window.api.log && window.api.log('deen ' + e.message));
}
const _homeAfterD = PAGES.home.after;
PAGES.home.after = function () { _homeAfterD.call(this); try { deenMount(); } catch (e) { window.api.log && window.api.log('deen ' + e.message); } };

function qGo(delta, toToday) {
  const { q } = deenState(), card = document.getElementById('qCard'); if (!card) return;
  q.pos = toToday ? q.today : ((q.pos + delta) % Q_TOTAL + Q_TOTAL) % Q_TOTAL; if (delta > 0 && q.pos > (q.far ?? 0)) q.far = q.pos; deenSave();
  qCur = 0; card.querySelector('.qs-ay').classList.add(delta < 0 ? 'q-out-r' : 'q-out-l');
  setTimeout(() => { card.outerHTML = quranHtml(delta < 0 ? 'q-in-r' : 'q-in-l'); qPlan(); }, 300);
}
function dkTap(el, k) {
  const { d } = deenState(), cfg = DK.find(x => x[0] === k), cyc = cfg[3]; d[k] = (d[k] || 0) + 1; deenSave();
  const v = d[k], n = el.querySelector('.dk-n'), C = 2 * Math.PI * 34, fg = el.querySelector('.fg');
  n.textContent = fm(v); n.classList.remove('bump'); void n.offsetWidth; n.classList.add('bump');
  fg.style.strokeDashoffset = (C * (1 - (v % cyc) / cyc)).toFixed(1);
  const p = document.createElement('i'); p.className = 'dk-plus'; p.textContent = '+1'; el.appendChild(p); setTimeout(() => p.remove(), 900);
  const r = document.createElement('i'); r.className = 'dk-rip'; el.appendChild(r); setTimeout(() => r.remove(), 650);
  if (v % cyc === 0) { el.classList.add('dk-done'); for (let j = 0; j < 12; j++) { const s = document.createElement('i'); s.className = 'dk-spark'; s.style.setProperty('--a', (j * 30) + 'deg'); el.appendChild(s); setTimeout(() => s.remove(), 1000); } setTimeout(() => el.classList.remove('dk-done'), 1000); }
}
function dkReset(el, k) {
  const { d } = deenState(); if (!d[k]) return; d[k] = 0; deenSave(true);
  const n = el.querySelector('.dk-n'); el.classList.add('dk-reset'); setTimeout(() => { n.textContent = '0'; el.querySelector('.fg').style.strokeDashoffset = (2 * Math.PI * 34).toFixed(1); }, 250); setTimeout(() => el.classList.remove('dk-reset'), 700);
}
document.addEventListener('click', e => {
  const r = e.target.closest('[data-dkr]'); if (r) { e.stopPropagation(); const el = r.closest('.dk'); if (r.dataset.armed) { dkReset(el, r.dataset.dkr); delete r.dataset.armed; r.classList.remove('armed'); } else { r.dataset.armed = 1; r.classList.add('armed'); r.title = 'اضغط مرة أخرى للتصفير'; setTimeout(() => { delete r.dataset.armed; r.classList.remove('armed'); }, 2500); } return; }
  const dk = e.target.closest('.dk[data-dk]'); if (dk) return dkTap(dk, dk.dataset.dk);
  if (e.target.closest('#qNext')) return qGo(5);
  if (e.target.closest('#qPrev')) return qGo(-5);
  if (e.target.closest('#qToday')) { e.preventDefault(); return qGo(0, true); }
  const fs = e.target.closest('[data-qfs]'); if (fs) { const { q } = deenState(); q.fs = Math.max(16, Math.min(34, (q.fs || 22) + +fs.dataset.qfs)); deenSave(); const t = document.querySelector('#qCard .qs-ay'); if (t) { t.style.fontSize = q.fs + 'px'; qPlan(); } return; }
  if (e.target.closest('#qTj')) { const { q } = deenState(); q.tj = !q.tj; deenSave(); const c = document.getElementById('qCard'); if (c) { c.outerHTML = quranHtml(); qPlan(); } return; }
  const qa = e.target.closest('[data-qa]'); if (qa) return qShow(+qa.dataset.qa);
}, true);
document.addEventListener('keydown', e => { if (!QD || !DEEN || !document.getElementById('qCard') || e.target.closest('input,textarea,select')) return; const inModal = document.getElementById('qModal') && document.getElementById('qModal').classList.contains('on'); if (S.page !== 'home' && !inModal) return; if (e.key === 'ArrowLeft' || e.key === 'PageDown') qGo(5); else if (e.key === 'ArrowRight' || e.key === 'PageUp') qGo(-5); else if (e.key === 'Escape' && inModal) qClose(); });

/* ============ ورد اليوم في نافذة منبثقة + أيقونة في شريط الأدوات ============ */
(function () {
  // تنسيق النافذة (يُحقن مرة واحدة ليعمل في التطبيق المكتبي والجوال معاً)
  if (!document.getElementById('qModalCss')) {
    const st = document.createElement('style'); st.id = 'qModalCss';
    st.textContent = `
    .q-open-btn{display:inline-flex;align-items:center;justify-content:center;gap:6px;font-size:18px;line-height:1;cursor:pointer}
    #qModal{position:fixed;inset:0;z-index:9200;display:none}
    #qModal.on{display:block}
    #qModal .qm-back{position:absolute;inset:0;background:rgba(10,20,45,.55);backdrop-filter:blur(2px)}
    #qModal .qm-box{position:absolute;left:50%;top:50%;transform:translate(-50%,-50%);width:min(700px,94vw);max-height:90vh;overflow:auto;-webkit-overflow-scrolling:touch;background:#fffdf7;border-radius:20px;box-shadow:0 24px 70px rgba(0,0,0,.4);padding:20px 18px}
    #qModal .qm-x{position:absolute;inset-inline-start:14px;top:14px;width:36px;height:36px;border:0;border-radius:10px;background:#eef2f9;color:#1A2D5A;font-size:16px;font-weight:800;cursor:pointer}
    #qModal .qstrip{display:flex;flex-direction:column;gap:14px;background:transparent;border:0;box-shadow:none;padding:0;max-width:100%}
    #qModal .qs-side{display:flex;align-items:center;gap:10px;order:0}
    #qModal .qs-side .q-ico{font-size:30px;color:#C9A227}
    #qModal .qs-lbl b{font-size:18px;color:#1A2D5A}
    #qModal .qs-view{order:1;overflow:visible;max-width:100%}
    #qModal .qs-ay{display:block;text-align:center;line-height:2.5}
    #qModal .qs-one{display:block;margin:12px 0}
    #qModal .qs-bas{display:block;margin:6px 0 10px;color:#1A2D5A;font-weight:700}
    #qModal .qs-sura{display:block;font-weight:800;color:#1A2D5A;margin:14px 0 6px;font-size:1.1em}
    #qModal #qPrev{order:3}#qModal #qNext{order:2}
    #qModal .qs-nav{width:100%;min-height:46px;border-radius:12px;background:#1A2D5A;color:#fff;border:0;font-size:16px;font-weight:800;cursor:pointer}
    #qModal .qs-nav#qNext::after{content:" الآيات التالية"}#qModal .qs-nav#qPrev::after{content:" الآيات السابقة"}
    #qModal .qs-tools{order:4;display:flex;justify-content:center}
    #qModal .qs-btns{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;align-items:center}
    #qModal .qs-btns button{min-width:42px;min-height:40px;border-radius:10px;border:1px solid #e1e8f2;background:#fff;cursor:pointer}
    #qModal .qs-leg{display:flex;flex-wrap:wrap;gap:8px;justify-content:center;font-size:11px;margin-top:6px}
    #qModal .qs-prog{order:5;height:7px;background:#eceff5;border-radius:6px;overflow:hidden}
    #qModal .qs-prog i{display:block;height:100%;background:linear-gradient(90deg,#2EB6E8,#C9A227)}
    body.mb #qOpenBtn{display:none !important}`;
    document.head.appendChild(st);
  }
  window.qOpen = function qOpen() {
    Promise.all([typeof qReady === 'function' ? qReady() : 0, typeof deenReady === 'function' ? deenReady() : 0]).then(() => {
      let ov = document.getElementById('qModal');
      if (!ov) { ov = document.createElement('div'); ov.id = 'qModal'; document.body.appendChild(ov); }
      ov.innerHTML = `<div class="qm-back"></div><div class="qm-box"><button class="qm-x" id="qModalX" title="إغلاق">✕</button>${quranHtml('qs-enter')}</div>`;
      ov.classList.add('on');
      ov.querySelector('.qm-back').onclick = window.qClose;
      const x = document.getElementById('qModalX'); if (x) x.onclick = window.qClose;
      try { qPlan(); } catch (e) { }
    }).catch(e => window.api && window.api.log && window.api.log('qOpen ' + e.message));
  };
  window.qClose = function qClose() { const ov = document.getElementById('qModal'); if (ov) ov.classList.remove('on'); };
  function mountQBtn() {
    const ctl = document.querySelector('#bar .bar-ctl'); if (!ctl || document.getElementById('qOpenBtn')) return;
    const b = document.createElement('button'); b.id = 'qOpenBtn'; b.type = 'button'; b.className = 'q-open-btn'; b.title = 'ورد اليوم'; b.innerHTML = '۞';
    b.onclick = window.qOpen; ctl.appendChild(b);
  }
  let n = 0; const iv = setInterval(() => { mountQBtn(); if (document.getElementById('qOpenBtn') || ++n > 30) clearInterval(iv); }, 400);
  if (document.readyState !== 'loading') mountQBtn(); else document.addEventListener('DOMContentLoaded', mountQBtn);
})();

if (S.page === 'home' && S.D) render();
