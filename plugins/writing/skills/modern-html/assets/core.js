/* ---------- utilities and sandbox guards ---------- */
const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => Array.from(r.querySelectorAll(s));
const root = document.documentElement;
const MOTION = root.classList.contains('motion');
const COARSE = matchMedia('(pointer: coarse)').matches;
const SMALL = Math.min(innerWidth, innerHeight) < 620 || COARSE;
const HAS_IO = 'IntersectionObserver' in window;
const TAU = Math.PI * 2;
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const lerp = (a, b, t) => a + (b - a) * t;
function rng(seed) {
  let s = seed >>> 0;
  return () => { s = (s + 0x6D2B79F5) >>> 0; let t = s; t = Math.imul(t ^ (t >>> 15), t | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
}
function gauss(r) { let u = 0, v = 0; while (u === 0) u = r(); while (v === 0) v = r(); return Math.sqrt(-2 * Math.log(u)) * Math.cos(TAU * v); }
function hashStr(s) { let h = 2166136261; for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 16777619); } return h >>> 0; }
const rgba = (c, a) => `rgba(${Math.round(c[0] * 255)},${Math.round(c[1] * 255)},${Math.round(c[2] * 255)},${a})`;
/* Claude's preview is a sandboxed srcdoc iframe: storage, history and fullscreen throw or are blocked there */
const store = { get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } }, set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* blocked */ } } };
function setHash(id) { try { history.replaceState(null, '', '#' + id); } catch (e) { /* blocked */ } }
const canFullscreen = () => !!(document.fullscreenEnabled && root.requestFullscreen);
function scrollToEl(el, block) { if (el) el.scrollIntoView({ behavior: MOTION ? 'smooth' : 'auto', block: block || 'start' }); }

/* ---------- split text and reveals ---------- */
function splitChars(el) {
  const text = el.textContent.trim();
  el.textContent = '';
  const sr = document.createElement('span'); sr.className = 'sr'; sr.textContent = text; el.appendChild(sr);
  let i = 0;
  text.split(/(\s+)/).forEach(part => {
    if (!part) return;
    if (/^\s+$/.test(part)) { el.appendChild(document.createTextNode(' ')); return; }
    const w = document.createElement('span'); w.className = 'w'; w.setAttribute('aria-hidden', 'true');
    for (const ch of part) { const c = document.createElement('span'); c.className = 'ch'; c.textContent = ch; c.style.setProperty('--i', i++); w.appendChild(c); }
    el.appendChild(w);
  });
}
function splitWords(el) {
  let i = 0;
  const walk = node => Array.from(node.childNodes).forEach(ch => {
    if (ch.nodeType === 1) return walk(ch);
    if (ch.nodeType !== 3) return;
    const frag = document.createDocumentFragment();
    ch.textContent.split(/(\s+)/).forEach(part => {
      if (!part) return;
      if (/^\s+$/.test(part)) { frag.appendChild(document.createTextNode(' ')); return; }
      const s = document.createElement('span'); s.className = 'wd'; s.textContent = part; s.style.setProperty('--i', i++); frag.appendChild(s);
    });
    node.replaceChild(frag, ch);
  });
  walk(el);
}
/* one gradient across a split headline: each letter shows its slice */
function paintGrad() {
  $$('.grad-split').forEach(el => {
    const w = el.offsetWidth;
    $$('.ch', el).forEach(c => { c.style.backgroundSize = w + 'px 100%'; c.style.backgroundPosition = (-c.offsetLeft) + 'px 0'; });
  });
}
$$('.split').forEach(splitChars);
$$('.split-w').forEach(splitWords);
paintGrad();
const revealIO = HAS_IO && MOTION ? new IntersectionObserver(es => es.forEach(en => {
  if (!en.isIntersecting) return;
  en.target.classList.add('in'); revealIO.unobserve(en.target);
  $$('[data-count]', en.target).forEach(countUp); if (en.target.hasAttribute('data-count')) countUp(en.target);
}), { threshold: 0.12, rootMargin: '0px 0px -6% 0px' }) : null;
$$('[data-a], .split, .split-w').forEach(el => {
  if (el.closest('.slide')) return;                 /* deck slides reveal through .slide.in */
  if (revealIO) revealIO.observe(el); else { el.classList.add('in'); $$('[data-count]', el).forEach(countUp); }
});

/* counters: <b data-count="1200" data-prefix="$" data-suffix="M" data-dec="0" data-log="1"> */
function countUp(el) {
  if (el.dataset.counted) return; el.dataset.counted = '1';
  const to = parseFloat(el.dataset.count), from = el.dataset.from != null ? parseFloat(el.dataset.from) : 0, dec = +(el.dataset.dec || 0);
  const pre = el.dataset.prefix || '', suf = el.dataset.suffix || '', dur = +(el.dataset.dur || 1600), log = el.dataset.log === '1';
  const fmt = v => pre + v.toLocaleString('en-US', { minimumFractionDigits: dec, maximumFractionDigits: dec }) + suf;
  if (!MOTION) { el.textContent = fmt(to); return; }
  const t0 = performance.now() + (+(el.dataset.wait || 300));
  const tick = now => {
    const k = clamp((now - t0) / dur, 0, 1), e = 1 - Math.pow(2, -10 * k);
    el.textContent = fmt(k >= 1 ? to : log ? Math.exp(lerp(Math.log(from || 1e-9), Math.log(to), e)) : lerp(from, to, e));
    if (k < 1) requestAnimationFrame(tick);
  };
  el.textContent = fmt(from); requestAnimationFrame(tick);
}
