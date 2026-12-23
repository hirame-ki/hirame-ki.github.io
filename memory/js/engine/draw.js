// 그리기 도구 (시안 reference/prototype.html 의 '그리기 도구'를 그대로 옮김)
// 장면(themes.js, renderer.js), 예시 사진(samples.js), 보드 썸네일이 함께 쓴다.
import { clamp, lerp, smooth, easeOut, TAU, rng, mk, SOFT } from '../util.js';

export function rr(ctx, x, y, w, h, r) { ctx.beginPath(); if (ctx.roundRect) ctx.roundRect(x, y, w, h, r); else ctx.rect(x, y, w, h); }
export function cover(ctx, src, x, y, w, h, z = 1, px = 0, py = 0) { const ar = w / h; let sw, sh; if (src.w / src.h > ar) { sh = src.h; sw = sh * ar; } else { sw = src.w; sh = sw / ar; } sw /= z; sh /= z; const mx = (src.w - sw) / 2, my = (src.h - sh) / 2;
  // 시안에 없는 것(12-11 사용자 요청): 사진의 중심(src.f, 0~1)이 있으면 잘리는 틀의 가운데를 그곳에 맞추고, 켄 번스 움직임은 4분의 1만 남긴다.
  if (src.f) { px = mx > 0 ? clamp(((src.f.x - 0.5) * src.w) / mx + px * 0.25, -1, 1) : 0; py = my > 0 ? clamp(((src.f.y - 0.5) * src.h) / my + py * 0.25, -1, 1) : 0; }
  ctx.drawImage(src.img, mx + px * mx, my + py * my, sw, sh, x, y, w, h); }
export function fitBox(src, bw, bh) { const k = Math.min(bw / src.w, bh / src.h); return [src.w * k, src.h * k]; }
export const asSrc = (img) => (img ? { img, w: img.width, h: img.height } : null);
export function fitFont(ctx, text, fam, wt, size, maxW) { if (fam.fam) { wt = fam.wt || wt; fam = fam.fam; } ctx.font = `${wt} ${Math.round(size)}px ${fam}`; const w = ctx.measureText(text).width; if (w > maxW) { size *= maxW / w; ctx.font = `${wt} ${Math.round(size)}px ${fam}`; } return size; }
export function chalkText(R, ctx, text, x, y, color, seed, reveal = 1, alpha = 1) {
  if (!text || reveal <= 0 || alpha <= 0) return;
  const w = ctx.measureText(text).width; ctx.save();
  if (reveal < 1) { const al = ctx.textAlign, left = al === 'center' ? x - w / 2 : al === 'right' ? x - w : x; ctx.beginPath(); ctx.rect(left - 20 * R.s, y - R.H, (w + 40 * R.s) * reveal, R.H * 2); ctx.clip(); }
  const r = rng(seed); ctx.fillStyle = color;
  for (let i = 0; i < 3; i++) { ctx.globalAlpha = alpha * (i ? 0.42 : 0.82); ctx.fillText(text, x + (r() - 0.5) * 3.2 * R.s, y + (r() - 0.5) * 3.2 * R.s); }
  ctx.restore();
}
export function chalkLine(R, ctx, x0, y0, x1, y1, k, seed, color = 'rgba(246,243,234,.75)') {
  if (k <= 0) return; const r = rng(seed), n = 28, ph = r() * TAU; ctx.save(); ctx.strokeStyle = color; ctx.lineWidth = 5 * R.s; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath();
  for (let i = 0; i <= n * k; i++) { const u = i / n, x = lerp(x0, x1, u), y = lerp(y0, y1, u) + Math.sin(u * 9 + ph) * 5 * R.s; if (i) ctx.lineTo(x, y); else ctx.moveTo(x, y); }
  ctx.stroke(); ctx.restore();
}
export function chalkStar(R, ctx, x, y, size, k, color) { if (k <= 0) return; ctx.save(); ctx.globalAlpha *= clamp(k, 0, 1); ctx.strokeStyle = color; ctx.lineWidth = 4 * R.s; ctx.lineJoin = 'round'; ctx.beginPath(); for (let i = 0; i <= 5; i++) { const a = -Math.PI / 2 + (i * 4 * Math.PI) / 5, px = x + Math.cos(a) * size, py = y + Math.sin(a) * size; if (i) ctx.lineTo(px, py); else ctx.moveTo(px, py); } ctx.stroke(); ctx.restore(); }
export function star4(ctx, r) { ctx.beginPath(); ctx.moveTo(0, -r); ctx.quadraticCurveTo(0, 0, r, 0); ctx.quadraticCurveTo(0, 0, 0, r); ctx.quadraticCurveTo(0, 0, -r, 0); ctx.quadraticCurveTo(0, 0, 0, -r); ctx.fill(); }
// 사진별 한 줄 문구(12-11 사용자 요청, 시안에 없음): 장면이 시작하고 0.35초 뒤부터 0.5초 동안 화면 아래 가운데에 자막처럼 나타난다.
// 문구가 있는 사진은 날짜 글(capText)을 그리지 않는다. 너비는 화면의 58%를 넘지 않게 글자 크기를 줄인다.
// capBox: 자막 상자가 다 나타났을 때의 자리와 크기. 날짜 도장(stamp)이 자막을 피할 때도 쓴다. ctx.font 를 자막 글꼴로 바꿔 둔다.
function capBox(R, ctx, text, fam, wt) { const { W, H } = R, size = fitFont(ctx, text, fam, wt, H * 0.062, W * 0.58), tw = ctx.measureText(text).width; return { size, ph: size * 1.5, pw: tw + size * 1.3, x: W / 2, y: H * 0.905 }; }
export function caption(R, ctx, text, lt, fam, wt = 400) {
  const k = easeOut((lt - 0.35) / 0.5); if (!text || k <= 0) return;
  const { H } = R; ctx.save(); const { size, ph, pw, x, y: y0 } = capBox(R, ctx, text, fam, wt), y = y0 + (1 - k) * H * 0.012;
  ctx.globalAlpha = k; ctx.fillStyle = 'rgba(20,18,16,.62)'; rr(ctx, x - pw / 2, y - ph / 2, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + size * 0.04); ctx.restore();
}
// 영상에 써도 되는 찍은 날짜. 날짜를 읽지 못한 사진('날짜 추정')과 다른 달로 옮긴 사진은 null 이다(12-23 사용자 요청, 시안에 없음: 3월 칸으로 옮긴 사진에 「6월 16일」이 나왔다).
// 옮겼는지는 놓인 칸(gkey)이 찍은 달과 다른지로 본다. 옵션 타일의 대표 사진(ui/tiles.js 의 rep)은 한 달로 묶어 둔 복사본이라 옮긴 것으로 치지 않는다.
export const shotOf = (it) => (it && it.date && !it.guessed && (it.rep || it.gkey == null || it.gkey === it.date.getFullYear() * 100 + it.date.getMonth() + 1) ? it.date : null);
export function capText(it, style) { const d = shotOf(it); if (!d || it.caption) return ''; return style === 'dot' ? `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}.` : `${d.getMonth() + 1}월 ${d.getDate()}일`; }
// 날짜 도장. 시안과 같다. 다만 자막(문구)이 있는 사진에서 도장이 자막 상자에 걸치면 자막 위로 올린다(12-12 사용자 요청, 시안에 없음).
// 다른 달로 옮긴 사진에는 찍지 않는다(shotOf).
// 자막 글꼴은 렌더러가 장면을 그리기 전에 R.cap 에 넣어 둔다. 옵션 타일(mini)에는 자막을 그리지 않으므로 올리지 않는다.
export function stamp(R, ctx, it, x, y) {
  const d = shotOf(it); if (!d) return; const txt = `'${String(d.getFullYear()).slice(2)}  ${d.getMonth() + 1}  ${d.getDate()}`, fs = Math.round(R.H * 0.042);
  let box = null; if (it.caption && R.cap && R.mode !== 'mini') { ctx.save(); box = capBox(R, ctx, it.caption, R.cap.fam, R.cap.wt); ctx.restore(); }
  ctx.save(); ctx.font = `700 ${fs}px "Courier New", ui-monospace, monospace`; ctx.textAlign = 'right'; ctx.textBaseline = 'alphabetic';
  if (box) { const g = R.H * 0.012, sw = ctx.measureText(txt).width, top = box.y - box.ph / 2; if (x > box.x - box.pw / 2 - g && x - sw < box.x + box.pw / 2 + g && y > top - g && y - fs * 0.8 < box.y + box.ph / 2 + g) y = top - g - fs * 0.15; }
  ctx.shadowColor = 'rgba(255,120,30,.9)'; ctx.shadowBlur = 10 * R.s; ctx.fillStyle = 'rgba(255,165,70,.94)'; ctx.fillText(txt, x, y); ctx.restore();
}
export function tinyOf(it) { if (it._tiny) return it._tiny; const src = asSrc(it.sample ? it.src : it.thumb); if (!src) return null; const c = mk(32, 18); cover(c.getContext('2d', SOFT), src, 0, 0, 32, 18); return (it._tiny = c); }
export function miniPolaroid(R, ctx, it, cx, cy, size, rotDeg, e) {
  const src = asSrc(it && (it.sample ? it.src : it.thumb)); if (!src || e <= 0) return;
  const m = size * 0.06, bot = size * 0.2, cw = size + 2 * m, chh = size + m + bot;
  ctx.save(); ctx.globalAlpha = clamp(e * 1.5, 0, 1); ctx.translate(cx, cy); ctx.rotate((rotDeg * Math.PI) / 180); const k = lerp(1.18, 1, e); ctx.scale(k, k);
  ctx.shadowColor = 'rgba(40,25,10,.35)'; ctx.shadowBlur = 22 * R.s; ctx.shadowOffsetY = 9 * R.s; ctx.fillStyle = '#fbfaf5'; ctx.fillRect(-cw / 2, -chh / 2, cw, chh); ctx.shadowColor = 'transparent';
  cover(ctx, src, -cw / 2 + m, -chh / 2 + m, size, size); ctx.restore();
}
export function kbParams(seed) { const r = rng(seed), zin = r() < 0.6, za = 1 + r() * 0.04, zb = 1.1 + r() * 0.08; return { z0: zin ? za : zb, z1: zin ? zb : za, x0: r() * 1.2 - 0.6, y0: r() * 1.2 - 0.6, x1: r() * 1.2 - 0.6, y1: r() * 1.2 - 0.6, rot: (r() - 0.5) * 7, drot: (r() - 0.5) * 1.6 }; }
export function kbAt(s, lt) { const k = s.kb || kbParams(s.seed), e = smooth(lt / s.dur); return { z: lerp(k.z0, k.z1, e), x: lerp(k.x0, k.x1, e), y: lerp(k.y0, k.y1, e), r: k.rot + k.drot * e }; }
