/* ---------- decks: keys, wheel, swipe, HUD, enter/leave hooks per slide ---------- */
const slides = $$('.slide'), NS = slides.length, flashEl = $('.flash'), live = $('#live');
const ENTER = {}, LEAVE = {};          /* ENTER[slide.dataset.enter] = slide => { build charts, start loops } */
let cur = -1;
slides.forEach((s, i) => { s.setAttribute('role', 'group'); s.setAttribute('aria-roledescription', 'slide'); s.setAttribute('aria-label', `${i + 1} of ${NS}: ${s.dataset.title || ''}`); s.inert = true; });
function go(i) {
  i = clamp(i, 0, NS - 1); if (i === cur) return;
  const prev = cur >= 0 ? slides[cur] : null, nxt = slides[i];
  if (prev) {
    prev.classList.remove('in', 'active'); prev.classList.add('leaving'); prev.inert = true;
    const h = LEAVE[prev.dataset.enter]; if (h) try { h(prev); } catch (e) { console.error(e); }
    setTimeout(() => { if (!prev.classList.contains('active')) prev.classList.remove('leaving'); }, 620);
  }
  nxt.classList.remove('leaving'); nxt.classList.add('active'); nxt.inert = false; nxt.scrollTop = 0; cur = i;
  requestAnimationFrame(() => requestAnimationFrame(() => { if (slides[cur] === nxt) nxt.classList.add('in'); }));
  Field.setScene(nxt);
  if (MOTION && prev && flashEl) { flashEl.classList.remove('go'); void flashEl.offsetWidth; flashEl.classList.add('go'); }
  $$('[data-count]', nxt).forEach(el => { delete el.dataset.counted; countUp(el); });
  const h = ENTER[nxt.dataset.enter]; if (h) try { h(nxt); } catch (e) { console.error(e); }
  const hud = $('.hud');
  if (hud) { $('.bar i', hud).style.setProperty('--p', NS > 1 ? i / (NS - 1) : 1); $('.count', hud).innerHTML = `<b>${String(i + 1).padStart(2, '0')}</b> / ${NS}`; }
  if (live) live.textContent = `Slide ${i + 1} of ${NS}: ${nxt.dataset.title || ''}`;
  setHash(String(i + 1));
}
const next = () => go(cur + 1), prev = () => go(cur - 1);
const scrollable = s => s && s.scrollHeight > s.clientHeight + 4;
document.addEventListener('keydown', e => {
  if (e.metaKey || e.ctrlKey || e.altKey) return;
  const tag = (e.target && e.target.tagName) || '', s = slides[cur];
  if (/^(INPUT|TEXTAREA|SELECT)$/.test(tag) || (tag === 'BUTTON' && (e.key === ' ' || e.key === 'Enter'))) return;
  switch (e.key) {
    case 'ArrowRight': case 'PageDown': e.preventDefault(); next(); break;
    case 'ArrowLeft': case 'PageUp': e.preventDefault(); prev(); break;
    case 'ArrowDown': case ' ': e.preventDefault(); if (scrollable(s) && s.scrollTop + s.clientHeight < s.scrollHeight - 4) s.scrollBy({ top: s.clientHeight * 0.6, behavior: MOTION ? 'smooth' : 'auto' }); else next(); break;
    case 'ArrowUp': e.preventDefault(); if (scrollable(s) && s.scrollTop > 4) s.scrollBy({ top: -s.clientHeight * 0.6, behavior: MOTION ? 'smooth' : 'auto' }); else prev(); break;
    case 'Home': e.preventDefault(); go(0); break;
    case 'End': e.preventDefault(); go(NS - 1); break;
    case 'f': case 'F': if (canFullscreen()) { e.preventDefault(); (document.fullscreenElement ? document.exitFullscreen() : root.requestFullscreen()).catch(() => {}); } break;
    default:
  }
});
let wheelAcc = 0, wheelLock = 0;
addEventListener('wheel', e => {
  const s = slides[cur];
  if (scrollable(s)) { const atTop = s.scrollTop <= 1, atBot = s.scrollTop + s.clientHeight >= s.scrollHeight - 2; if ((e.deltaY > 0 && !atBot) || (e.deltaY < 0 && !atTop)) { wheelAcc = 0; return; } }
  const now = performance.now(); if (now < wheelLock) return;
  wheelAcc += e.deltaY;
  if (Math.abs(wheelAcc) > 70) { if (wheelAcc > 0) next(); else prev(); wheelAcc = 0; wheelLock = now + 950; }
}, { passive: true });
let tx = 0, ty = 0, tt = 0;
addEventListener('touchstart', e => { const t = e.touches[0]; tx = t.clientX; ty = t.clientY; tt = performance.now(); }, { passive: true });
addEventListener('touchend', e => {
  const t = e.changedTouches[0], dx = t.clientX - tx, dy = t.clientY - ty;
  if (Math.abs(dx) > 50 && Math.abs(dx) > Math.abs(dy) * 1.3 && performance.now() - tt < 900) { if (dx < 0) next(); else prev(); }
}, { passive: true });
$$('[data-next]').forEach(b => b.addEventListener('click', next));
$$('[data-prev]').forEach(b => b.addEventListener('click', prev));
let startAt = 0; try { startAt = clamp((parseInt(location.hash.slice(1), 10) || 1) - 1, 0, NS - 1); } catch (e) { /* ignore */ }
go(startAt);
