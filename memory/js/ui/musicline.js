// 영상 아래 음악 줄 (PRD F4-11, 2026-12-11 사용자 요청: 초를 고르는 슬라이더 대신 영상 편집기처럼 끌어서 정하기).
// 4단계에서 음악이 있을 때 재생 막대 바로 아래에 보인다. 가로는 영상 시간이고 재생 막대와 같은 자리에 맞춘다.
// - 음악 띠를 좌우로 끌면 음악 시작 위치(S.music.start)가 바뀐다. 왼쪽으로 끌수록 곡의 뒷부분부터 나온다.
// - 곡 사이의 숫자 손잡이를 끌면 그 곡으로 바뀌는 때(앞 곡을 몇 초까지 쓸지, music.js parts[k].cut)가 바뀐다. 놓으면 음악을 다시 잇는다.
// - 끌지 않고 누르기만 하면 그 시각으로 재생 위치를 옮긴다.
// - 키보드: 음악 띠와 손잡이에 초점을 두고 화살표 키로 1초(Shift 5초)씩 옮긴다.
// - 음악이 영상보다 길면 끝 3초가 줄어드는 모양과 남는 길이를, 영상이 더 길어 곡을 반복하면 반복되는 곡을 흐리게 그린다.
import { $, clamp, fmt } from '../util.js';
import { S, on } from '../state.js';
import { musicSpan } from '../engine/audio.js';
import { stageState, seekTo } from './stage.js';
import { setStart, setCut, startMax, CUT_MIN } from './music.js';

const PAD = 8, H = 44, PEAKS = 900; // PAD: 재생 막대 손잡이 반지름만큼 안쪽에서 시작한다
let step4 = false, plan = null, hold = 0, drag = null, prov = null, onSize = null;

const lane = () => $('#mtlLane');
const visible = () => step4 && !!S.music && !!plan;
const total = () => hold || (plan ? plan.total : 1);
const css = (k) => getComputedStyle(document.documentElement).getPropertyValue(k).trim();

function peaks(m) {
  if (m._lp) return m._lp;
  const a = m.buf.getChannelData(0), b = m.buf.numberOfChannels > 1 ? m.buf.getChannelData(1) : a, step = Math.max(1, Math.floor(a.length / PEAKS)), out = new Float32Array(PEAKS);
  let max = 0;
  for (let i = 0; i < PEAKS; i++) { let p = 0; for (let j = i * step, e = Math.min(a.length, j + step); j < e; j += 16) { const v = Math.max(Math.abs(a[j]), Math.abs(b[j])); if (v > p) p = v; } out[i] = p; if (p > max) max = p; }
  for (let i = 0; i < PEAKS; i++) out[i] = max ? out[i] / max : 0;
  return (m._lp = out);
}
// 곡마다 이은 음악에서 나오기 시작하는 위치. 손잡이를 끄는 동안(prov)에는 놓았을 때의 위치를 미리 보여 준다.
function marksNow(m) {
  if (!prov || !m.marks[prov.j]) return m.marks;
  const d = prov.cut - (m.marks[prov.j] - m.marks[prov.j - 1] + m.xf);
  return m.marks.map((t, i) => (i >= prov.j ? t + d : t));
}
const durNow = (m) => { const mk = marksNow(m); return m.dur + (mk[mk.length - 1] - m.marks[m.marks.length - 1]); };
const cutMin = (m, j) => Math.min(Math.floor(m.lens[j - 1]), Math.ceil((j === 1 ? m.start || 0 : 0) + CUT_MIN));
const cutOf = (m, j) => (prov && prov.j === j ? prov.cut : m.parts[j - 1].cut ? Math.round(m.parts[j - 1].cut) : Math.floor(m.lens[j - 1]));

function measure() {
  const box = $('#mtl'), ln = lane(), seek = $('#seek');
  if (!box || box.hidden) return;
  const a = box.getBoundingClientRect(), b = seek.getBoundingClientRect();
  if (b.width > 40) { ln.style.marginLeft = Math.max(0, Math.round(b.left - a.left)) + 'px'; ln.style.width = Math.round(b.width) + 'px'; }
}

function draw() {
  const m = S.music, cv = $('#mtlCv'), ln = lane();
  if (!visible() || !cv || !ln.clientWidth) return;
  const W = ln.clientWidth, dpr = devicePixelRatio >= 1.5 ? 2 : 1, T = total(), sc = (W - 2 * PAD) / T, X = (t) => PAD + t * sc;
  if (cv.width !== W * dpr || cv.height !== H * dpr) { cv.width = W * dpr; cv.height = H * dpr; }
  const x = cv.getContext('2d'), pk = peaks(m), mk = marksNow(m), dur = durNow(m), off = m.start || 0, sp = musicSpan(T, dur - off);
  const green = css('--green') || '#2C6B50', fills = [css('--green-soft') || '#E5F1EA', css('--ice') || '#EAF3FA'], ink = css('--ink') || '#22252A', line = css('--line-strong') || '#DDD3C3';
  x.setTransform(dpr, 0, 0, dpr, 0, 0);
  x.clearRect(0, 0, W, H);
  x.fillStyle = css('--bg') || '#FFFCF7';
  x.fillRect(0, 0, W, H);
  // 곡 조각: [영상에서 시작하는 시각, 길이, 이은 음악에서의 위치, 그 위치부터 실제로 소리가 있는 길이, 곡 번호, 반복인지]
  const segs = [];
  const pass = (base, from, rep) => {
    for (let k = 0; k < mk.length; k++) {
      const a = Math.max(mk[k], from), b = k < mk.length - 1 ? mk[k + 1] : dur;
      if (b <= a) continue;
      const real = (k < m.marks.length - 1 ? m.marks[k + 1] : m.dur) - m.marks[k];
      segs.push({ t: base + a - from, len: b - a, src: m.marks[k] + (a - mk[k]), have: real - (a - mk[k]), k, rep });
    }
  };
  pass(0, off, false);
  if (sp.loop) for (let base = dur - off, n = 0; base < T && n < 40; base += dur, n++) pass(base, 0, true);
  x.font = '700 11px Pretendard, sans-serif';
  x.textBaseline = 'top';
  for (const g of segs) {
    const x0 = X(g.t), x1 = Math.min(X(T), X(g.t + g.len));
    if (x1 <= x0 + 0.5 || x0 >= X(T)) continue;
    x.globalAlpha = g.rep ? 0.5 : 1;
    x.fillStyle = fills[g.k % 2];
    x.fillRect(x0, 0, x1 - x0, H);
    x.fillStyle = green;
    for (let px = Math.ceil(x0); px < x1 - 1; px += 3) {
      const dt = (px - x0) / sc, amp = dt < g.have ? pk[Math.min(PEAKS - 1, Math.floor(((g.src + dt) / m.dur) * PEAKS))] : 0.12;
      const hh = Math.max(1.5, amp * (H / 2 - 5));
      x.fillRect(px, H / 2 - hh, 2, hh * 2);
    }
    x.fillStyle = line;
    x.fillRect(x0, 0, 1, H);
    if (x1 - x0 > 34) { x.fillStyle = ink; x.fillText(g.rep ? `${g.k + 1} 반복` : String(g.k + 1), x0 + 5, 4); }
    x.globalAlpha = 1;
  }
  // 음악이 끝나는 곳: 마지막 3초 동안 줄어든다(audio.js musicGain)
  const end = sp.end, fa = Math.max(0, end - 3);
  if (end > 0.5) {
    const g = x.createLinearGradient(X(fa), 0, X(end), 0), bg = css('--bg') || '#FFFCF7';
    g.addColorStop(0, 'rgba(255,252,247,0)');
    g.addColorStop(1, bg);
    x.fillStyle = g;
    x.fillRect(X(fa), 0, X(end) - X(fa), H);
  }
  x.fillStyle = css('--bg') || '#FFFCF7';
  x.fillRect(X(T), 0, W - X(T), H);
  x.fillRect(0, 0, PAD, H);
  x.strokeStyle = line;
  x.lineWidth = 1;
  x.strokeRect(PAD + 0.5, 0.5, W - 2 * PAD - 1, H - 1);
  syncGrips(m, mk, off, T, X);
  syncInfo(m, mk, dur, off, T);
  now();
}

// 곡 사이 손잡이: 둘째 곡부터 하나씩. 영상이 끝난 뒤에 바뀌는 곡의 손잡이는 오른쪽 끝에 붙여 둔다.
function syncGrips(m, mk, off, T, X) {
  const ln = lane(), want = m.parts.length - 1, have = ln.querySelectorAll('.mtl-grip');
  for (let i = have.length; i > want; i--) have[i - 1].remove();
  for (let j = have.length + 1; j <= want; j++) {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'mtl-grip';
    b.id = 'mtlCut' + j;
    b.dataset.j = String(j);
    b.setAttribute('role', 'slider');
    b.setAttribute('aria-orientation', 'horizontal');
    b.setAttribute('aria-label', `${j + 1}번째 곡으로 바뀌는 때`);
    b.textContent = String(j + 1);
    ln.append(b);
  }
  for (const b of ln.querySelectorAll('.mtl-grip')) {
    const j = +b.dataset.j, t = mk[j] - off, out = t > T, cut = cutOf(m, j), full = cut >= Math.floor(m.lens[j - 1]);
    b.style.left = clamp(X(Math.min(t, T)), PAD, ln.clientWidth - PAD) + 'px';
    b.classList.toggle('out', out);
    b.setAttribute('aria-valuemin', String(cutMin(m, j)));
    b.setAttribute('aria-valuemax', String(Math.floor(m.lens[j - 1])));
    b.setAttribute('aria-valuenow', String(cut));
    b.setAttribute('aria-valuetext', `영상 ${fmt(Math.max(0, t))}부터${full ? ', 앞 곡 끝까지' : ''}${out ? ', 영상이 끝난 뒤라 나오지 않아요' : ''}`);
    b.title = `${j + 1}번째 곡: 영상 ${fmt(Math.max(0, t))}부터${out ? '(영상이 끝난 뒤)' : ''}. 끌어서 옮겨요.`;
  }
}
function syncInfo(m, mk, dur, off, T) {
  const ln = lane(), info = $('#mtlInfo');
  const bits = [off ? `음악 ${fmt(off)}부터 시작` : '음악 처음부터 시작'];
  for (let j = 1; j < mk.length; j++) { const t = mk[j] - off; bits.push(t > T ? `${j + 1}번째 곡은 영상이 끝난 뒤` : `${j + 1}번째 곡 영상 ${fmt(Math.max(0, t))}부터`); }
  const left = dur - off - T;
  if (left > 3) bits.push(`음악이 ${fmt(left)} 남아 끝 3초 동안 작아져요`);
  info.textContent = bits.join(' · ');
  ln.setAttribute('aria-valuemin', '0');
  ln.setAttribute('aria-valuemax', String(startMax()));
  ln.setAttribute('aria-valuenow', String(off));
  ln.setAttribute('aria-valuetext', off ? `${fmt(off)}부터` : '처음부터');
}
// 재생 위치 선
function now() {
  const el = $('#mtlNow'), ln = lane();
  if (!el || !visible() || !ln.clientWidth) return;
  el.style.transform = `translateX(${(PAD + (clamp(stageState().tCur, 0, total()) / total()) * (ln.clientWidth - 2 * PAD)).toFixed(1)}px)`;
}

function sync() {
  const box = $('#mtl');
  if (!box) return;
  const was = box.hidden, show = visible();
  box.hidden = !show;
  if (was === show && onSize) onSize(); // 보이거나 숨으면 화면 크기를 다시 잡는다
  if (!show) return;
  measure();
  draw();
}

/* ---------- 끌기 ---------- */
const timeAt = (e) => { const r = lane().getBoundingClientRect(); return ((e.clientX - r.left - PAD) / Math.max(1, r.width - 2 * PAD)) * total(); };
function down(e) {
  if (e.button > 0 || !visible()) return;
  const m = S.music, grip = e.target.closest('.mtl-grip');
  hold = plan.total;
  drag = grip ? { kind: 'cut', j: +grip.dataset.j, el: grip, x0: e.clientX, moved: false } : { kind: 'start', x0: e.clientX, v0: m.start || 0, moved: false };
  (grip || lane()).setPointerCapture(e.pointerId);
  lane().classList.add('dragging');
  e.preventDefault();
  if (grip) grip.focus({ preventScroll: true });
}
function move(e) {
  if (!drag) return;
  const m = S.music;
  if (!m) return;
  if (Math.abs(e.clientX - drag.x0) > 3) drag.moved = true;
  if (!drag.moved) return;
  if (drag.kind === 'start') {
    const sc = (lane().clientWidth - 2 * PAD) / total();
    setStart(clamp(Math.round(drag.v0 - (e.clientX - drag.x0) / sc), 0, startMax()));
  } else {
    const j = drag.j, cut = clamp(Math.round(timeAt(e) + (m.start || 0) - m.marks[j - 1] + m.xf), cutMin(m, j), Math.floor(m.lens[j - 1]));
    prov = { j, cut };
  }
  draw();
}
function up(e) {
  if (!drag) return;
  const d = drag, m = S.music;
  drag = null;
  hold = 0;
  lane().classList.remove('dragging');
  if (!m) return;
  if (d.kind === 'start' && !d.moved) seekTo(clamp(timeAt(e), 0, plan.total));
  if (d.kind === 'cut') commitCut(m, d.j);
  draw();
}
function commitCut(m, j) {
  if (!prov || prov.j !== j) return;
  const full = Math.floor(m.lens[j - 1]), cut = prov.cut >= full ? 0 : prov.cut;
  if ((Math.round(m.parts[j - 1].cut || 0)) === cut) prov = null;
  setCut(j - 1, cut); // 앞서 예약한 값을 지우고 새로 예약한다. 음악을 다시 이으면 'music' 이 와서 prov 를 지운다
}
function keys(e) {
  const m = S.music, d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1 }[e.key];
  if (!m || !visible()) return;
  const grip = e.target.closest('.mtl-grip'), big = e.shiftKey ? 5 : 1;
  if (grip) {
    const j = +grip.dataset.j, lo = cutMin(m, j), hi = Math.floor(m.lens[j - 1]);
    const v = d ? cutOf(m, j) + d * big : e.key === 'Home' ? lo : e.key === 'End' ? hi : null;
    if (v === null) return;
    e.preventDefault();
    prov = { j, cut: clamp(v, lo, hi) };
    commitCut(m, j);
    draw();
    return;
  }
  const v = d ? (m.start || 0) + d * big : e.key === 'Home' ? 0 : e.key === 'End' ? startMax() : null;
  if (v === null) return;
  e.preventDefault();
  setStart(clamp(v, 0, startMax()));
  draw();
}

export function musicLineShown(on4) { step4 = on4; sync(); }
export function bindMusicLine(resized) {
  onSize = resized;
  const ln = lane();
  ln.addEventListener('pointerdown', down);
  ln.addEventListener('pointermove', move);
  ln.addEventListener('pointerup', up);
  ln.addEventListener('pointercancel', up);
  ln.addEventListener('keydown', keys);
  on('music', () => { prov = null; sync(); });
  on('plan', (P) => { plan = P; sync(); });
  on('gfx', draw); // 그래픽이 돌아왔다(ui/recover.js)
  on('time', now);
  addEventListener('resize', () => requestAnimationFrame(sync));
  if (window.ResizeObserver) new ResizeObserver(() => { if (visible()) { measure(); draw(); } }).observe($('#playbar'));
}
