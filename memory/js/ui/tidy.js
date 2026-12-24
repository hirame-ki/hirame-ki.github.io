// 사진 정리 (PRD F1-18, 12-11 사용자 요청): 비슷한 사진은 한 장만 남기고, 달마다 넣을 사진 수를 정한다.
// - 비슷한 사진: 같은 달에서 이웃한 두 사진의 그림 지문(9×8 밝기 차이 64비트)이 거의 같으면 한 묶음으로 본다.
//   찍은 시각을 아는 사진은 2분 안에 찍은 것만 묶고(연사), 날짜를 읽지 못한 사진은 더 엄격하게 본다.
//   묶음에서는 가장 또렷한 사진(작은 그림의 가장자리 세기)을 남긴다.
// - 달마다 사진 N장까지: 넘는 달은 찍은 순서에서 고르게 남긴다. 영상은 세지 않는다.
// - 빼는 것은 보드의 빼기와 같다(removeItems). Ctrl+Z 한 번으로 모두 되돌린다. 파일은 건드리지 않는다.
import { mk, SOFT } from '../util.js';
import { S, byOrder, inScope } from '../state.js';
import { cover, asSrc } from '../engine/draw.js';
import { icon } from './icons.js';

const NEAR_MS = 120000, HAM_TIME = 10, HAM_GUESS = 5, SHOW = 5;
const LIMITS = [0, 10, 15, 20, 30, 40];

function gray(it, w, h) {
  const c = mk(w, h), x = c.getContext('2d', { willReadFrequently: true });
  x.drawImage(it.thumb, 0, 0, w, h);
  const d = x.getImageData(0, 0, w, h).data, g = new Float32Array(w * h);
  for (let i = 0; i < g.length; i++) g[i] = d[i * 4] * 0.299 + d[i * 4 + 1] * 0.587 + d[i * 4 + 2] * 0.114;
  return g;
}
// 그림 지문과 또렷함. 썸네일이 바뀌지 않으므로 사진마다 한 번만 잰다.
function sigOf(it) {
  if (it._sig) return it._sig;
  const a = gray(it, 9, 8), bits = new Uint8Array(64);
  for (let y = 0; y < 8; y++) for (let x = 0; x < 8; x++) bits[y * 8 + x] = a[y * 9 + x] > a[y * 9 + x + 1] ? 1 : 0;
  const W = 64, H = 48, g = gray(it, W, H);
  let sum = 0, sq = 0, n = 0;
  for (let y = 1; y < H - 1; y++) for (let x = 1; x < W - 1; x++) { const i = y * W + x, l = 4 * g[i] - g[i - 1] - g[i + 1] - g[i - W] - g[i + W]; sum += l; sq += l * l; n++; }
  return (it._sig = { bits, sharp: sq / n - (sum / n) ** 2 });
}
const dist = (a, b) => { let d = 0; for (let i = 0; i < 64; i++) d += a[i] ^ b[i]; return d; };
const photos = () => S.items.filter((i) => i.type === 'photo' && !i.sample && !i.bad && i.thumb && inScope(i)).sort(byOrder);

// 비슷한 사진 묶음: [{ keep, drop: [...] }]
export function similarGroups() {
  const ps = photos(), groups = [];
  let g = null;
  for (let i = 1; i < ps.length; i++) {
    const a = ps[i - 1], b = ps[i], timed = !a.guessed && !b.guessed;
    const near = a.gkey === b.gkey && (!timed || Math.abs(b.date - a.date) <= NEAR_MS) && dist(sigOf(a).bits, sigOf(b).bits) <= (timed ? HAM_TIME : HAM_GUESS);
    if (near) { if (!g) groups.push((g = [a])); g.push(b); } else g = null;
  }
  return groups.map((list) => { const keep = list.reduce((m, it) => (sigOf(it).sharp > sigOf(m).sharp ? it : m), list[0]); return { keep, drop: list.filter((i) => i !== keep) }; });
}
// 달마다 사진 n장까지 남길 때 빼는 사진. skip 은 이미 빼기로 한 사진이다.
export function overLimit(n, skip = new Set()) {
  if (!n) return [];
  const by = new Map(), drop = [];
  for (const it of photos()) { if (skip.has(it)) continue; if (!by.has(it.gkey)) by.set(it.gkey, []); by.get(it.gkey).push(it); }
  for (const list of by.values()) {
    if (list.length <= n) continue;
    const keep = new Set();
    for (let k = 0; k < n; k++) keep.add(list[n === 1 ? 0 : Math.round((k * (list.length - 1)) / (n - 1))]);
    for (const it of list) if (!keep.has(it)) drop.push(it);
  }
  return drop;
}

export function openTidy({ onApply = null, onClose = null } = {}) {
  const groups = similarGroups(), simDrop = groups.flatMap((g) => g.drop);
  const dlg = document.createElement('dialog');
  dlg.className = 'clipdlg tidydlg side';
  dlg.setAttribute('aria-labelledby', 'tidyTitle');
  dlg.innerHTML = `
    <div class="clip-head">
      <div class="clip-heading"><h2 class="clip-title" id="tidyTitle">사진 정리</h2><p class="clip-file">사진이 너무 많을 때 한 번에 덜어 내요. 파일은 지우지 않아요.</p></div>
      <button type="button" class="btn ghost clip-x" data-act="cancel" aria-label="닫기">${icon('close', { size: 20 })}</button>
    </div>
    <label class="tidy-row"><input type="checkbox" id="tidySim"><span class="tidy-text"><b>비슷한 사진은 한 장만 남기기</b><span class="hint small" id="tidySimNote"></span></span></label>
    <div class="tidy-groups" id="tidyGroups" aria-hidden="true"></div>
    <div class="tidy-row"><span class="tidy-text"><label for="tidyMax"><b>달마다 넣을 사진</b></label><span class="hint small">넘는 달은 찍은 순서에서 고르게 남겨요. 영상은 세지 않아요.</span></span><select id="tidyMax"></select></div>
    <p class="tidy-sum" id="tidySum" aria-live="polite"></p>
    <div class="clip-foot">
      <button type="button" class="btn ghost" data-act="cancel">취소</button>
      <button type="button" class="btn primary" data-act="apply">정리하기</button>
    </div>`;
  const q = (s) => dlg.querySelector(s), sim = q('#tidySim'), max = q('#tidyMax'), box = q('#tidyGroups');
  sim.checked = simDrop.length > 0;
  sim.disabled = !simDrop.length;
  q('#tidySimNote').textContent = simDrop.length ? `연달아 찍은 비슷한 사진 ${groups.length}묶음을 찾았어요. 묶음마다 가장 또렷한 한 장(초록 테두리)만 남기고 ${simDrop.length}장을 빼요.` : '연달아 찍은 비슷한 사진을 찾지 못했어요.';
  for (const n of LIMITS) { const o = document.createElement('option'); o.value = String(n); o.textContent = n ? `${n}장까지` : '모두 넣기'; max.append(o); }
  for (const g of groups.slice(0, SHOW)) {
    const row = document.createElement('div');
    row.className = 'tidy-group';
    for (const it of [g.keep, ...g.drop].sort(byOrder).slice(0, 8)) {
      const c = mk(96, 72);
      cover(c.getContext('2d', SOFT), asSrc(it.thumb), 0, 0, 96, 72);
      if (it === g.keep) c.className = 'keep';
      row.append(c);
    }
    box.append(row);
  }
  if (groups.length > SHOW) { const p = document.createElement('p'); p.className = 'hint small'; p.textContent = `그 밖에 ${groups.length - SHOW}묶음이 더 있어요.`; box.append(p); }
  box.hidden = !groups.length;

  const picked = () => { const a = sim.checked ? simDrop : [], b = overLimit(+max.value, new Set(a)); return [...a, ...b]; };
  function paint() {
    const n = picked().length;
    box.classList.toggle('off', !sim.checked);
    q('#tidySum').textContent = n ? `모두 ${n}장을 빼요. 뺀 사진은 Ctrl+Z로 한 번에 되돌릴 수 있어요.` : '뺄 사진이 없어요.';
    q('[data-act="apply"]').disabled = !n;
  }
  sim.addEventListener('change', paint);
  max.addEventListener('change', paint);
  dlg.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });
  let closed = false;
  function close() { if (closed) return; closed = true; if (dlg.open) dlg.close(); dlg.remove(); if (onClose) onClose(); }
  dlg.addEventListener('click', (e) => {
    const b = e.target.closest('[data-act]');
    if (!b) return;
    if (b.dataset.act === 'cancel') close();
    else if (b.dataset.act === 'apply') { const ids = picked().map((i) => i.id); close(); if (ids.length && onApply) onApply(ids); }
  });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  paint();
  document.body.append(dlg);
  dlg.showModal();
  (sim.disabled ? max : sim).focus({ preventScroll: true });
  return true;
}
