/* ---------- theme toggle: circular reveal from the button where view transitions exist ---------- */
const themeBtn = $('[data-theme-toggle]'), themeMeta = $('meta[name="theme-color"]');
const themeNow = () => (root.getAttribute('data-theme') === 'dark' ? 'dark' : 'light');
function applyTheme(t) {
  root.setAttribute('data-theme', t); store.set('page-theme', t); Field.setTheme(t);
  if (themeMeta) themeMeta.setAttribute('content', getComputedStyle(root).getPropertyValue('--bg').trim());
  if (themeBtn) themeBtn.setAttribute('aria-label', t === 'dark' ? 'Switch to light theme' : 'Switch to dark theme');
}
function toggleTheme(x, y) {
  const next = themeNow() === 'dark' ? 'light' : 'dark';
  if (!MOTION || !document.startViewTransition) return applyTheme(next);
  try {
    if (x == null && themeBtn) { const r = themeBtn.getBoundingClientRect(); x = r.left + r.width / 2; y = r.top + r.height / 2; }
    x = x == null ? innerWidth / 2 : x; y = y == null ? 0 : y;
    const vt = document.startViewTransition(() => applyTheme(next));
    vt.ready.then(() => {
      const R = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y));
      root.animate({ clipPath: [`circle(0px at ${x}px ${y}px)`, `circle(${R}px at ${x}px ${y}px)`] }, { duration: 720, easing: 'cubic-bezier(.65,0,.35,1)', pseudoElement: '::view-transition-new(root)' });
    }).catch(() => {});
  } catch (e) { applyTheme(next); }
}
applyTheme(themeNow());
if (themeBtn) themeBtn.addEventListener('click', e => toggleTheme(e.clientX || null, e.clientY || null));
addEventListener('keydown', e => {
  const tag = (e.target && e.target.tagName) || '';
  if (!e.metaKey && !e.ctrlKey && !e.altKey && !/^(INPUT|TEXTAREA|SELECT)$/.test(tag) && (e.key === 't' || e.key === 'T')) { e.preventDefault(); toggleTheme(); }
});

/* ---------- in-page links: scroll instead of navigating (a #fragment navigates a srcdoc iframe away) ---------- */
document.addEventListener('click', e => {
  const a = e.target.closest && e.target.closest('a[href^="#"]');
  if (!a) return;
  e.preventDefault();
  const id = a.getAttribute('href').slice(1), el = id && document.getElementById(id);
  if (el) { scrollToEl(el); setHash(id); } else window.scrollTo({ top: 0, behavior: MOTION ? 'smooth' : 'auto' });
});

/* ---------- glossary tooltips: <span class="term" tabindex="0" data-def="..."> ---------- */
const tip = document.body.appendChild(Object.assign(document.createElement('div'), { className: 'tip', role: 'tooltip' }));
let tipFor = null;
function showTip(el) {
  tipFor = el; tip.textContent = '';
  tip.append(Object.assign(document.createElement('b'), { textContent: el.textContent.trim() }), el.getAttribute('data-def'));
  tip.classList.add('on');
  const r = el.getBoundingClientRect(), tw = tip.offsetWidth, th = tip.offsetHeight;
  tip.style.left = clamp(r.left + r.width / 2 - tw / 2, 8, innerWidth - tw - 8) + 'px';
  tip.style.top = (r.top - th - 10 < 8 ? r.bottom + 10 : r.top - th - 10) + 'px';
}
const hideTip = () => { tipFor = null; tip.classList.remove('on'); };
document.addEventListener('mouseover', e => { const el = e.target.closest && e.target.closest('.term[data-def]'); if (el) { if (el !== tipFor) showTip(el); } else if (tipFor && document.activeElement !== tipFor) hideTip(); });
document.addEventListener('focusin', e => { const el = e.target.closest && e.target.closest('.term[data-def]'); if (el) showTip(el); });
document.addEventListener('focusout', e => { if (e.target === tipFor) hideTip(); });
addEventListener('scroll', () => { if (tipFor) hideTip(); }, { passive: true, capture: true });

/* ---------- tilt + spotlight cards, segmented controls, cursor glow ---------- */
if (MOTION && !COARSE) {
  $$('.card').forEach(el => {
    el.addEventListener('pointermove', e => {
      const r = el.getBoundingClientRect(), x = (e.clientX - r.left) / r.width, y = (e.clientY - r.top) / r.height;
      el.style.setProperty('--ry', ((x - 0.5) * 7).toFixed(2) + 'deg'); el.style.setProperty('--rx', ((0.5 - y) * 6).toFixed(2) + 'deg');
      el.style.setProperty('--mx', (x * 100).toFixed(1) + '%'); el.style.setProperty('--my', (y * 100).toFixed(1) + '%');
    });
    el.addEventListener('pointerleave', () => { el.style.setProperty('--rx', '0deg'); el.style.setProperty('--ry', '0deg'); });
  });
  const glow = $('.glow-cursor');
  if (glow) {
    let gx = innerWidth / 2, gy = innerHeight / 2, hx = gx, hy = gy, moved = 0;
    addEventListener('pointermove', e => { hx = e.clientX; hy = e.clientY; moved = performance.now(); glow.classList.add('on'); }, { passive: true });
    const loop = now => { gx = lerp(gx, hx, 0.12); gy = lerp(gy, hy, 0.12); glow.style.transform = `translate(${gx.toFixed(1)}px, ${gy.toFixed(1)}px)`; if (now - moved > 2500) glow.classList.remove('on'); requestAnimationFrame(loop); };
    requestAnimationFrame(loop);
  }
}
function placeSeg(seg, instant) {
  const on = $('button.on', seg), g = $('.glide', seg); if (!on || !g) return;
  if (instant) g.style.transition = 'none';
  Object.assign(g.style, { width: on.offsetWidth + 'px', height: on.offsetHeight + 'px', top: on.offsetTop + 'px', transform: `translateX(${on.offsetLeft}px)` });
  if (instant) { void g.offsetWidth; g.style.transition = ''; }
}
$$('.seg').forEach(seg => $$('button', seg).forEach(b => b.addEventListener('click', () => {
  $$('button', seg).forEach(x => { x.classList.toggle('on', x === b); x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
  placeSeg(seg); seg.dispatchEvent(new CustomEvent('change', { detail: b.dataset.value }));
})));
function layout() { paintGrad(); $$('.seg').forEach(s => placeSeg(s, true)); if (typeof placeGlider === 'function') { placeGlider(); onScroll(); } }
layout();
addEventListener('resize', layout);
if (document.fonts && document.fonts.ready) document.fonts.ready.then(layout).catch(() => {});
