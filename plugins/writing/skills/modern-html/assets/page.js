/* ---------- scrolling pages: scenes follow the section that crosses the middle of the viewport ----------
   Measured on scroll, not with an IntersectionObserver rootMargin: in a cross-origin iframe (Claude's preview)
   rootMargin is ignored, so every section in view would fire and the wrong scene would win. */
const scenes = $$('[data-scene]');
let sceneCur = null;
function pickScene() {
  const mid = innerHeight * 0.475;
  const s = scenes.find(el => { const r = el.getBoundingClientRect(); return r.top <= mid && r.bottom > mid; });
  if (s && s !== sceneCur) { sceneCur = s; Field.setScene(s); }
}
if (scenes.length) { pickScene(); if (!sceneCur) { sceneCur = scenes[0]; Field.setScene(sceneCur); } }
/* progress bar and nav scroll-spy with a gliding pill */
const progress = $('.progress'), navLinks = $$('.links a[href^="#"]'), glider = $('.glider');
const navTargets = navLinks.map(a => document.getElementById(a.getAttribute('href').slice(1)));
let navAct = -2, ticking = false;
function placeGlider() {
  const a = navLinks[navAct];
  if (!glider) return;
  if (!a) { glider.style.opacity = '0'; return; }
  glider.style.opacity = '1'; glider.style.width = a.offsetWidth + 'px'; glider.style.transform = `translateX(${a.offsetLeft}px)`;
}
function onScroll() {
  if (ticking) return; ticking = true;
  requestAnimationFrame(() => {
    ticking = false;
    pickScene();
    const vh = innerHeight, max = root.scrollHeight - vh;
    if (progress) progress.style.setProperty('--p', max > 0 ? clamp(scrollY / max, 0, 1).toFixed(4) : 0);
    let act = -1; navTargets.forEach((s, i) => { if (s && s.getBoundingClientRect().top <= vh * 0.42) act = i; });
    if (act !== navAct) { navAct = act; navLinks.forEach((a, i) => a.classList.toggle('on', i === act)); placeGlider(); }
  });
}
addEventListener('scroll', onScroll, { passive: true });
