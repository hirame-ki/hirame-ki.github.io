// 가까이 가면 움직이는 미리보기 (PRD 5장, F2-2, F2-5, F3-3·5·6·7, 8.7)
// - 포인터가 타일 경계에서 24px(테마 카드는 40px) 안이면 '가까움'이다. pointermove 는 requestAnimationFrame 한 번에 묶어 계산한다.
// - 가까운 것이 여럿이면 가장 가까운 하나만 본다. 120ms 머물면 움직이기 시작하고, 벗어나면 바로 멈춰 정지 화면으로 돌아간다.
// - 움직이는 미리보기는 화면 전체에서 하나만 돌린다. 그림은 공용 미니 렌더러(tiles.js)로 그린다.
// - 키보드로 포커스하면 120ms 뒤 재생하고, 포커스가 떠나면 멈춘다. 터치는 길게 누르면 미리보기(손을 떼면 멈춤), 탭하면 선택이다.
// - prefers-reduced-motion 이면 움직이는 대신 0%, 50%, 100% 정지 컷 3장을 나란히 보여 준다.
import { reducedMotion } from '../util.js';
import { tileShown, liveReady, drawLive, drawCuts, endLive } from './tiles.js';

const DWELL = 120; // 머무는 시간(ms)
const LONG = 400; // 길게 누르기(ms)
const SLOP = 10; // 길게 누르는 동안 손가락이 움직여도 되는 거리(px)

const items = [];
let ptr = null, frameQ = 0, pend = null, live = null, touch = null;

// el: 누르는 단추, cv: 그 안의 캔버스, spec: 타일 spec(anim = { dur, loop?, at(R, P, u) } 이 있어야 움직인다)
export function addPreview(el, cv, spec, { id = spec.id, near = 24 } = {}) {
  if (!spec.anim) return;
  if (el._pv) { Object.assign(el._pv, { cv, spec, id, near }); return; }
  const it = (el._pv = { el, cv, spec, id, near });
  items.push(it);
  el.addEventListener('focus', () => { if (el.matches(':focus-visible')) later(it, 'focus'); });
  el.addEventListener('blur', () => { if (pend && pend.it === it && pend.src === 'focus') cancelPend(); if (live && live.it === it && live.src === 'focus') stop(); });
}

/* ---------- 시작과 멈춤 ---------- */
function later(it, src) {
  if (live && live.it === it) { live.src = src; return; }
  if (pend && pend.it === it) return;
  cancelPend();
  const p = (pend = { it, src, since: performance.now(), timer: 0 });
  p.timer = setTimeout(() => { if (pend === p) { pend = null; start(it, src, p.since); } }, DWELL);
}
function cancelPend() { if (pend) { clearTimeout(pend.timer); pend = null; } }

async function start(it, src, since = performance.now()) {
  stop();
  const me = (live = { it, src, since, at: performance.now(), raf: 0, u: 0, frames: 0, cuts: false });
  await liveReady();
  if (live !== me) return;
  if (!tileShown(it.cv)) { stop(); return; }
  try {
    if (reducedMotion()) { me.cuts = true; drawCuts(it.cv, it.spec); it.cv.dataset.live = 'cuts'; return; }
  } catch (e) { console.warn('미리보기를 그리지 못했어요', it.id, e); stop(); return; }
  it.cv.dataset.live = 'play';
  const a = it.spec.anim, t0 = performance.now();
  const tick = (now) => {
    if (live !== me) return;
    if (!tileShown(it.cv)) { stop(); return; }
    const el = Math.max(0, (now - t0) / 1000), u = a.loop === false ? Math.min(el, a.dur) : el % a.dur;
    try { drawLive(it.cv, it.spec, u); } catch (e) { console.warn('미리보기를 그리지 못했어요', it.id, e); stop(); return; }
    me.u = u; me.frames++;
    if (a.loop === false && el >= a.dur) return; // 끝 장면에 멈춰 있는다
    me.raf = requestAnimationFrame(tick);
  };
  me.raf = requestAnimationFrame(tick);
}
export function stop() {
  const me = live;
  if (!me) return;
  live = null;
  cancelAnimationFrame(me.raf);
  delete me.it.cv.dataset.live;
  endLive(me.it.cv);
}

/* ---------- 포인터 근접 ---------- */
function nearest(x, y) {
  let best = null, bd = Infinity;
  for (const it of items) {
    if (!it.el.isConnected || !tileShown(it.cv)) continue;
    const r = it.el.getBoundingClientRect();
    if (!r.width || !r.height) continue;
    const d = Math.hypot(Math.max(r.left - x, 0, x - r.right), Math.max(r.top - y, 0, y - r.bottom));
    if (d <= it.near && d < bd) { best = it; bd = d; }
  }
  return best;
}
const schedule = () => { if (!frameQ) frameQ = requestAnimationFrame(frame); };
function frame() {
  frameQ = 0;
  const c = ptr ? nearest(ptr.x, ptr.y) : null;
  // 포인터로 시작한 미리보기는 그 타일에서 벗어나거나 다른 타일이 더 가까워지면 바로 멈춘다.
  if (live && live.src === 'pointer' && live.it !== c) stop();
  if (pend && pend.src === 'pointer' && pend.it !== c) cancelPend();
  if (c) later(c, 'pointer');
}

/* ---------- 터치: 길게 누르면 미리보기, 탭하면 선택 ---------- */
function touchDown(e) {
  const it = items.find((x) => x.el.contains(e.target));
  if (!it) return;
  const t = (touch = { it, id: e.pointerId, x: e.clientX, y: e.clientY, fired: false, timer: 0 });
  t.timer = setTimeout(() => { if (touch === t) { t.fired = true; cancelPend(); start(it, 'touch'); } }, LONG);
}
function touchEnd() {
  const t = touch;
  if (!t) return;
  touch = null;
  clearTimeout(t.timer);
  if (t.fired) t.it.el._lpUntil = performance.now() + 400; // 길게 누른 뒤에 오는 클릭은 고르기로 치지 않는다
  if (live && live.src === 'touch') stop();
}

export function bindPreview() {
  addEventListener('pointermove', (e) => {
    if (e.pointerType === 'touch') { if (touch && e.pointerId === touch.id && Math.hypot(e.clientX - touch.x, e.clientY - touch.y) > SLOP) touchEnd(); return; }
    ptr = { x: e.clientX, y: e.clientY };
    schedule();
  }, { passive: true });
  // 창 밖으로 나가면 멀어진 것이다
  addEventListener('pointerout', (e) => { if (!e.relatedTarget && e.pointerType !== 'touch') { ptr = null; schedule(); } }, { passive: true });
  // 패널을 굴리면 포인터는 그대로여도 타일이 움직인다
  addEventListener('scroll', schedule, { capture: true, passive: true });
  // 옵션창이 열리고 닫히면(0.22초) 마우스가 가만히 있어도 타일 자리가 바뀌므로 가까운 타일을 다시 잰다.
  addEventListener('transitionend', (e) => { if (e.target.classList && e.target.classList.contains('acc-body')) schedule(); }, { capture: true, passive: true });
  addEventListener('pointerdown', (e) => { if (e.pointerType === 'touch') touchDown(e); }, { passive: true });
  addEventListener('pointerup', (e) => { if (touch && e.pointerId === touch.id) touchEnd(); }, { passive: true });
  addEventListener('pointercancel', (e) => { if (touch && e.pointerId === touch.id) touchEnd(); }, { passive: true });
  document.addEventListener('click', (e) => {
    const el = e.target.closest && e.target.closest('.tile, .tcard');
    if (el && el._lpUntil > performance.now()) { el._lpUntil = 0; e.preventDefault(); e.stopPropagation(); }
  }, true);
  document.addEventListener('contextmenu', (e) => { if (touch && touch.it.el.contains(e.target)) e.preventDefault(); }, true);
  document.addEventListener('visibilitychange', () => { if (document.hidden) { cancelPend(); stop(); } });
  matchMedia('(prefers-reduced-motion: reduce)').addEventListener('change', () => { cancelPend(); stop(); });
}

// 시험용
export const previewState = () => (live ? { id: live.it.id, src: live.src, since: live.since, at: live.at, u: live.u, frames: live.frames, cuts: live.cuts } : null);
