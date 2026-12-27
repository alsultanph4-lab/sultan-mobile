'use strict';
/* ================= زر عائم للصفحة الرئيسية — يظهر دائماً بحركة احترافية ================= */
(() => {
  const b = document.createElement('button');
  b.id = 'homeFab'; b.type = 'button'; b.setAttribute('aria-label', 'الصفحة الرئيسية');
  b.innerHTML = `<span class="hf-halo"></span><span class="hf-halo h2"></span><span class="hf-ring"></span>
    <span class="hf-orbit"><i></i></span><span class="hf-orbit o2"><i></i></span>
    <span class="hf-core"><svg viewBox="0 0 48 48" aria-hidden="true">
      <defs><linearGradient id="hfG" x1="0" y1="0" x2="1" y2="1"><stop offset="0" stop-color="#ffe7a3"/><stop offset="1" stop-color="#e0a92a"/></linearGradient></defs>
      <path class="hf-roof" d="M7 23.5 24 9l17 14.5"/>
      <path class="hf-body" d="M12 21v16.5a2.5 2.5 0 0 0 2.5 2.5h19a2.5 2.5 0 0 0 2.5-2.5V21"/>
      <rect class="hf-door" x="20" y="27" width="8" height="13" rx="2"/>
      <path class="hf-chim" d="M32 13.5V9.5h4v7.4"/>
      <circle class="hf-smoke s1" cx="34" cy="6" r="1.6"/><circle class="hf-smoke s2" cx="35.5" cy="3" r="1.2"/>
      <path class="hf-star" d="M40 30l1 2.3 2.3 1-2.3 1-1 2.3-1-2.3-2.3-1 2.3-1z"/>
    </svg></span>
    <span class="hf-tip"><b>الصفحة الرئيسية</b><kbd>Alt+H</kbd></span>`;
  document.body.appendChild(b);
  setTimeout(() => b.classList.add('in'), 350); setTimeout(() => b.classList.add('ready'), 1300);

  const ripple = e => { const r = b.getBoundingClientRect(), s = document.createElement('span'); s.className = 'hf-rip'; s.style.left = (e.clientX ? e.clientX - r.left : r.width / 2) + 'px'; s.style.top = (e.clientY ? e.clientY - r.top : r.height / 2) + 'px'; b.appendChild(s); setTimeout(() => s.remove(), 700); };
  const goHome = e => {
    ripple(e || {}); b.classList.remove('pop'); void b.offsetWidth; b.classList.add('pop');
    if (S.page === 'home') { const v = document.getElementById('view'); v && v.scrollTo({ top: 0, behavior: 'smooth' }); return; }
    if (typeof closeModal === 'function' && document.getElementById('modal')?.classList.contains('on')) closeModal();
    go('home');
  };
  b.onclick = goHome;
  // حركة مغناطيسية خفيفة مع المؤشر
  b.addEventListener('pointermove', e => { const r = b.getBoundingClientRect(), x = (e.clientX - r.left - r.width / 2) / r.width, y = (e.clientY - r.top - r.height / 2) / r.height; b.style.setProperty('--mx', (x * 8).toFixed(1) + 'px'); b.style.setProperty('--my', (y * 8).toFixed(1) + 'px'); });
  b.addEventListener('pointerleave', () => { b.style.setProperty('--mx', '0px'); b.style.setProperty('--my', '0px'); });
  document.addEventListener('keydown', e => { if (e.altKey && (e.key === 'h' || e.key === 'H' || e.code === 'KeyH' || e.key === 'Home')) { e.preventDefault(); goHome(); } });

  // حالة «أنت في الرئيسية» + الإخفاء في وضع شاشة العرض والطباعة
  let last = '';
  const sync = () => {
    const at = S.page === 'home', hide = !!document.getElementById('tv') || !!document.fullscreenElement;
    if (at + '|' + hide === last) return; last = at + '|' + hide;
    b.classList.toggle('at-home', at); b.classList.toggle('hid', hide);
    b.querySelector('.hf-tip b').textContent = at ? 'أنت في الرئيسية — للأعلى' : 'الصفحة الرئيسية';
    b.title = at ? 'أنت في الصفحة الرئيسية' : 'الذهاب للصفحة الرئيسية (Alt+H)';
  };
  setInterval(sync, 400); sync();
})();
