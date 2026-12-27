'use strict';
/* =========================================================================
   إضافات: تنبيهات ويندوز الاستباقية + تقرير صباحي تلقائي + وضع شاشة العرض (Kiosk)
   ========================================================================= */
(() => {
  const api = window.api || {};
  const setf = (k, v) => { S.set[k] = v; try { api.setSettings && api.setSettings(S.set); } catch (e) { /* */ } };
  const on = k => S.set[k] !== false; // الافتراضي مُفعّل
  const phName = () => S.set.pharmacy || 'صيدلية السلطان';

  /* ---------- 1) تنبيهات ويندوز الاستباقية ---------- */
  let _notSeen = { date: '', keys: {} };
  store.get('notifSeen', null).then(v => { if (v) _notSeen = v; });
  async function checkNotif() {
    if (!on('notifEnabled') || !S.D || !api.notify || typeof alertsList !== 'function') return;
    const urgent = alertsList().filter(a => a.sev === 'عاجل');
    if (_notSeen.date !== TODAY) _notSeen = { date: TODAY, keys: {} };
    const fresh = urgent.filter(a => !_notSeen.keys[a.type + '|' + a.item]);
    if (!fresh.length) return;
    const byType = {}; for (const a of fresh) byType[a.type] = (byType[a.type] || 0) + 1;
    const head = Object.entries(byType).map(([t, n]) => `${t}: ${n}`).join(' • ');
    const lines = fresh.slice(0, 4).map(a => `• ${a.item} — ${a.type}`).join('\n');
    const body = `${head}\n${lines}${fresh.length > 4 ? `\nو${fresh.length - 4} أخرى…` : ''}`;
    try { await api.notify(`🔔 ${fresh.length} تنبيه عاجل — ${phName()}`, body); } catch (e) { /* */ }
    for (const a of fresh) _notSeen.keys[a.type + '|' + a.item] = 1;
    store.set('notifSeen', _notSeen);
  }

  /* ---------- 2) تقرير صباحي تلقائي ---------- */
  let _digest = { date: '' };
  store.get('digestDone', null).then(v => { if (v) _digest = v; });
  async function checkDigest() {
    if (!on('digestEnabled') || !S.D || typeof morningText !== 'function') return;
    const hour = new Date().getHours(), want = +S.set.digestHour || 9;
    if (hour < want) return;
    if (_digest.date === TODAY) return;
    _digest = { date: TODAY }; store.set('digestDone', _digest);
    const txt = morningText();
    if (api.notify) { const b = txt.split('\n').slice(1, 5).join('\n'); api.notify(`☀️ ملخص الصباح جاهز — ${phName()}`, b || 'اضغط لعرض ملخص اليوم'); }
    if (S.set.digestWa && (S.set.ownerPhone || S.set.phone) && typeof waCompose === 'function') {
      waCompose({ title: 'التقرير الصباحي', text: txt, phone: S.set.ownerPhone || S.set.phone, name: 'المالك', role: 'المالك' });
    } else { digestModal(txt); }
  }
  function digestModal(txt) {
    modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:8px"><h3 style="margin:0">☀️ ملخص الصباح</h3><button class="ico-btn" id="dgX">✕</button></div>
      <pre style="white-space:pre-wrap;font-family:Cairo,Tahoma,Arial;font-size:14px;line-height:1.7;background:var(--card2,#f4f7fc);border:1px solid var(--bd,#e2e8f3);border-radius:10px;padding:14px;max-height:55vh;overflow:auto">${esc(txt)}</pre>
      <div style="display:flex;gap:8px;margin-top:12px;flex-wrap:wrap"><button class="pri" id="dgWa">📱 إرسال واتساب</button><button id="dgCopy">نسخ</button><button id="dgClose">إغلاق</button></div>`);
    const box = $('#mbox');
    box.onclick = e => {
      const id = e.target.id;
      if (id === 'dgX' || id === 'dgClose') return closeModal();
      if (id === 'dgWa' && typeof waCompose === 'function') { closeModal(); waCompose({ title: 'التقرير الصباحي', text: txt, phone: S.set.ownerPhone || S.set.phone || '', name: 'المالك', role: 'المالك' }); }
      if (id === 'dgCopy') { try { navigator.clipboard.writeText(txt); toast('نُسخ'); } catch (e) { /* */ } }
    };
  }

  /* ---------- 3) وضع شاشة العرض (Kiosk) ---------- */
  let kTimer = null, kClock = null, kIdx = 0;
  const money = v => (typeof fm === 'function' ? fm(v) : Math.round(v || 0));
  function kSlides() {
    const D = S.D, md = D.maxD, ym = md.slice(0, 7);
    const dayInv = D.SH.filter(h => h.d === md), dayReal = dayInv.filter(h => !h.w), dayWas = dayInv.filter(h => h.w);
    const daySales = sum(dayReal, h => h.tot), dayWasV = sum(dayWas, h => h.tot), dayPr = sum(dayReal, h => h.tot - h.tax - h.cost);
    const mReal = D.SH.filter(h => !h.w && h.d.startsWith(ym)), mSales = sum(mReal, h => h.tot), tgt = +S.set.monthlyTarget || 0;
    const items = {}; for (const h of dayInv) for (const l of h.lines) { const p = D.P[l.p] || {}; const o = items[l.p] || (items[l.p] = { n: p.name || ('صنف #' + l.p), q: 0, v: 0 }); o.q += l.q; o.v += l.tot; }
    const top = Object.values(items).sort((a, b) => b.q - a.q).slice(0, 5);
    const urgent = (typeof alertsList === 'function' ? alertsList() : []).filter(a => a.sev === 'عاجل');
    const S1 = `<div class="kq"><div class="kq-l">مبيعات آخر يوم مسجّل (${md})</div><div class="kq-v">${money(daySales)} <small>ر.س</small></div>
      <div class="kq-row"><div><span>عدد الفواتير</span><b>${fm(dayReal.length)}</b></div><div><span>مجمل الربح</span><b>${money(dayPr)}</b></div><div><span>وصفتي</span><b>${money(dayWasV)}</b></div></div></div>`;
    const pct = tgt ? Math.min(100, mSales / tgt * 100) : 0;
    const S2 = `<div class="kq"><div class="kq-l">مبيعات الشهر مقابل الهدف</div><div class="kq-v">${money(mSales)} <small>ر.س</small></div>
      ${tgt ? `<div class="kbar"><div class="kbar-f" style="width:${pct.toFixed(0)}%"></div></div><div class="kq-sub">${pct.toFixed(0)}% من هدف ${money(tgt)} — المتبقي ${money(Math.max(0, tgt - mSales))}</div>` : '<div class="kq-sub">لم يُحدَّد هدف شهري</div>'}</div>`;
    const S3 = `<div class="kq"><div class="kq-l">أعلى 5 أصناف — آخر يوم</div><div class="ktop">${top.length ? top.map((t, i) => `<div class="ktr"><span class="kri">${i + 1}</span><span class="krn">${esc(t.n)}</span><span class="krq">${fm(t.q)} وحدة</span></div>`).join('') : '<div class="kq-sub">لا مبيعات</div>'}</div></div>`;
    const S4 = `<div class="kq"><div class="kq-l">التنبيهات العاجلة</div><div class="kq-v" style="color:${urgent.length ? '#e0583a' : '#0f7a39'}">${fm(urgent.length)}</div>
      <div class="ktop">${urgent.slice(0, 4).map(a => `<div class="ktr"><span class="krn">${esc(a.item)}</span><span class="krq">${esc(a.type)}</span></div>`).join('') || '<div class="kq-sub">لا تنبيهات عاجلة 👍</div>'}</div></div>`;
    return [S1, S2, S3, S4];
  }
  function kRender() {
    const ov = $('#kioskOv'); if (!ov || !S.D) return;
    const slides = kSlides(); kIdx = kIdx % slides.length;
    const stage = ov.querySelector('#kStage'); if (stage) stage.innerHTML = slides[kIdx];
    const dots = ov.querySelector('#kDots'); if (dots) dots.innerHTML = slides.map((_, i) => `<i class="${i === kIdx ? 'on' : ''}"></i>`).join('');
  }
  function kioskStart() {
    if (!S.D) { toast('لا توجد بيانات بعد'); return; }
    if ($('#kioskOv')) return;
    api.setFullScreen && api.setFullScreen(true);
    const ov = document.createElement('div'); ov.id = 'kioskOv';
    ov.innerHTML = `<div class="k-top"><div class="k-ph">${esc(phName())}</div><div class="k-clock" id="kClock"></div><button class="k-x" id="kExit" title="خروج (Esc)">✕ خروج</button></div>
      <div class="k-stage" id="kStage"></div><div class="k-dots" id="kDots"></div>`;
    document.body.appendChild(ov);
    kIdx = 0; kRender();
    kTimer = setInterval(() => { kIdx++; kRender(); }, 8000);
    const tick = () => { const c = $('#kClock'); if (c) c.textContent = new Date().toLocaleTimeString('ar-SA', { hour: '2-digit', minute: '2-digit' }) + ' — ' + new Date().toLocaleDateString('en-CA'); };
    tick(); kClock = setInterval(tick, 10000);
    $('#kExit').onclick = kioskStop;
    document.addEventListener('keydown', kKey);
  }
  function kioskStop() {
    const ov = $('#kioskOv'); if (ov) ov.remove();
    clearInterval(kTimer); clearInterval(kClock); kTimer = kClock = null;
    document.removeEventListener('keydown', kKey);
    api.setFullScreen && api.setFullScreen(false);
  }
  function kKey(e) { if (e.key === 'Escape') kioskStop(); if (e.key === 'ArrowRight') { kIdx++; kRender(); } if (e.key === 'ArrowLeft') { kIdx = (kIdx + 3); kRender(); } }

  /* ---------- إعدادات الإضافات ---------- */
  function settingsModal() {
    const o = S.set;
    const chk = (k, def) => (o[k] !== false) === (def !== false) ? '' : '';
    modal(`<div style="display:flex;justify-content:space-between;align-items:center;margin-bottom:10px"><h3 style="margin:0">🔔 الإشعارات والتقرير الصباحي</h3><button class="ico-btn" id="xsX">✕</button></div>
      <div class="xs-set">
        <label class="xs-row"><input type="checkbox" id="xsNot" ${on('notifEnabled') ? 'checked' : ''}><span>تنبيهات ويندوز الاستباقية (نواقص/صلاحية عاجلة)</span></label>
        <label class="xs-row"><span>كل كم دقيقة يفحص</span><input type="number" id="xsEvery" min="5" max="180" value="${+o.notifEvery || 20}" style="width:90px"></label>
        <hr>
        <label class="xs-row"><input type="checkbox" id="xsDig" ${on('digestEnabled') ? 'checked' : ''}><span>تقرير صباحي تلقائي عند أول تشغيل بعد الساعة</span></label>
        <label class="xs-row"><span>ساعة التقرير</span><input type="number" id="xsHour" min="0" max="23" value="${+o.digestHour || 9}" style="width:90px"></label>
        <label class="xs-row"><input type="checkbox" id="xsWa" ${o.digestWa ? 'checked' : ''}><span>إرسال التقرير الصباحي واتساب تلقائياً للمالك</span></label>
        <div style="display:flex;gap:8px;margin-top:6px"><button class="sm" id="xsTestN">تجربة تنبيه</button><button class="sm" id="xsTestD">عرض تقرير الصباح الآن</button></div>
      </div>
      <div style="display:flex;gap:8px;margin-top:14px"><button class="pri" id="xsSave">حفظ</button><button id="xsClose">إغلاق</button></div>`);
    const box = $('#mbox');
    box.onclick = e => {
      const id = e.target.id;
      if (id === 'xsX' || id === 'xsClose') return closeModal();
      if (id === 'xsTestN') { if (api.notify) api.notify('🔔 تجربة تنبيه — ' + phName(), 'تظهر التنبيهات هكذا عند وجود نواقص أو صلاحية عاجلة.'); else toast('التنبيهات غير متاحة — أعد تشغيل البرنامج'); }
      if (id === 'xsTestD') { if (typeof morningText === 'function' && S.D) { closeModal(); digestModal(morningText()); } else toast('لا توجد بيانات'); }
      if (id === 'xsSave') {
        setf('notifEnabled', $('#xsNot').checked); setf('notifEvery', Math.max(5, Math.min(180, +$('#xsEvery').value || 20)));
        setf('digestEnabled', $('#xsDig').checked); setf('digestHour', Math.max(0, Math.min(23, +$('#xsHour').value || 9)));
        setf('digestWa', $('#xsWa').checked);
        closeModal(); toast('حُفظت إعدادات الإشعارات'); restartTimers();
      }
    };
  }

  /* ---------- التشغيل ---------- */
  let notTimer = null;
  function restartTimers() { clearInterval(notTimer); notTimer = setInterval(checkNotif, Math.max(5, +S.set.notifEvery || 20) * 60000); }
  function addButtons() {
    const bar = document.querySelector('.bar-ctl'); if (!bar || $('#btnKiosk')) return;
    bar.insertAdjacentHTML('beforeend', `<button class="sm" id="btnKiosk" title="وضع شاشة العرض (Kiosk)">🖥 العرض</button><button class="sm" id="btnNotifCfg" title="الإشعارات والتقرير الصباحي">🔔</button>`);
    $('#btnKiosk').onclick = kioskStart; $('#btnNotifCfg').onclick = settingsModal;
  }
  function boot() {
    addButtons();
    if (api.onGoPage) api.onGoPage(p => { if (p && typeof go === 'function') { if ($('#kioskOv')) kioskStop(); go(p); } });
    // أول فحص بعد تحميل البيانات
    const kick = () => { if (S.D) { checkNotif(); checkDigest(); } };
    setTimeout(kick, 20000);
    restartTimers();
    setInterval(() => { if (S.D) checkDigest(); }, 10 * 60000);
  }
  if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', boot); else boot();
})();
