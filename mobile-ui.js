/* ============================================================
   mobile-ui.js — تجربة تصفّح الجوال لتطبيق صيدلية السلطان
   • يفعّل body.mb على الشاشات الصغيرة
   • يبسّط الشريط العلوي (بحث + أدوات/فلاتر منزلقة)
   • يبني شريط تنقّل سفلياً سهل الوصول بالإبهام
   يعمل فوق نفس شيفرة البرنامج بلا أي تعديل على منطقه.
   ============================================================ */
(function () {
  'use strict';
  const MB = 860;
  const $ = s => document.querySelector(s);

  /* ---- تفعيل/إيقاف وضع الجوال حسب عرض الشاشة ---- */
  function setMb() {
    const on = window.innerWidth <= MB;
    document.body.classList.toggle('mb', on);
    if (!on) { document.body.classList.remove('ctl-open'); const a = $('#app'); a && a.classList.remove('nav-open'); }
  }

  /* ---- التنقّل عبر دوال التطبيق نفسها ---- */
  function navTo(o) {
    try {
      if (o.hub) { go(keyTarget(o.hub)); }
      else if (o.page) { go(o.page); }
    } catch (e) {
      try { (window.go)(o.page || o.hub); } catch (_) { }
    }
  }
  const closeAll = () => {
    document.body.classList.remove('ctl-open');
    const t = $('#mbTools'); t && t.classList.remove('on');
    const a = $('#app'); a && a.classList.remove('nav-open');
  };

  /* ---- أزرار الشريط العلوي: بحث + أدوات ---- */
  function injectBarButtons() {
    const bar = $('#bar'); if (!bar || $('#mbTools')) return;
    const ctl = bar.querySelector('.bar-ctl');
    const search = document.createElement('button');
    search.id = 'mbSearch'; search.className = 'mb-ic'; search.type = 'button';
    search.innerHTML = '🔍'; search.setAttribute('aria-label', 'بحث');
    search.onclick = () => { closeAll(); document.dispatchEvent(new KeyboardEvent('keydown', { key: 'k', ctrlKey: true, bubbles: true })); };
    const tools = document.createElement('button');
    tools.id = 'mbTools'; tools.className = 'mb-ic'; tools.type = 'button';
    tools.innerHTML = '⚙'; tools.setAttribute('aria-label', 'الأدوات والفلاتر');
    tools.onclick = () => { const open = document.body.classList.toggle('ctl-open'); tools.classList.toggle('on', open); const a = $('#app'); a && a.classList.remove('nav-open'); };
    const wird = document.createElement('button');
    wird.id = 'mbWird'; wird.className = 'mb-ic'; wird.type = 'button';
    wird.innerHTML = '۞'; wird.setAttribute('aria-label', 'ورد اليوم');
    wird.onclick = () => { closeAll(); try { window.qOpen(); } catch (e) { } };
    if (ctl) { bar.insertBefore(wird, ctl); bar.insertBefore(search, ctl); bar.insertBefore(tools, ctl); }
    else { bar.appendChild(wird); bar.appendChild(search); bar.appendChild(tools); }
  }

  /* ---- شريط التنقّل السفلي ---- */
  const ITEMS = [
    { key: 'home', page: 'home', ic: '🏠', t: 'الرئيسية' },
    { key: 'today', page: 'today', ic: '⚡', t: 'اليوم' },
    { key: 'sales', hub: 'hSales', ic: '🧾', t: 'المبيعات' },
    { key: 'stock', hub: 'hStock', ic: '🏷', t: 'المخزون' },
    { key: 'more', more: true, ic: '☰', t: 'المزيد' }
  ];
  function buildBottom() {
    if ($('#mbBottom')) return;
    const bar = document.createElement('nav');
    bar.id = 'mbBottom'; bar.setAttribute('role', 'navigation');
    ITEMS.forEach(it => {
      const b = document.createElement(it.more ? 'button' : 'a');
      b.className = 'mb-i'; b.dataset.k = it.key;
      b.innerHTML = `<span class="mb-i-ic">${it.ic}</span><span>${it.t}</span>`;
      b.onclick = (e) => {
        e.preventDefault();
        if (it.more) { const a = $('#app'); if (a) a.classList.toggle('nav-open'); document.body.classList.remove('ctl-open'); const t = $('#mbTools'); t && t.classList.remove('on'); return; }
        closeAll(); navTo(it);
        setTimeout(syncActive, 120);
      };
      bar.appendChild(b);
    });
    document.body.appendChild(bar);
  }

  /* ---- إبراز العنصر النشط ---- */
  function currentPage() {
    try { if (typeof S !== 'undefined' && S && S.page) return S.page; } catch (e) { }
    const on = $('#nav .nv-i.on'); return on ? (on.dataset.page || (on.dataset.hub ? '§' + on.dataset.hub : '')) : '';
  }
  function hubTabsOf(h) { try { return (HUBS[h].tabs || []).map(t => t[0]); } catch (e) { return []; } }
  function syncActive() {
    const p = currentPage(); if (!p) return;
    const inSales = p === '§hSales' || hubTabsOf('hSales').includes(p);
    const inStock = p === '§hStock' || hubTabsOf('hStock').includes(p);
    let act = '';
    if (p === 'home') act = 'home';
    else if (p === 'today') act = 'today';
    else if (inSales) act = 'sales';
    else if (inStock) act = 'stock';
    document.querySelectorAll('#mbBottom .mb-i').forEach(el => el.classList.toggle('on', el.dataset.k === act));
  }

  /* ---- منع انكماش النص: اجعل صفوف flex الأفقية تلتفّ على الجوال ---- */
  function fixFlex() {
    if (!document.body.classList.contains('mb')) return;
    const root = $('#view'); if (!root) return;
    const els = root.getElementsByTagName('*');
    for (let i = 0; i < els.length; i++) {
      const el = els[i];
      if (el._mbf) continue; el._mbf = 1;
      const cs = getComputedStyle(el);
      if ((cs.display === 'flex' || cs.display === 'inline-flex') && cs.flexWrap === 'nowrap'
          && cs.flexDirection.indexOf('row') === 0 && el.children.length > 1) {
        el.classList.add('mb-wrap');
      }
    }
  }

  /* ---- إغلاق الدرج عند اختيار صفحة منه ---- */
  function wireDrawerClose() {
    const side = $('#side'); if (!side || side._mbw) return; side._mbw = true;
    side.addEventListener('click', e => { if (e.target.closest('[data-page],[data-hub]')) { const a = $('#app'); setTimeout(() => { a && a.classList.remove('nav-open'); syncActive(); }, 50); } });
  }

  /* ---- تشغيل ---- */
  function boot() {
    setMb(); injectBarButtons(); buildBottom(); wireDrawerClose(); fixFlex(); syncActive();
    const view = $('#view');
    if (view && !view._mbObs) { view._mbObs = true; new MutationObserver(() => { injectBarButtons(); fixFlex(); syncActive(); }).observe(view, { childList: true }); }
  }
  window.addEventListener('resize', setMb);
  if (document.readyState !== 'loading') boot(); else document.addEventListener('DOMContentLoaded', boot);
  // إعادة محاولة بعد فكّ القفل وبناء الواجهة
  let n = 0; const iv = setInterval(() => { boot(); if (++n > 20) clearInterval(iv); }, 500);
})();
