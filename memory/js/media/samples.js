// 예시 사진 9장 (시안 reference/prototype.html 의 '예시 사진'을 그대로 옮김, 코드로 그림)
import { TAU, rng, mk, wipe } from '../util.js';
import { rr } from '../engine/draw.js';
import { gkeyOf } from '../state.js';
import { newId } from './import.js';

export function paintSample(x, w, h, kind) {
  const sky = (a, b) => { const g = x.createLinearGradient(0, 0, 0, h); g.addColorStop(0, a); g.addColorStop(1, b); x.fillStyle = g; x.fillRect(0, 0, w, h); };
  const hill = (y, col, amp, ph) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, h); for (let i = 0; i <= 24; i++) { const u = i / 24; x.lineTo(u * w, y + Math.sin(u * 5 + ph) * amp); } x.lineTo(w, h); x.fill(); };
  const sun = (cx, cy, r, col) => { x.fillStyle = col; x.beginPath(); x.arc(cx, cy, r, 0, TAU); x.fill(); };
  const tree = (tx, ty, r, col) => { x.fillStyle = '#7a5236'; x.fillRect(tx - r * 0.12, ty, r * 0.24, r * 1.2); x.fillStyle = col; for (const [dx, dy, k] of [[0, -0.2, 1], [-0.55, 0.15, 0.75], [0.55, 0.12, 0.78], [0, 0.35, 0.7]]) { x.beginPath(); x.arc(tx + dx * r, ty + dy * r, r * k, 0, TAU); x.fill(); } };
  const school = (bx, by, bw, bh, col) => { x.fillStyle = col; x.fillRect(bx, by, bw, bh); x.fillStyle = 'rgba(80,110,150,.55)'; for (let r = 0; r < 3; r++) for (let c = 0; c < 8; c++) x.fillRect(bx + bw * (0.05 + c * 0.118), by + bh * (0.18 + r * 0.26), bw * 0.08, bh * 0.15); x.fillStyle = '#fff'; x.beginPath(); x.arc(bx + bw / 2, by - bh * 0.08, bh * 0.1, 0, TAU); x.fill(); };
  if (kind === 'spring') { sky('#bfe3ff', '#eef8ff'); school(w * 0.2, h * 0.38, w * 0.6, h * 0.3, '#f1e4cf'); hill(h * 0.68, '#8fd18b', 10, 1); tree(w * 0.1, h * 0.52, w * 0.09, '#ffc4d6'); tree(w * 0.9, h * 0.5, w * 0.1, '#ffb3c8'); }
  else if (kind === 'picnic') { sky('#9fd8ff', '#e6f6ff'); sun(w * 0.8, h * 0.2, h * 0.08, '#ffd34d'); hill(h * 0.55, '#7cc47c', 30, 0.4); hill(h * 0.7, '#5fae6a', 22, 2); x.fillStyle = '#e8505b'; x.beginPath(); x.moveTo(w * 0.3, h * 0.82); x.lineTo(w * 0.7, h * 0.82); x.lineTo(w * 0.78, h * 0.96); x.lineTo(w * 0.22, h * 0.96); x.fill(); x.fillStyle = 'rgba(255,255,255,.75)'; for (let i = 0; i < 5; i++) x.fillRect(w * (0.32 + i * 0.09), h * 0.82, w * 0.03, h * 0.14); }
  else if (kind === 'sports') { sky('#a6d9ff', '#eef8ff'); x.fillStyle = '#7cc47c'; x.fillRect(0, h * 0.55, w, h * 0.45); x.fillStyle = '#d9634c'; x.fillRect(0, h * 0.7, w, h * 0.3); x.strokeStyle = 'rgba(255,255,255,.85)'; x.lineWidth = h * 0.006; for (let i = 0; i < 5; i++) { x.beginPath(); x.moveTo(0, h * (0.74 + i * 0.055)); x.lineTo(w, h * (0.72 + i * 0.06)); x.stroke(); } const cols = ['#ff5d6c', '#ffd23f', '#3bceac', '#4ea8de', '#b388eb']; x.strokeStyle = '#555'; x.lineWidth = 2; x.beginPath(); x.moveTo(0, h * 0.12); x.quadraticCurveTo(w / 2, h * 0.3, w, h * 0.12); x.stroke(); for (let i = 0; i < 12; i++) { const u = (i + 0.5) / 12, px = u * w, py = h * 0.12 + Math.sin(u * Math.PI) * h * 0.09; x.fillStyle = cols[i % 5]; x.beginPath(); x.moveTo(px - w * 0.03, py); x.lineTo(px + w * 0.03, py); x.lineTo(px, py + h * 0.09); x.fill(); } }
  else if (kind === 'class') { x.fillStyle = '#f2e9d8'; x.fillRect(0, 0, w, h); x.fillStyle = '#2f5a48'; x.fillRect(w * 0.1, h * 0.12, w * 0.8, h * 0.3); x.fillStyle = '#8a5a33'; x.fillRect(w * 0.08, h * 0.42, w * 0.84, h * 0.02); x.fillStyle = '#fff'; x.font = `${Math.round(h * 0.06)}px sans-serif`; x.textAlign = 'center'; x.fillText('우리 반', w / 2, h * 0.3); x.fillStyle = '#b48a5c'; for (let r = 0; r < 2; r++) for (let c = 0; c < 3; c++) x.fillRect(w * (0.08 + c * 0.31), h * (0.6 + r * 0.18), w * 0.24, h * 0.05); x.fillStyle = '#5fae6a'; x.beginPath(); x.arc(w * 0.85, h * 0.52, w * 0.08, 0, TAU); x.fill(); }
  else if (kind === 'sea') { sky('#7fd3ff', '#e0f7ff'); sun(w * 0.25, h * 0.22, h * 0.09, '#fff1a6'); x.fillStyle = '#2f8fd6'; x.fillRect(0, h * 0.5, w, h * 0.25); x.strokeStyle = 'rgba(255,255,255,.8)'; x.lineWidth = h * 0.006; for (let i = 0; i < 9; i++) { x.beginPath(); x.arc(w * (0.05 + i * 0.12), h * 0.62, w * 0.03, Math.PI * 1.1, Math.PI * 1.9); x.stroke(); } x.fillStyle = '#f2d9a0'; x.fillRect(0, h * 0.75, w, h * 0.25); }
  else if (kind === 'sunset') { sky('#5b4a8f', '#ffb56b'); sun(w * 0.5, h * 0.62, h * 0.16, '#ffdf8a'); x.fillStyle = '#2b2140'; x.fillRect(w * 0.15, h * 0.55, w * 0.7, h * 0.2); x.fillRect(w * 0.45, h * 0.45, w * 0.1, h * 0.12); hill(h * 0.75, '#231a33', 8, 0); }
  else if (kind === 'autumn') { sky('#ffe1b0', '#fff4e0'); hill(h * 0.5, '#d98c4a', 40, 0.3); hill(h * 0.65, '#b5552e', 30, 1.8); tree(w * 0.2, h * 0.6, w * 0.08, '#f08a24'); tree(w * 0.75, h * 0.62, w * 0.09, '#d8452c'); tree(w * 0.5, h * 0.7, w * 0.06, '#f2b134'); }
  else if (kind === 'stage') { x.fillStyle = '#1d1220'; x.fillRect(0, 0, w, h); const g = x.createRadialGradient(w / 2, h * 0.6, 0, w / 2, h * 0.6, w * 0.45); g.addColorStop(0, 'rgba(255,236,170,.75)'); g.addColorStop(1, 'rgba(255,236,170,0)'); x.fillStyle = g; x.fillRect(0, 0, w, h); x.fillStyle = '#a3243a'; for (let i = 0; i < 7; i++) { x.fillRect(i * w * 0.03, 0, w * 0.026, h * 0.82); x.fillRect(w - (i + 1) * w * 0.03, 0, w * 0.026, h * 0.82); } x.fillRect(0, 0, w, h * 0.1); x.fillStyle = '#6b4226'; x.fillRect(0, h * 0.82, w, h * 0.18); }
  else { sky('#cfe3f5', '#f4f9ff'); hill(h * 0.62, '#ffffff', 25, 0.8); hill(h * 0.78, '#eef4fa', 18, 2.4); x.fillStyle = '#fff'; x.beginPath(); x.arc(w * 0.7, h * 0.72, h * 0.1, 0, TAU); x.fill(); x.beginPath(); x.arc(w * 0.7, h * 0.56, h * 0.07, 0, TAU); x.fill(); x.fillStyle = '#333'; x.fillRect(w * 0.665, h * 0.44, w * 0.07, h * 0.06); x.fillStyle = 'rgba(255,255,255,.9)'; const r = rng(3); for (let i = 0; i < 60; i++) { x.beginPath(); x.arc(r() * w, r() * h * 0.7, 2 + r() * 4, 0, TAU); x.fill(); } }
  x.fillStyle = 'rgba(0,0,0,.45)'; rr(x, w * 0.03, h * 0.04, h * 0.14, h * 0.07, h * 0.02); x.fill(); x.fillStyle = '#fff'; x.font = `600 ${Math.round(h * 0.04)}px sans-serif`; x.textAlign = 'center'; x.textBaseline = 'middle'; x.fillText('예시', w * 0.03 + h * 0.07, h * 0.075);
}
// idOf: 사진 번호를 만드는 함수. 사진을 넣기 전 미리보기에만 쓰는 대역(stage.js)은 번호를 쓰지 않게 따로 준다.
export function makeSamples(idOf = newId) {
  const defs = [[3, 3, 'spring'], [4, 17, 'picnic'], [5, 22, 'sports'], [6, 12, 'class', 1], [7, 16, 'sea'], [9, 1, 'sunset'], [10, 23, 'autumn'], [11, 20, 'stage'], [12, 4, 'snow']];
  return defs.map(([m, d, kind, portrait]) => { const w = portrait ? 810 : 1440, h = 1080, c = mk(w, h); paintSample(c.getContext('2d'), w, h, kind); const date = new Date(2026, m - 1, d, 11); return asBitmap({ id: idOf(), type: 'photo', sample: true, src: c, thumb: c, name: '예시', date, guessed: false, gkey: gkeyOf(date), sk: date.getTime(), aspect: w / h }); });
}
// 시안에 없는 것(12-11 사용자 요청, 전환 속도): 예시 사진의 src 를 같은 그림의 ImageBitmap 으로 바꿔 둔다.
// 캔버스를 그림으로 그리면 브라우저가 그릴 때마다 캔버스를 통째로 베끼는데(1440×1080 한 장에 약 7ms),
// 폴라로이드 오프닝은 예시 사진 4장을 매 프레임 그려 초당 15장으로 끊겼다. 바꾸기 전에는 캔버스를 그대로 쓴다.
// 다 바꾸면 캔버스는 비운다(12-30). 전에는 같은 그림을 두 벌씩 들고 있어서 예시 9장이 100MB 를 썼다.
export function asBitmap(it) {
  const c = it.src;
  if (window.createImageBitmap) createImageBitmap(c).then((b) => { if (it.freed) { b.close(); return; } it.src = it.thumb = b; wipe(c); }, () => {});
  return it;
}
// 내 사진을 넣어 이제 쓰지 않는 예시 사진을 비운다(12-30)
export function freeSamples(list) { for (const it of list) { it.freed = true; const s = it.src; if (s.close) s.close(); else wipe(s); } }

