// 새 테마 7종 (12-11 사용자 요청: 테마를 10종으로 늘리고 밝은 테마도 넣기). 시안 reference/prototype.html 에는 없다.
// 밝은 테마: 스케치북, 수채화, 맑은 하늘, 코르크 게시판, 학급 신문, 팝 색종이. 차분한 테마: 별빛 밤하늘.
// 테마마다 기본값(MORE_THEMES), 사진 장면(MORE_FRAME), 오프닝(MORE_INTRO), 챕터(MORE_CHAPTER), 엔딩 꾸밈(END), 배경(TEX)을 둔다.
// themes.js 가 이것을 THEMES·FRAME·INTRO·CHAPTER·ending 에 더하고, renderer.tex 가 TEX 로 배경을 한 번만 그려 둔다.
// 옛 세 테마(필름·폴라로이드·칠판)의 그림은 바꾸지 않는다.
// state.js 와 themes.js 가 서로 불러오는 고리 안에서 먼저 읽히므로, 맨 위 코드에서는 state.js 의 값을 쓰지 않는다(함수 안에서만 쓴다).
import { clamp, lerp, smooth, easeOut, TAU, rng, hash, mk } from '../util.js';
import { S, chapSub, stampOn, seasonOf } from '../state.js';
import { rr, cover, asSrc, fitFont, star4, capText, stamp, kbAt } from './draw.js';

// 영상 글꼴. 새 글꼴을 받지 못하면 뒤에 적은 글꼴로 그린다.
const F = {
  gaegu: 'Gaegu, "Nanum Pen Script", cursive',
  black: '"Black Han Sans", Jua, sans-serif',
  dodum: '"Gowun Dodum", "Gowun Batang", sans-serif',
  batang: '"Gowun Batang", serif',
  jua: 'Jua, sans-serif',
};
// 흰 종이 테마에서는 흰 눈과 옅은 반짝이가 종이에 묻히므로 색을 바꾼다(particles.js 가 읽는다).
const PAPER_FX = { snow: ['#b9d0ea'], sparkle: ['#f4bd3c', '#ffd25e', '#f0a234'] };

export const MORE_THEMES = {
  sketch: { id: 'sketch', name: '스케치북', desc: '흰 도화지 · 크레파스 낙서', frame: 'sketch', look: 'none', stamp: false, trans: ['SketchDissolve', 'PaperFold', 'Highlighter', 'BookFlip', 'PolkaDotsCurtain'], tf: F.gaegu, tw: 700, cf: F.gaegu, cw: 700, fxCol: PAPER_FX },
  water: { id: 'water', name: '수채화', desc: '번지는 물감 · 파스텔', frame: 'water', look: 'none', stamp: false, trans: ['WaterDrop', 'Dreamy', 'Swirl', 'SketchDissolve'], tf: F.dodum, tw: 400, cf: F.dodum, fxCol: PAPER_FX },
  sky: { id: 'sky', name: '맑은 하늘', desc: '흐르는 구름 · 종이비행기', frame: 'sky', look: 'bright', stamp: false, trans: ['Directional', 'Dreamy', 'Clothesline', 'WaterDrop', 'Cube'], tf: F.jua, tw: 400, cf: F.dodum },
  cork: { id: 'cork', name: '코르크 게시판', desc: '압정 · 메모지', frame: 'cork', look: 'warm', stamp: false, trans: ['CardDeal', 'Clothesline', 'Snapshot', 'PaperFold', 'BookFlip'], tf: F.jua, tw: 400, cf: F.gaegu, cw: 700 },
  news: { id: 'news', name: '학급 신문', desc: '굵은 머리기사 · 신문 지면', frame: 'news', look: 'none', stamp: false, trans: ['PaperFold', 'BookFlip', 'Directional', 'Highlighter', 'Cube'], tf: F.black, tw: 400, cf: F.batang, fxCol: PAPER_FX },
  pop: { id: 'pop', name: '팝 색종이', desc: '원색 · 땡땡이 · 스티커', frame: 'pop', look: 'bright', stamp: false, trans: ['PolkaDotsCurtain', 'HeartWipe', 'Cube', 'CardDeal', 'CrossZoom', 'Swirl'], tf: F.black, tw: 400, cf: F.jua },
  star: { id: 'star', name: '별빛 밤하늘', desc: '반짝이는 별 · 둥근 달', frame: 'star', look: 'none', stamp: false, trans: ['Dreamy', 'Swirl', 'CrossZoom', 'WaterDrop', 'Fade'], tf: F.batang, tw: 700, cf: F.dodum },
};
// 2단계 테마 카드 묶음(밝은 테마를 먼저 보인다)
// 차분한 테마 안에서 옛 세 테마는 전과 같은 차례(필름, 폴라로이드, 칠판)를 지킨다.
export const THEME_GROUPS = [['밝은 테마', ['sketch', 'water', 'sky', 'cork', 'news', 'pop']], ['차분한 테마', ['film', 'polaroid', 'chalk', 'star']]];

/* ---------- 공용 도구 ---------- */
const srcOf = (it) => asSrc(it && (it.sample ? it.src : it.thumb));
// 크게 그릴 사진: 렌더러가 읽어 둔 원본, 아직이면 작은 그림
const bigSrc = (R, it) => (it && (it.sample || it.type === 'photo') ? asSrc(R.img(it)) : null) || srcOf(it);
const backOut = (x) => { x = clamp(x, 0, 1); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
const gtime = (s, lt) => (s.start || 0) + lt; // 영상 전체에서의 시각(구름·별이 장면을 넘어 이어지게)
const kOf = (s, lt) => (s.kind === 'photo' ? kbAt(s, lt) : { z: 1, x: 0, y: 0, r: 0 });
const area = (W, H) => (W * H) / 2073600;
// 렌더러마다 한 번만 그려 두는 작은 그림
function sprite(R, key, w, h, draw) {
  w = Math.max(1, Math.ceil(w)); h = Math.max(1, Math.ceil(h));
  const k = `${key}@${w}x${h}`;
  if (!R.bg[k]) { const c = mk(w, h); draw(c.getContext('2d'), w, h); R.bg[k] = c; }
  return R.bg[k];
}
// 사진 칸: 가로세로 비를 lo~hi 로 묶어 maxW × maxH 안에 맞춘다.
function boxOf(it, maxW, maxH, lo = 0.75, hi = 1.6) { const ar = clamp((it && it.aspect) || 1.5, lo, hi); let h = maxH, w = h * ar; if (w > maxW) { w = maxW; h = w / ar; } return [w, h]; }
function photo(ctx, s, lt, src, x, y, w, h) {
  if (src) { const k = kOf(s, lt); cover(ctx, src, x, y, w, h, 1 + (k.z - 1) * 0.6, k.x, k.y); } else { ctx.fillStyle = '#d9d4ca'; ctx.fillRect(x, y, w, h); }
}
function grain(x, W, H, s, r, n, a, b) { n = Math.round(n * area(W, H)); for (let i = 0; i < n; i++) { x.fillStyle = b && r() < 0.5 ? b : a; const d = (0.7 + r() * 1.5) * s; x.fillRect(r() * W, r() * H, d, d); } }
// 점들을 부드럽게 잇는 닫힌 곡선
function smoothPath(ctx, pts) {
  const n = pts.length, mid = (a, b) => [(a[0] + b[0]) / 2, (a[1] + b[1]) / 2], s0 = mid(pts[n - 1], pts[0]);
  ctx.beginPath(); ctx.moveTo(s0[0], s0[1]);
  for (let i = 0; i < n; i++) { const p = pts[i], q = mid(p, pts[(i + 1) % n]); ctx.quadraticCurveTo(p[0], p[1], q[0], q[1]); }
  ctx.closePath();
}
// 울퉁불퉁한 둥근 덩어리(물감 번짐)
function blobPts(cx, cy, rx, ry, seed, n = 40, amp = 0.13) {
  const r = rng(seed), p1 = r() * TAU, p2 = r() * TAU, p3 = r() * TAU, pts = [];
  for (let i = 0; i < n; i++) { const t = (i / n) * TAU, k = 1 + amp * (0.55 * Math.sin(t * 3 + p1) + 0.3 * Math.sin(t * 5 + p2) + 0.15 * Math.sin(t * 9 + p3)); pts.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]); }
  return pts;
}
// 가장자리가 살짝 흔들리는 네모(붓·크레파스)
function roughRect(x, y, w, h, amp, seed, step) {
  const r = rng(seed), p = [r() * TAU, r() * TAU, r() * TAU], per = 2 * (w + h), n = Math.max(24, Math.round(per / Math.max(1, step))), pts = [];
  for (let i = 0; i < n; i++) {
    let d = (i / n) * per, px, py, nx = 0, ny = 0;
    if (d < w) { px = x + d; py = y; ny = -1; } else if ((d -= w) < h) { px = x + w; py = y + d; nx = 1; } else if ((d -= h) < w) { px = x + w - d; py = y + h; ny = 1; } else { d -= w; px = x; py = y + h - d; nx = -1; }
    const t = (i / n) * TAU, o = amp * (0.5 * Math.sin(t * 7 + p[0]) + 0.3 * Math.sin(t * 13 + p[1]) + 0.2 * Math.sin(t * 29 + p[2]));
    pts.push([px + nx * o, py + ny * o]);
  }
  return pts;
}
function pill(ctx, text, x, y, font, size, bg, fg, k = 1) {
  if (!text || k <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(k, 0, 1); ctx.font = `${Math.round(size)}px ${font}`;
  const ph = size * 1.55, pw = ctx.measureText(text).width + size * 1.4;
  ctx.fillStyle = bg; rr(ctx, x - pw / 2, y - ph / 2 + (1 - k) * size * 0.4, pw, ph, ph / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, x, y + size * 0.05 + (1 - k) * size * 0.4);
  ctx.restore();
}
// 날짜만 짧게(4.12)
const shortDate = (it) => (it && it.date && !it.guessed ? `${it.date.getMonth() + 1}.${it.date.getDate()}` : '');

/* ---------- 크레파스 (스케치북) ---------- */
const CRAYON = ['#e5484d', '#f08c2e', '#f2c12e', '#46a758', '#3e7bd6', '#8e5cd9', '#e5609c'];
const CRAYON_INK = ['#d93b40', '#e07b1c', '#3a9a4c', '#336fc9', '#7f4ccc', '#d6508e'];
const SEASON_DOODLE = { spring: 'flower', summer: 'sun', autumn: 'leaf', winter: 'snow' };
// 계절 낙서는 계절 색으로(겨울 눈송이가 빨강·노랑이면 어색하다)
const SEASON_INK = { spring: ['#e5609c', '#46a758'], summer: ['#f2a12e', '#3e7bd6'], autumn: ['#e07b1c', '#b8572a'], winter: ['#3e7bd6', '#8e5cd9'] };
const seasonInk = (m, i, seed) => (SEASON_INK[seasonOf(m)] || [CRAYON[seed % CRAYON.length], CRAYON[(seed + 3) % CRAYON.length]])[i];
// 크레파스 결: 색을 칠한 작은 판에 종이가 비치는 구멍을 낸다.
function crayonPat(R, ctx, color) {
  const t = sprite(R, 'crayon' + color, 96, 96, (x, w, h) => {
    const r = rng(hash(color)); x.fillStyle = color; x.fillRect(0, 0, w, h); x.globalCompositeOperation = 'destination-out';
    for (let i = 0; i < 560; i++) { x.globalAlpha = 0.2 + r() * 0.65; x.fillRect(r() * w, r() * h, 0.6 + r() * 2.4, 0.6 + r() * 1.2); }
  });
  return ctx.createPattern(t, 'repeat');
}
const polyLen = (p) => { let L = 0; for (let i = 1; i < p.length; i++) L += Math.hypot(p[i][0] - p[i - 1][0], p[i][1] - p[i - 1][1]); return L; };
// 선의 앞쪽 k 만큼만 그린다(그려지는 모습).
function tracePart(ctx, p, k) {
  if (k <= 0 || p.length < 2) return;
  const stop = polyLen(p) * clamp(k, 0, 1); let acc = 0; ctx.moveTo(p[0][0], p[0][1]);
  for (let i = 1; i < p.length; i++) {
    const [x0, y0] = p[i - 1], [x1, y1] = p[i], d = Math.hypot(x1 - x0, y1 - y0);
    if (acc + d >= stop) { const u = d ? (stop - acc) / d : 0; ctx.lineTo(x0 + (x1 - x0) * u, y0 + (y1 - y0) * u); return; }
    ctx.lineTo(x1, y1); acc += d;
  }
}
// strokes(점 배열 여러 개)를 크레파스로. k 는 그려진 정도(0~1).
function crayon(R, ctx, strokes, color, width, k = 1) {
  if (k <= 0 || !strokes.length) return;
  const lens = strokes.map(polyLen), total = lens.reduce((a, b) => a + b, 0) || 1, base = ctx.globalAlpha;
  ctx.save(); ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.strokeStyle = crayonPat(R, ctx, color);
  for (const [lw, a, dx, dy] of [[1, 0.95, 0, 0], [0.5, 0.8, 0.2, -0.14]]) {
    ctx.lineWidth = width * lw; ctx.globalAlpha = base * a; ctx.beginPath(); let left = total * clamp(k, 0, 1);
    for (let i = 0; i < strokes.length && left > 0; i++) {
      const p = dx || dy ? strokes[i].map(([x, y]) => [x + dx * width, y + dy * width]) : strokes[i];
      tracePart(ctx, p, Math.min(1, left / (lens[i] || 1))); left -= lens[i];
    }
    ctx.stroke();
  }
  ctx.restore();
}
// 손으로 그린 테두리: 한 바퀴 돌고 조금 더 지나간다.
function crayonRect(x, y, w, h, amp, seed, step) {
  const b = roughRect(x, y, w, h, amp, seed, step), n = b.length, out = [];
  for (let i = 0; i <= n + Math.round(n * 0.07); i++) { const p = b[i % n], u = i / n; out.push([p[0] + u * amp * 1.4, p[1] + u * amp * 0.9]); }
  return out;
}
function crayonEllipse(cx, cy, rx, ry, seed) {
  const r = rng(seed), ph = r() * TAU, out = [];
  for (let i = 0; i <= 52; i++) { const t = -2.2 + (i / 46) * TAU, k = 1 + 0.04 * Math.sin(t * 3 + ph) + (i / 52) * 0.05; out.push([cx + Math.cos(t) * rx * k, cy + Math.sin(t) * ry * k]); }
  return out;
}
const wave = (x0, x1, y, amp, n) => { const p = []; for (let i = 0; i <= 40; i++) { const u = i / 40; p.push([lerp(x0, x1, u), y + Math.sin(u * n * TAU) * amp]); } return p; };
// 낙서 한 개를 선 여러 개로. size 는 반지름쯤이다.
function doodle(type, cx, cy, size, seed) {
  const r = rng(seed), out = [], J = () => (r() - 0.5) * 0.07;
  const P = (pts) => out.push(pts.map(([x, y]) => [cx + (x + J()) * size, cy + (y + J()) * size]));
  const circ = (ox, oy, rad, n = 18, a0 = 0, turn = 1.1) => { const p = []; for (let i = 0; i <= n * turn; i++) { const a = a0 + (i / n) * TAU; p.push([ox + Math.cos(a) * rad, oy + Math.sin(a) * rad]); } return p; };
  if (type === 'star') { const p = []; for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, k = i % 2 ? 0.42 : 1; p.push([Math.cos(a) * k, Math.sin(a) * k]); } P(p); }
  else if (type === 'heart') { const p = []; for (let i = 0; i <= 36; i++) { const t = (i / 36) * TAU; p.push([(16 * Math.sin(t) ** 3) / 17, -(13 * Math.cos(t) - 5 * Math.cos(2 * t) - 2 * Math.cos(3 * t) - Math.cos(4 * t)) / 17 - 0.08]); } P(p); }
  else if (type === 'sun') { P(circ(0, 0, 0.45, 20, -1)); for (let i = 0; i < 8; i++) { const a = (i / 8) * TAU + 0.2; P([[Math.cos(a) * 0.64, Math.sin(a) * 0.64], [Math.cos(a) * 0.97, Math.sin(a) * 0.97]]); } }
  else if (type === 'flower') { for (let i = 0; i < 5; i++) { const a = (i / 5) * TAU - Math.PI / 2; P(circ(Math.cos(a) * 0.5, Math.sin(a) * 0.5, 0.3, 14, a + Math.PI, 1.02)); } P(circ(0, 0, 0.19, 12)); }
  else if (type === 'leaf') { const p = []; for (let i = 0; i <= 16; i++) { const t = i / 16; p.push([lerp(-0.85, 0.85, t), (t - 0.5) * 0.5 - Math.sin(Math.PI * t) * 0.42]); } for (let i = 16; i >= 0; i--) { const t = i / 16; p.push([lerp(-0.85, 0.85, t), (t - 0.5) * 0.5 + Math.sin(Math.PI * t) * 0.42]); } P(p); P([[-1.1, 0.4], [0.8, -0.2]]); }
  else if (type === 'snow') { for (let i = 0; i < 3; i++) { const a = (i / 3) * Math.PI + 0.3; P([[Math.cos(a), Math.sin(a)], [-Math.cos(a), -Math.sin(a)]]); } for (let i = 0; i < 6; i++) { const a = (i / 6) * TAU + 0.3, bx = Math.cos(a) * 0.6, by = Math.sin(a) * 0.6; P([[bx + Math.cos(a + 2.5) * 0.26, by + Math.sin(a + 2.5) * 0.26], [bx, by], [bx + Math.cos(a - 2.5) * 0.26, by + Math.sin(a - 2.5) * 0.26]]); } }
  else if (type === 'cloud') { const p = []; for (let i = 0; i <= 44; i++) { const t = (i / 40) * TAU, b = 1 + 0.2 * Math.max(0, Math.sin(t * 5 + 0.6)); p.push([Math.cos(t) * b, Math.sin(t) * 0.55 * b]); } P(p); }
  return out;
}

/* ---------- 수채화 ---------- */
const WASH = { spring: '236,140,165', summer: '104,176,228', autumn: '238,158,88', winter: '150,138,220', none: '112,196,176' };
const washOf = (m) => WASH[seasonOf(m)] || WASH.none;
// 물감 번짐: 가운데는 옅고 가장자리는 진하며, 가장자리에 물감 테가 남는다.
function wash(ctx, cx, cy, rx, ry, rgb, seed, s = 1, a = 1) {
  ctx.save(); ctx.globalCompositeOperation = 'multiply'; // 겹친 곳이 실제 물감처럼 섞이게
  const r = rng(seed + 5), base = blobPts(cx, cy, rx, ry, seed, 44, 0.13), g = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(rx, ry) * 1.12);
  g.addColorStop(0, `rgba(${rgb},${0.15 * a})`); g.addColorStop(0.72, `rgba(${rgb},${0.25 * a})`); g.addColorStop(1, `rgba(${rgb},${0.4 * a})`);
  smoothPath(ctx, base); ctx.fillStyle = g; ctx.fill();
  for (let i = 0; i < 2; i++) { const ox = (r() - 0.5) * rx * 0.5, oy = (r() - 0.5) * ry * 0.5; smoothPath(ctx, blobPts(cx + ox, cy + oy, rx * (0.42 + r() * 0.25), ry * (0.42 + r() * 0.25), seed + 11 + i, 36, 0.2)); ctx.fillStyle = `rgba(${rgb},${0.11 * a})`; ctx.fill(); }
  smoothPath(ctx, base); ctx.strokeStyle = `rgba(${rgb},${0.42 * a})`; ctx.lineWidth = 2.2 * s; ctx.stroke();
  ctx.restore();
}
// 둥근 물감 액자 속 작은 사진
function washPic(R, ctx, it, cx, cy, rad, seed, rgb, e) {
  const src = srcOf(it); if (!src || e <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(e * 1.4, 0, 1); const z = lerp(0.85, 1, e);
  wash(ctx, cx, cy, rad * 1.22 * z, rad * 1.16 * z, rgb, seed, R.s);
  smoothPath(ctx, blobPts(cx, cy, rad * z, rad * z, seed + 3, 36, 0.05)); ctx.clip(); cover(ctx, src, cx - rad, cy - rad, rad * 2, rad * 2);
  ctx.restore();
}

/* ---------- 맑은 하늘 ---------- */
function cloudSprite(R, v) {
  return sprite(R, 'cloud' + v, R.W * 0.26, R.W * 0.12, (x, w, h) => {
    const r = rng(77 + v * 13), n = 5 + v, puffs = [];
    for (let i = 0; i < n; i++) { const t = (i + 0.5) / n, bump = Math.sin(t * Math.PI); puffs.push([w * (0.13 + t * 0.74), h * (0.6 - bump * 0.2 + (r() - 0.5) * 0.06), h * (0.17 + bump * 0.17 + r() * 0.05)]); }
    x.fillStyle = '#cfe0f2'; for (const [px, py, pr] of puffs) { x.beginPath(); x.arc(px, py + pr * 0.14, pr, 0, TAU); x.fill(); }
    rr(x, w * 0.09, h * 0.52, w * 0.82, h * 0.3, h * 0.15); x.fill();
    const g = x.createLinearGradient(0, h * 0.2, 0, h * 0.85); g.addColorStop(0, '#ffffff'); g.addColorStop(1, '#eef5fc'); x.fillStyle = g;
    for (const [px, py, pr] of puffs) { x.beginPath(); x.arc(px, py, pr * 0.95, 0, TAU); x.fill(); }
    rr(x, w * 0.11, h * 0.48, w * 0.78, h * 0.28, h * 0.14); x.fill();
  });
}
// [모양, 처음 x(0~1), 높이(0~1), 크기, 빠르기(화면 너비/초), 진하기]
const CLOUDS = [[0, 0.04, 0.17, 0.9, 0.010, 0.96], [1, 0.45, 0.09, 0.62, 0.007, 0.88], [2, 0.74, 0.3, 0.78, 0.013, 0.92], [1, 0.24, 0.66, 0.5, 0.006, 0.62], [0, 0.9, 0.74, 0.56, 0.009, 0.66]];
function skyBg(R, ctx, g) {
  const { W, H } = R; ctx.drawImage(R.tex('sky'), 0, 0);
  for (const [v, x0, y, sc, sp, a] of CLOUDS) {
    const c = cloudSprite(R, v), w = c.width * sc, h = c.height * sc, span = W + w, x = (((x0 * span + g * sp * W) % span) + span) % span - w;
    ctx.globalAlpha = a; ctx.drawImage(c, x, H * y - h / 2, w, h);
  }
  ctx.globalAlpha = 1;
}
// 종이비행기(오른쪽을 보고 있음)
function plane(ctx, x, y, size, ang) {
  ctx.save(); ctx.translate(x, y); ctx.rotate(ang); ctx.scale(size, size); ctx.lineJoin = 'round';
  ctx.fillStyle = '#ffffff'; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(-0.9, -0.62); ctx.lineTo(-0.48, 0.04); ctx.closePath(); ctx.fill();
  ctx.fillStyle = '#c9dbef'; ctx.beginPath(); ctx.moveTo(1, 0); ctx.lineTo(-0.48, 0.04); ctx.lineTo(-0.74, 0.36); ctx.closePath(); ctx.fill();
  ctx.restore();
}
const bez = (p0, p1, p2, p3, t) => { const u = 1 - t; return [u * u * u * p0[0] + 3 * u * u * t * p1[0] + 3 * u * t * t * p2[0] + t * t * t * p3[0], u * u * u * p0[1] + 3 * u * u * t * p1[1] + 3 * u * t * t * p2[1] + t * t * t * p3[1]]; };

/* ---------- 코르크 게시판 ---------- */
const PINS = [['#ff9a9f', '#e5484d', '#9e2227'], ['#94bcff', '#3b7be0', '#1d4a96'], ['#8de0b4', '#26a46d', '#11673f'], ['#ffdc80', '#f2b01e', '#a87200'], ['#cdb3ff', '#8b5cf6', '#55309f']];
const MEMO = ['#fff09a', '#ffd2dc', '#c8f1dd', '#cfe5ff'];
function pin(R, ctx, x, y, P, rad, k = 1) {
  if (k <= 0) return; k = clamp(k, 0, 1);
  ctx.save(); ctx.globalAlpha *= clamp(k * 2, 0, 1); ctx.translate(x, y); const z = lerp(1.7, 1, easeOut(k)); ctx.scale(z, z);
  ctx.fillStyle = 'rgba(35,20,5,.35)'; ctx.beginPath(); ctx.ellipse(rad * 0.5, rad * 0.6, rad * 0.9, rad * 0.62, 0.6, 0, TAU); ctx.fill();
  const g = ctx.createRadialGradient(-rad * 0.35, -rad * 0.4, rad * 0.05, 0, 0, rad); g.addColorStop(0, P[0]); g.addColorStop(0.55, P[1]); g.addColorStop(1, P[2]);
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, rad, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(255,255,255,.62)'; ctx.beginPath(); ctx.ellipse(-rad * 0.32, -rad * 0.38, rad * 0.27, rad * 0.16, -0.6, 0, TAU); ctx.fill();
  ctx.restore();
}
function memo(R, ctx, x, y, size, rot, color, text, k) {
  if (!text || k <= 0) return; k = clamp(k, 0, 1);
  const h = size / 2;
  ctx.save(); ctx.translate(x, y); ctx.rotate(rot); ctx.globalAlpha *= clamp(k * 1.6, 0, 1); const z = lerp(0.8, 1, easeOut(k)); ctx.scale(z, z);
  ctx.shadowColor = 'rgba(40,22,5,.32)'; ctx.shadowBlur = 16 * R.s; ctx.shadowOffsetY = 7 * R.s;
  ctx.fillStyle = color; ctx.beginPath(); ctx.moveTo(-h, -h); ctx.lineTo(h, -h); ctx.lineTo(h, h - size * 0.1); ctx.quadraticCurveTo(h - size * 0.03, h - size * 0.02, h - size * 0.14, h); ctx.lineTo(-h, h); ctx.closePath(); ctx.fill(); ctx.shadowColor = 'transparent';
  ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(-h, -h, size, size * 0.17);
  ctx.fillStyle = '#4a3d31'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitFont(ctx, text, F.gaegu, 700, size * 0.25, size * 0.84); ctx.fillText(text, 0, size * 0.07);
  ctx.restore();
}
// 압정으로 꽂은 작은 사진
function pinnedPic(R, ctx, it, cx, cy, size, rotDeg, e, P) {
  const src = srcOf(it); if (!src || e <= 0) return;
  const ar = clamp(it.aspect || 1.3, 0.8, 1.35), ph = size, pw = size * ar, m = size * 0.06;
  ctx.save(); ctx.globalAlpha = clamp(e * 1.5, 0, 1); ctx.translate(cx, cy); ctx.rotate((rotDeg * Math.PI) / 180); const z = lerp(1.15, 1, e); ctx.scale(z, z);
  ctx.shadowColor = 'rgba(40,22,5,.4)'; ctx.shadowBlur = 18 * R.s; ctx.shadowOffsetY = 8 * R.s; ctx.fillStyle = '#fbfaf6'; ctx.fillRect(-pw / 2 - m, -ph / 2 - m, pw + 2 * m, ph + 2 * m); ctx.shadowColor = 'transparent';
  cover(ctx, src, -pw / 2, -ph / 2, pw, ph);
  pin(R, ctx, 0, -ph / 2 - m * 0.2, P, size * 0.08, (e - 0.35) / 0.65);
  ctx.restore();
}

/* ---------- 학급 신문 ---------- */
const INK = '#161616', RED = '#b3261e';
// 신문 머리: 왼쪽 신문 이름, 오른쪽 날짜, 아래 두 줄
function newsHead(R, ctx, left, right, y) {
  const { W, H } = R, m = W * 0.05; ctx.fillStyle = INK; ctx.textBaseline = 'middle';
  ctx.textAlign = 'left'; fitFont(ctx, left, F.black, 400, H * 0.036, W * 0.55); ctx.fillText(left, m, y);
  ctx.textAlign = 'right'; ctx.font = `400 ${Math.round(H * 0.027)}px ${F.batang}`; ctx.fillText(right, W - m, y);
  ctx.fillRect(m, y + H * 0.032, W - 2 * m, 3 * R.s); ctx.fillRect(m, y + H * 0.032 + 6 * R.s, W - 2 * m, 1.2 * R.s);
}
// 기사 글줄(회색 낱말 막대). k 만큼 위에서부터 찍혀 나온다.
function lines(R, ctx, x, y, w, h, seed, k = 1) {
  const r = rng(seed), H = R.H, lh = H * 0.027, bh = H * 0.0092, total = Math.floor(h / lh), show = Math.ceil(total * clamp(k, 0, 1));
  let para = 2 + Math.floor(r() * 4), yy = y;
  ctx.fillStyle = 'rgba(50,45,35,.4)';
  for (let n = 0; n < total; n++, yy += lh) {
    let lw = w; if (--para <= 0) { lw = w * (0.25 + r() * 0.5); para = 3 + Math.floor(r() * 4); }
    let xx = x; while (xx < x + lw - 2) { const ww = Math.min(x + lw - xx, H * (0.016 + r() * 0.048)); if (n < show) ctx.fillRect(xx, yy, ww, bh); xx += ww + bh * 0.8; }
  }
}
function columns(R, ctx, x, y, w, h, n, seed, k = 1) {
  const gap = R.W * 0.018, cw = (w - gap * (n - 1)) / n;
  for (let i = 0; i < n; i++) {
    lines(R, ctx, x + i * (cw + gap), y, cw, h, seed + i, k);
    if (i) { ctx.fillStyle = 'rgba(30,28,22,.28)'; ctx.fillRect(x + i * (cw + gap) - gap / 2, y, Math.max(1, R.s), h * clamp(k * 1.5, 0, 1)); }
  }
}
// 신문 1면(오프닝)
function newsFront(R, ctx) {
  const { W, H } = R, m = W * 0.05;
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK;
  fitFont(ctx, S.opt.title, F.black, 400, H * 0.135, W * 0.86); ctx.fillText(S.opt.title, W / 2, H * 0.15);
  ctx.fillRect(m, H * 0.245, W - 2 * m, 3 * R.s); ctx.fillRect(m, H * 0.245 + 6 * R.s, W - 2 * m, 1.2 * R.s);
  ctx.font = `400 ${Math.round(H * 0.03)}px ${F.batang}`; ctx.textAlign = 'left'; ctx.fillText(S.opt.sub, m, H * 0.287); ctx.textAlign = 'right'; ctx.fillText('제1호', W - m, H * 0.287);
  ctx.fillRect(m, H * 0.318, W - 2 * m, 1.2 * R.s);
  const first = R.plan && R.plan.segs.find((x) => x.item), src = first && bigSrc(R, first.item), px = m, py = H * 0.35, pw = W * 0.52, ph = H * 0.58;
  if (src) cover(ctx, src, px, py, pw, ph); else { ctx.fillStyle = '#cfc8b8'; ctx.fillRect(px, py, pw, ph); }
  ctx.strokeStyle = INK; ctx.lineWidth = 1.5 * R.s; ctx.strokeRect(px, py, pw, ph);
  const tx = px + pw + W * 0.03, tw = W - m - tx;
  ctx.textAlign = 'left'; ctx.fillStyle = INK; fitFont(ctx, '한 장에 담았어요', F.black, 400, H * 0.064, tw); ctx.fillText('함께한 1년을', tx, H * 0.39); ctx.fillText('한 장에 담았어요', tx, H * 0.47);
  ctx.fillStyle = RED; ctx.fillRect(tx, H * 0.52, tw * 0.22, 4 * R.s);
  columns(R, ctx, tx, H * 0.555, tw, H * 0.375, 2, 71, 1);
}

/* ---------- 팝 색종이 ---------- */
// [바탕, 땡땡이, 스티커]
const POP = [['#ffd23f', 'rgba(255,255,255,.5)', '#ff4d6d'], ['#ff8fc0', 'rgba(255,255,255,.42)', '#ffd23f'], ['#55c8f0', 'rgba(255,255,255,.4)', '#ffd23f'], ['#7fd67a', 'rgba(255,255,255,.42)', '#ff5d8f'], ['#b996f2', 'rgba(255,255,255,.4)', '#ffd23f'], ['#ffa24c', 'rgba(255,255,255,.45)', '#3a86ff']];
const CONF = ['#ff4d6d', '#ffd23f', '#3a86ff', '#2ec4b6', '#ff9f1c', '#9b5de5', '#ffffff'];
function popBg(R, ctx, P, g) {
  const { W, H } = R, d = Math.max(8, Math.round(H * 0.075));
  const t = sprite(R, 'dots' + P[1], d, d, (x, w) => { x.fillStyle = P[1]; for (const [px, py] of [[0.25, 0.25], [0.75, 0.75]]) { x.beginPath(); x.arc(px * w, py * w, w * 0.14, 0, TAU); x.fill(); } });
  ctx.fillStyle = P[0]; ctx.fillRect(0, 0, W, H);
  const off = (g * H * 0.03) % t.width; ctx.save(); ctx.translate(off, off * 0.5); ctx.fillStyle = ctx.createPattern(t, 'repeat'); ctx.fillRect(-t.width, -t.width, W + 2 * t.width, H + 2 * t.width); ctx.restore();
}
function burstPath(ctx, r, n, inner, seed) {
  const q = rng(seed); ctx.beginPath();
  for (let i = 0; i < n * 2; i++) { const a = (i / (n * 2)) * TAU - Math.PI / 2, k = i % 2 ? inner * (0.92 + q() * 0.14) : 0.94 + q() * 0.12; if (i) ctx.lineTo(Math.cos(a) * r * k, Math.sin(a) * r * k); else ctx.moveTo(Math.cos(a) * r * k, Math.sin(a) * r * k); }
  ctx.closePath();
}
// 색종이 조각 하나(검은 테두리)
function popShape(ctx, type, size, color, lw) {
  ctx.fillStyle = color; ctx.strokeStyle = '#1b1b1b'; ctx.lineWidth = lw; ctx.lineJoin = 'round'; ctx.lineCap = 'round'; ctx.beginPath();
  if (type === 0) { ctx.arc(0, 0, size, 0, TAU); ctx.fill(); ctx.stroke(); }
  else if (type === 1) { ctx.moveTo(0, -size); ctx.lineTo(size * 0.95, size * 0.75); ctx.lineTo(-size * 0.95, size * 0.75); ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (type === 2) { for (let i = 0; i <= 10; i++) { const a = -Math.PI / 2 + (i / 10) * TAU, k = i % 2 ? 0.45 : 1; ctx.lineTo(Math.cos(a) * size * k, Math.sin(a) * size * k); } ctx.closePath(); ctx.fill(); ctx.stroke(); }
  else if (type === 3) { ctx.lineWidth = size * 0.42; ctx.strokeStyle = color; for (let i = 0; i <= 16; i++) { const u = i / 16; ctx.lineTo(lerp(-size * 1.2, size * 1.2, u), Math.sin(u * TAU * 1.5) * size * 0.35); } ctx.save(); ctx.lineWidth = size * 0.42 + lw * 2; ctx.strokeStyle = '#1b1b1b'; ctx.stroke(); ctx.restore(); ctx.stroke(); }
  else if (type === 4) { ctx.arc(0, 0, size * 0.8, 0, TAU); ctx.lineWidth = size * 0.4 + lw * 2; ctx.strokeStyle = '#1b1b1b'; ctx.stroke(); ctx.lineWidth = size * 0.4; ctx.strokeStyle = color; ctx.stroke(); }
  else { const a = size * 0.34; ctx.moveTo(-a, -size); ctx.lineTo(a, -size); ctx.lineTo(a, -a); ctx.lineTo(size, -a); ctx.lineTo(size, a); ctx.lineTo(a, a); ctx.lineTo(a, size); ctx.lineTo(-a, size); ctx.lineTo(-a, a); ctx.lineTo(-size, a); ctx.lineTo(-size, -a); ctx.lineTo(-a, -a); ctx.closePath(); ctx.fill(); ctx.stroke(); }
}
// 가운데 칸(hole)을 피해 색종이 조각을 흩뿌린다.
function confetti(R, ctx, seed, g, lt, n, hole, bg) {
  const { W, H } = R, r = rng(seed);
  for (let i = 0; i < n; i++) {
    let x = 0, y = 0;
    for (let k = 0; k < 12; k++) { x = W * (0.05 + r() * 0.9); y = H * (0.07 + r() * 0.86); if (!hole || Math.abs(x - hole[0]) > hole[2] || Math.abs(y - hole[1]) > hole[3]) break; }
    const type = Math.floor(r() * 6), sz = H * (0.022 + r() * 0.022), spin = (r() - 0.5) * 1.6, ph = r() * TAU;
    let col = CONF[Math.floor(r() * CONF.length)]; if (col === bg) col = CONF[(CONF.indexOf(col) + 2) % CONF.length];
    const e = backOut((lt - 0.1 - i * 0.05) / 0.45); if (e <= 0) continue;
    ctx.save(); ctx.translate(x, y + Math.sin(g * 1.6 + ph) * H * 0.008); ctx.rotate(ph + g * spin); ctx.scale(e, e); popShape(ctx, type, sz, col, Math.max(1, H * 0.0045)); ctx.restore();
  }
}
// 굵은 글씨: 검은 그림자, 검은 테두리, 흰 속(글자마다 튀어나오며)
function popTitle(R, ctx, text, cx, cy, size, t0, lt) {
  const { H } = R; ctx.save(); ctx.font = `400 ${Math.round(size)}px ${F.black}`; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.lineJoin = 'round';
  const ch = [...text], ws = ch.map((c) => ctx.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0), sh = size * 0.07; let x = cx - tw / 2;
  ch.forEach((c, i) => {
    const k = backOut((lt - t0 - i * 0.055) / 0.42);
    if (k > 0 && c.trim()) {
      ctx.save(); ctx.translate(x + ws[i] / 2, cy); ctx.scale(k, k); ctx.rotate(((hash(c + i) % 7) - 3) * 0.015);
      ctx.fillStyle = '#1b1b1b'; ctx.fillText(c, -ws[i] / 2 + sh, sh * 1.1);
      ctx.lineWidth = Math.max(2, size * 0.12); ctx.strokeStyle = '#1b1b1b'; ctx.strokeText(c, -ws[i] / 2, 0);
      ctx.fillStyle = '#ffffff'; ctx.fillText(c, -ws[i] / 2, 0); ctx.restore();
    }
    x += ws[i];
  });
  ctx.restore();
  return tw;
}

/* ---------- 별빛 밤하늘 ---------- */
function glowStar(R) {
  return sprite(R, 'gstar', R.H * 0.06, R.H * 0.06, (x, w) => {
    const c = w / 2, g = x.createRadialGradient(c, c, 0, c, c, c);
    g.addColorStop(0, 'rgba(255,255,255,1)'); g.addColorStop(0.07, 'rgba(255,250,235,.9)'); g.addColorStop(0.22, 'rgba(200,215,255,.28)'); g.addColorStop(1, 'rgba(200,215,255,0)');
    x.fillStyle = g; x.fillRect(0, 0, w, w); x.fillStyle = 'rgba(255,255,255,.7)'; x.translate(c, c); star4(x, c * 0.85);
  });
}
const TWINKLE = (() => { const r = rng(4242), a = []; for (let i = 0; i < 26; i++) a.push([r(), r() * 0.8, 0.35 + r() * 0.75, r() * TAU, 0.6 + r() * 1.6]); return a; })();
function starBg(R, ctx, g) {
  const { W, H } = R, sp = glowStar(R); ctx.drawImage(R.tex('star'), 0, 0);
  ctx.save();
  for (const [x, y, sz, ph, v] of TWINKLE) { const a = (0.5 + 0.5 * Math.sin(g * v + ph)) ** 2, d = sp.width * sz * (0.7 + 0.3 * a); ctx.globalAlpha = 0.2 + 0.8 * a; ctx.drawImage(sp, x * W - d / 2, y * H - d / 2, d, d); }
  ctx.restore();
}
// 별똥별: t 0→1 동안 (x0,y0)에서 (x1,y1)로
function shoot(R, ctx, t, x0, y0, x1, y1) {
  if (t <= 0 || t >= 1) return;
  const e = easeOut(t), hx = lerp(x0, x1, e), hy = lerp(y0, y1, e), tx = lerp(x0, x1, Math.max(0, e - 0.2)), ty = lerp(y0, y1, Math.max(0, e - 0.2)), a = Math.sin(Math.PI * t);
  const g = ctx.createLinearGradient(tx, ty, hx, hy); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, `rgba(255,250,235,${a})`);
  ctx.save(); ctx.strokeStyle = g; ctx.lineWidth = 3 * R.s; ctx.lineCap = 'round'; ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(hx, hy); ctx.stroke();
  const sp = glowStar(R), d = sp.width * 0.8; ctx.globalAlpha = a; ctx.drawImage(sp, hx - d / 2, hy - d / 2, d, d); ctx.restore();
}
function moon(ctx, x, y, rad, k) {
  if (k <= 0) return;
  ctx.save(); ctx.globalAlpha = clamp(k, 0, 1);
  const g = ctx.createRadialGradient(x, y, rad * 0.9, x, y, rad * 2.3); g.addColorStop(0, 'rgba(255,236,180,.34)'); g.addColorStop(1, 'rgba(255,236,180,0)'); ctx.fillStyle = g; ctx.fillRect(x - rad * 2.3, y - rad * 2.3, rad * 4.6, rad * 4.6);
  const b = ctx.createRadialGradient(x - rad * 0.3, y - rad * 0.35, rad * 0.1, x, y, rad); b.addColorStop(0, '#fffbe8'); b.addColorStop(1, '#f1dea0'); ctx.fillStyle = b; ctx.beginPath(); ctx.arc(x, y, rad, 0, TAU); ctx.fill();
  ctx.fillStyle = 'rgba(190,165,100,.16)'; for (const [cx, cy, cr] of [[-0.42, 0.3, 0.15], [0.36, -0.36, 0.12], [0.46, 0.4, 0.09], [-0.2, -0.55, 0.07]]) { ctx.beginPath(); ctx.arc(x + cx * rad, y + cy * rad, cr * rad, 0, TAU); ctx.fill(); }
  ctx.restore();
}
function glowText(R, ctx, text, x, y, color, glow, k) {
  if (!text || k <= 0) return;
  ctx.save(); ctx.globalAlpha *= clamp(k, 0, 1); ctx.shadowColor = glow; ctx.shadowBlur = 26 * R.s; ctx.fillStyle = color; ctx.fillText(text, x, y); ctx.restore();
}

/* ---------- 배경(렌더러마다 한 번 그려 둔다) ---------- */
export const TEX = {
  // 흰 도화지 + 위쪽 스프링
  sketch(x, W, H, s, r) {
    x.fillStyle = '#fbfaf6'; x.fillRect(0, 0, W, H);
    const g = x.createRadialGradient(W / 2, H / 2, H * 0.3, W / 2, H / 2, W * 0.75); g.addColorStop(0, 'rgba(255,255,255,0)'); g.addColorStop(1, 'rgba(214,204,182,.32)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    grain(x, W, H, s, r, 9000, 'rgba(120,108,85,.05)', 'rgba(255,255,255,.55)');
    const y = H * 0.052, gap = W / 22, ring = (cx, dx, dy, col, lw) => { x.strokeStyle = col; x.lineWidth = lw; x.lineCap = 'round'; x.beginPath(); x.moveTo(cx + dx, y + dy); x.bezierCurveTo(cx - W * 0.013 + dx, y - H * 0.012 + dy, cx - W * 0.012 + dx, -H * 0.032 + dy, cx - W * 0.002 + dx, -H * 0.022 + dy); x.stroke(); };
    for (let cx = gap * 0.7; cx < W - gap * 0.2; cx += gap) {
      x.fillStyle = 'rgba(70,62,50,.5)'; x.beginPath(); x.ellipse(cx, y, W * 0.0044, H * 0.0078, 0, 0, TAU); x.fill();
      ring(cx, 2.5 * s, 3.5 * s, 'rgba(0,0,0,.13)', H * 0.011); ring(cx, 0, 0, '#727780', H * 0.0105); ring(cx, -1.2 * s, -1 * s, 'rgba(255,255,255,.75)', H * 0.0034);
    }
  },
  // 수채화 종이 + 가장자리 물감 번짐
  water(x, W, H, s, r) {
    x.fillStyle = '#fdfbf7'; x.fillRect(0, 0, W, H);
    grain(x, W, H, s, r, 8000, 'rgba(120,108,92,.045)', 'rgba(255,255,255,.6)');
    for (const [px, py, k, sx, sy] of [[0.03, 0.08, 'spring', 0.17, 0.24], [0.97, 0.06, 'summer', 0.16, 0.22], [0.02, 0.93, 'none', 0.15, 0.25], [0.98, 0.92, 'winter', 0.17, 0.24], [0.52, -0.05, 'autumn', 0.12, 0.1], [0.46, 1.05, 'spring', 0.12, 0.09]]) {
      wash(x, px * W, py * H, W * sx, H * sy, WASH[k], hash(k + px), s, 1.15);
    }
    const tints = Object.values(WASH);
    for (let i = 0; i < 70; i++) { const px = r() < 0.5 ? r() * W * 0.2 : W - r() * W * 0.2, py = r() * H, d = (1.5 + r() * r() * 7) * s; x.fillStyle = `rgba(${tints[i % tints.length]},${0.22 + r() * 0.3})`; x.beginPath(); x.arc(px, py, d, 0, TAU); x.fill(); }
  },
  // 파란 하늘 + 해 + 먼 구름
  sky(x, W, H, s, r) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#3d94de'); g.addColorStop(0.55, '#84c4f2'); g.addColorStop(1, '#d6eefc'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const sx = W * 0.87, sy = H * 0.1, sg = x.createRadialGradient(sx, sy, 0, sx, sy, H * 0.62);
    sg.addColorStop(0, 'rgba(255,255,242,.95)'); sg.addColorStop(0.1, 'rgba(255,251,225,.6)'); sg.addColorStop(0.38, 'rgba(255,246,212,.14)'); sg.addColorStop(1, 'rgba(255,246,212,0)'); x.fillStyle = sg; x.fillRect(0, 0, W, H);
    for (let i = 0; i < 10; i++) { const cx = r() * W, cy = H * (0.78 + r() * 0.26), rx = W * (0.1 + r() * 0.14), ry = H * (0.04 + r() * 0.05), gg = x.createRadialGradient(cx, cy, 0, cx, cy, rx); gg.addColorStop(0, 'rgba(255,255,255,.5)'); gg.addColorStop(1, 'rgba(255,255,255,0)'); x.fillStyle = gg; x.save(); x.translate(cx, cy); x.scale(1, ry / rx); x.beginPath(); x.arc(0, 0, rx, 0, TAU); x.restore(); x.fill(); }
  },
  // 코르크 판 + 나무 테
  cork(x, W, H, s, r) {
    const g = x.createLinearGradient(0, 0, W, H); g.addColorStop(0, '#cb9c64'); g.addColorStop(1, '#b8854f'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const n = Math.round(15000 * area(W, H));
    for (let i = 0; i < n; i++) { const t = r(); x.fillStyle = t < 0.45 ? 'rgba(112,72,32,.28)' : t < 0.82 ? 'rgba(232,194,146,.3)' : 'rgba(78,46,16,.32)'; const d = (1 + r() * 2.6) * s; x.beginPath(); x.ellipse(r() * W, r() * H, d, d * (0.55 + r() * 0.5), r() * Math.PI, 0, TAU); x.fill(); }
    const f = H * 0.036;
    x.fillStyle = '#d9b27a'; x.fillRect(0, 0, W, f); x.fillRect(0, H - f, W, f); x.fillRect(0, 0, f, H); x.fillRect(W - f, 0, f, H);
    x.lineCap = 'butt'; for (let i = 0; i < 70; i++) { x.strokeStyle = 'rgba(120,80,35,.22)'; x.lineWidth = 1.1 * s; const yy = r() * f, xx = r() * f; x.beginPath(); x.moveTo(0, yy); x.lineTo(W, yy + (r() - 0.5) * 4 * s); x.moveTo(0, H - f + yy); x.lineTo(W, H - f + yy + (r() - 0.5) * 4 * s); x.moveTo(xx, 0); x.lineTo(xx + (r() - 0.5) * 4 * s, H); x.moveTo(W - f + xx, 0); x.lineTo(W - f + xx + (r() - 0.5) * 4 * s, H); x.stroke(); }
    x.fillStyle = 'rgba(60,35,10,.28)'; x.fillRect(f, f, W - 2 * f, 4 * s); x.fillRect(f, f, 4 * s, H - 2 * f);
    x.fillStyle = 'rgba(255,240,210,.35)'; x.fillRect(f, H - f - 2 * s, W - 2 * f, 2 * s); x.fillRect(W - f - 2 * s, f, 2 * s, H - 2 * f);
  },
  // 신문 종이
  news(x, W, H, s, r) {
    x.fillStyle = '#f3efe4'; x.fillRect(0, 0, W, H);
    grain(x, W, H, s, r, 8000, 'rgba(90,80,60,.05)', 'rgba(255,255,255,.4)');
    const g = x.createRadialGradient(W / 2, H / 2, H * 0.35, W / 2, H / 2, W * 0.72); g.addColorStop(0, 'rgba(0,0,0,0)'); g.addColorStop(1, 'rgba(150,125,80,.2)'); x.fillStyle = g; x.fillRect(0, 0, W, H);
  },
  // 밤하늘 + 은하수 + 별 + 언덕 위 학교
  star(x, W, H, s, r) {
    const g = x.createLinearGradient(0, 0, 0, H); g.addColorStop(0, '#070f2b'); g.addColorStop(0.55, '#142253'); g.addColorStop(1, '#2b2a68'); x.fillStyle = g; x.fillRect(0, 0, W, H);
    const hg = x.createRadialGradient(W * 0.5, H * 1.1, 0, W * 0.5, H * 1.1, W * 0.65); hg.addColorStop(0, 'rgba(255,140,190,.3)'); hg.addColorStop(1, 'rgba(255,140,190,0)'); x.fillStyle = hg; x.fillRect(0, 0, W, H);
    x.save(); x.translate(W * 0.5, H * 0.38); x.rotate(-0.38);
    const mg = x.createLinearGradient(0, -H * 0.2, 0, H * 0.2); mg.addColorStop(0, 'rgba(160,175,255,0)'); mg.addColorStop(0.5, 'rgba(170,185,255,.1)'); mg.addColorStop(1, 'rgba(160,175,255,0)'); x.fillStyle = mg; x.fillRect(-W, -H * 0.2, W * 2, H * 0.4);
    const n1 = Math.round(1600 * area(W, H)); for (let i = 0; i < n1; i++) { const px = (r() - 0.5) * W * 1.9, py = (r() + r() + r() - 1.5) * H * 0.13, d = (0.5 + r() * 0.9) * s; x.fillStyle = `rgba(225,232,255,${0.12 + r() * 0.35})`; x.fillRect(px, py, d, d); }
    x.restore();
    const n2 = Math.round(700 * area(W, H));
    for (let i = 0; i < n2; i++) { const px = r() * W, py = r() * H * 0.86, d = (0.5 + r() * r() * 1.7) * s, c = r(); x.fillStyle = c < 0.15 ? `rgba(255,236,200,${0.4 + r() * 0.5})` : c < 0.3 ? `rgba(200,215,255,${0.4 + r() * 0.5})` : `rgba(255,255,255,${0.3 + r() * 0.6})`; x.beginPath(); x.arc(px, py, d, 0, TAU); x.fill(); }
    const hill = (y0, amp, col, ph) => { x.fillStyle = col; x.beginPath(); x.moveTo(0, H); for (let i = 0; i <= 48; i++) { const u = i / 48; x.lineTo(u * W, y0 - Math.sin(u * Math.PI * 1.3 + ph) * amp - Math.sin(u * Math.PI * 3.1 + ph * 2) * amp * 0.3); } x.lineTo(W, H); x.closePath(); x.fill(); };
    hill(H * 0.9, H * 0.04, '#111b44', 0.4);
    const bx = W * 0.76, by = H * 0.875, bw = W * 0.1, bh = H * 0.05;
    x.fillStyle = '#0c1438'; x.fillRect(bx, by - bh, bw, bh + H * 0.06); x.fillRect(bx + bw * 0.41, by - bh - H * 0.03, bw * 0.18, H * 0.03);
    x.beginPath(); x.moveTo(bx + bw * 0.37, by - bh - H * 0.03); x.lineTo(bx + bw * 0.5, by - bh - H * 0.055); x.lineTo(bx + bw * 0.63, by - bh - H * 0.03); x.closePath(); x.fill();
    x.fillStyle = 'rgba(255,222,150,.85)'; x.beginPath(); x.arc(bx + bw * 0.5, by - bh - H * 0.015, H * 0.007, 0, TAU); x.fill();
    for (let row = 0; row < 2; row++) for (let c = 0; c < 7; c++) { if (r() < 0.45) continue; x.fillStyle = `rgba(255,214,130,${0.55 + r() * 0.35})`; x.fillRect(bx + bw * (0.06 + c * 0.13), by - bh + H * (0.012 + row * 0.02), bw * 0.07, H * 0.01); }
    hill(H * 0.955, H * 0.028, '#080d29', 2.2);
  },
};

/* ---------- 사진 장면(프레임) ---------- */
export const MORE_FRAME = {
  // 도화지에 붙인 사진, 크레파스 테두리, 모서리 낙서
  sketch(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, r = rng(s.seed + 3); ctx.drawImage(R.tex('sketch'), 0, 0);
    const [w, h] = boxOf(it, W * 0.6, H * 0.57), cx = W / 2, cy = H * 0.5, k = kOf(s, lt), enter = easeOut(lt / 0.6), ink = CRAYON_INK[s.seed % CRAYON_INK.length], pad = H * 0.024;
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((((r() - 0.5) * 3 + (k.r || 0) * 0.4) * Math.PI) / 180); const z = lerp(1.04, 1, enter); ctx.scale(z, z);
    ctx.shadowColor = 'rgba(60,50,30,.22)'; ctx.shadowBlur = 16 * R.s; ctx.shadowOffsetY = 6 * R.s; ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2, -h / 2, w, h); ctx.shadowColor = 'transparent';
    photo(ctx, s, lt, src, -w / 2, -h / 2, w, h);
    crayon(R, ctx, [crayonRect(-w / 2 - pad, -h / 2 - pad, w + pad * 2, h + pad * 2, H * 0.004, s.seed, H * 0.02)], ink, H * 0.011, easeOut((lt - 0.15) / 0.9));
    ctx.restore();
    const sea = SEASON_DOODLE[seasonOf(s.month)] || 'star', other = r() < 0.5 ? 'star' : 'heart', flip = r() < 0.5 ? 1 : -1, ox = w / 2 + pad + H * 0.03, oy = h / 2 + pad + H * 0.015;
    crayon(R, ctx, doodle(sea, cx - flip * ox, cy - oy, H * 0.07, s.seed), seasonInk(s.month, s.seed % 2, s.seed), H * 0.009, easeOut((lt - 0.45) / 0.8));
    crayon(R, ctx, doodle(other, cx + flip * ox, cy + oy, H * 0.055, s.seed + 1), CRAYON[(s.seed + 5) % CRAYON.length], H * 0.009, easeOut((lt - 0.7) / 0.7));
    const cap = capText(it, 'kor');
    if (cap) { ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.6); ctx.font = `700 ${Math.round(H * 0.06)}px ${F.gaegu}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = crayonPat(R, ctx, ink); ctx.fillText(cap, cx, cy + h / 2 + pad + H * 0.062); ctx.restore(); }
    if (stampOn()) stamp(R, ctx, it, W * 0.955, H * 0.93);
  },
  // 물감 번짐 위에 붓 자국 가장자리로 그린 사진
  water(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item; ctx.drawImage(R.tex('water'), 0, 0);
    const [w, h] = boxOf(it, W * 0.6, H * 0.6), cx = W / 2, cy = H * 0.47, e = easeOut(lt / 0.9), z = lerp(0.92, 1, e);
    ctx.save(); ctx.globalAlpha = e; wash(ctx, cx, cy, w * 0.62 * z, h * 0.64 * z, washOf(s.month), s.seed, R.s); ctx.restore();
    ctx.save(); ctx.globalAlpha = clamp(lt / 0.5, 0, 1); smoothPath(ctx, roughRect(cx - w / 2, cy - h / 2, w, h, H * 0.006, s.seed, H * 0.02)); ctx.clip();
    photo(ctx, s, lt, src, cx - w / 2 - H * 0.01, cy - h / 2 - H * 0.01, w + H * 0.02, h + H * 0.02); ctx.restore();
    const cap = capText(it, 'kor');
    if (cap) { ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.8); ctx.font = `400 ${Math.round(H * 0.046)}px ${F.dodum}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#5b6880'; ctx.fillText(cap, cx, cy + h / 2 + H * 0.075); ctx.restore(); }
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - W * 0.012, cy + h / 2 - H * 0.025);
  },
  // 하늘에 떠 있는 흰 테두리 사진, 날짜 이름표, 앞을 지나는 구름
  sky(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, g = gtime(s, lt); skyBg(R, ctx, g);
    const [w, h] = boxOf(it, W * 0.62, H * 0.6), b = H * 0.014, e = easeOut(lt / 0.8), cx = W / 2, cy = H * 0.46 + lerp(H * 0.05, 0, e) + Math.sin(g * 1.3 + (s.seed % 7)) * H * 0.006;
    ctx.save(); ctx.globalAlpha = clamp(e * 1.5, 0, 1); ctx.translate(cx, cy); ctx.rotate(Math.sin(g * 0.7 + (s.seed % 5)) * 0.008);
    ctx.shadowColor = 'rgba(25,80,140,.35)'; ctx.shadowBlur = 40 * R.s; ctx.shadowOffsetY = 18 * R.s; ctx.fillStyle = '#fff'; rr(ctx, -w / 2 - b, -h / 2 - b, w + b * 2, h + b * 2, H * 0.022); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, H * 0.012); ctx.clip(); photo(ctx, s, lt, src, -w / 2, -h / 2, w, h); ctx.restore();
    ctx.restore();
    pill(ctx, capText(it, 'kor'), cx, cy + h / 2 + b + H * 0.06, F.dodum, H * 0.036, 'rgba(255,255,255,.92)', '#2a64a8', easeOut((lt - 0.45) / 0.6));
    const c = cloudSprite(R, 2), fw = W * 0.2, fh = (fw * c.height) / c.width;
    ctx.save(); ctx.globalAlpha = 0.96 * clamp(e * 1.4, 0, 1); ctx.drawImage(c, cx - w / 2 - fw * 0.62 + Math.sin(g * 0.35) * W * 0.012, cy + h / 2 - fh * 0.5, fw, fh); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - W * 0.012, cy + h / 2 - H * 0.025);
  },
  // 코르크 판에 압정으로 꽂은 인화 사진과 날짜 메모지
  cork(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, r = rng(s.seed + 4); ctx.drawImage(R.tex('cork'), 0, 0);
    const [pw, ph] = boxOf(it, W * 0.5, H * 0.58, 0.75, 1.5), m = H * 0.018, cw = pw + 2 * m, chh = ph + 2 * m, e = easeOut(lt / 0.55), cx = W * 0.48, cy = H * 0.5 + lerp(-H * 0.03, 0, e);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate((r() - 0.5) * 0.07); const z = lerp(1.05, 1, e); ctx.scale(z, z);
    ctx.shadowColor = 'rgba(40,22,5,.45)'; ctx.shadowBlur = lerp(36, 18, e) * R.s; ctx.shadowOffsetY = lerp(18, 8, e) * R.s; ctx.fillStyle = '#fbfaf6'; ctx.fillRect(-cw / 2, -chh / 2, cw, chh); ctx.shadowColor = 'transparent';
    photo(ctx, s, lt, src, -pw / 2, -ph / 2, pw, ph);
    pin(R, ctx, 0, -chh / 2 + m * 0.55, PINS[s.seed % PINS.length], H * 0.022, (lt - 0.25) / 0.35);
    ctx.restore();
    const ms = H * 0.19;
    memo(R, ctx, cx + cw / 2 + ms * 0.2, cy + chh / 2 - ms * 0.2, ms, 0.06 + (r() - 0.5) * 0.08, MEMO[s.seed % MEMO.length], capText(it, 'kor'), easeOut((lt - 0.55) / 0.45));
    if (stampOn()) stamp(R, ctx, it, cx - cw / 2 + pw * 0.98 + m, cy + chh / 2 - H * 0.03);
  },
  // 신문 지면: 머리, 머리기사(챕터 제목), 사진, 사진 설명, 옆 기사
  news(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, m = W * 0.05; ctx.drawImage(R.tex('news'), 0, 0);
    newsHead(R, ctx, S.opt.title, capText(it, 'dot') || `${s.month}월`, H * 0.065);
    const head = chapSub(it.gkey); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; fitFont(ctx, head, F.black, 400, H * 0.085, W * 0.9); ctx.fillText(head, m, H * 0.175);
    const ph = H * 0.6, pw = Math.min(W * 0.58, ph * clamp(it.aspect || 1.5, 0.7, 1.75)), py = H * 0.235;
    ctx.save(); ctx.beginPath(); ctx.rect(m, py, pw, ph); ctx.clip(); photo(ctx, s, lt, src, m, py, pw, ph); ctx.restore();
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5 * R.s; ctx.strokeRect(m, py, pw, ph);
    ctx.font = `400 ${Math.round(H * 0.027)}px ${F.batang}`; ctx.fillStyle = '#2b2b2b'; ctx.fillText(`▲ ${capText(it, 'kor') || s.month + '월'} 우리 반의 한 장면`, m, py + ph + H * 0.036);
    const tx = m + pw + W * 0.028, tw = W - m - tx, k = easeOut((lt - 0.1) / 1.2);
    if (tw > W * 0.12) {
      ctx.fillStyle = INK; fitFont(ctx, `${s.month}월 이야기`, F.black, 400, H * 0.04, tw); ctx.fillText(`${s.month}월 이야기`, tx, py + H * 0.022);
      ctx.fillStyle = RED; ctx.fillRect(tx, py + H * 0.05, tw * 0.25, 3 * R.s);
      columns(R, ctx, tx, py + H * 0.075, tw, ph - H * 0.075, tw > W * 0.55 ? 3 : tw > W * 0.26 ? 2 : 1, s.seed, k);
    }
    if (stampOn()) stamp(R, ctx, it, m + pw - W * 0.012, py + ph - H * 0.025);
  },
  // 땡땡이 색종이 위, 굵은 테두리 사진과 날짜 스티커
  pop(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, g = gtime(s, lt), P = POP[(s.i || 0) % POP.length], r = rng(s.seed + 9); popBg(R, ctx, P, g);
    const [w, h] = boxOf(it, W * 0.56, H * 0.58), b = H * 0.02, rot = (r() - 0.5) * 0.09, cx = W / 2, cy = H * 0.5;
    confetti(R, ctx, s.seed, g, lt, 8, [cx, cy, w / 2 + H * 0.08, h / 2 + H * 0.08], P[0]);
    const e = backOut(lt / 0.55), z = lerp(0.7, 1, e);
    ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(z, z); ctx.globalAlpha = clamp(lt / 0.2, 0, 1);
    ctx.fillStyle = '#1b1b1b'; ctx.fillRect(-w / 2 - b + H * 0.018, -h / 2 - b + H * 0.022, w + 2 * b, h + 2 * b);
    ctx.fillStyle = '#fff'; ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b); ctx.lineWidth = H * 0.006; ctx.strokeStyle = '#1b1b1b'; ctx.strokeRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b);
    photo(ctx, s, lt, src, -w / 2, -h / 2, w, h); ctx.lineWidth = H * 0.004; ctx.strokeRect(-w / 2, -h / 2, w, h);
    const d = shortDate(it), k = backOut((lt - 0.35) / 0.45);
    if (d && k > 0) {
      ctx.save(); ctx.translate(w / 2 - H * 0.01, -h / 2 + H * 0.01); ctx.rotate(0.2 + (1 - k) * 0.6); ctx.scale(k, k);
      burstPath(ctx, H * 0.085, 12, 0.76, s.seed); ctx.fillStyle = P[2]; ctx.fill(); ctx.lineWidth = H * 0.005; ctx.strokeStyle = '#1b1b1b'; ctx.lineJoin = 'round'; ctx.stroke();
      ctx.font = `400 ${Math.round(H * 0.048)}px ${F.black}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.lineWidth = H * 0.009; ctx.strokeText(d, 0, H * 0.003); ctx.fillStyle = '#fff'; ctx.fillText(d, 0, H * 0.003);
      ctx.restore();
    }
    ctx.restore();
    if (stampOn()) stamp(R, ctx, it, W * 0.955, H * 0.93);
  },
  // 밤하늘에 은은하게 빛나는 사진
  star(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, g = gtime(s, lt); starBg(R, ctx, g);
    const [w, h] = boxOf(it, W * 0.6, H * 0.6), b = H * 0.006, e = easeOut(lt / 1.0), cx = W / 2, cy = H * 0.45 + Math.sin(g * 0.9 + (s.seed % 7)) * H * 0.005, z = lerp(0.97, 1, e);
    ctx.save(); ctx.globalAlpha = clamp(e * 1.3, 0, 1); ctx.translate(cx, cy); ctx.scale(z, z);
    ctx.shadowColor = 'rgba(170,190,255,.6)'; ctx.shadowBlur = 50 * R.s; ctx.fillStyle = '#f4f2ff'; rr(ctx, -w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b, H * 0.014); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, H * 0.01); ctx.clip(); photo(ctx, s, lt, src, -w / 2, -h / 2, w, h); ctx.restore();
    ctx.restore();
    const sp = glowStar(R), r = rng(s.seed + 2);
    for (const [sx, sy] of [[-1, -1], [1, 1]]) { const a = 0.5 + 0.5 * Math.sin(g * 2 + r() * TAU), d = sp.width * (0.9 + 0.5 * a); ctx.globalAlpha = clamp(e, 0, 1) * (0.4 + 0.6 * a); ctx.drawImage(sp, cx + sx * (w / 2 + b) - d / 2, cy + sy * (h / 2 + b) - d / 2, d, d); }
    ctx.globalAlpha = 1;
    const cap = capText(it, 'kor');
    if (cap) { ctx.font = `400 ${Math.round(H * 0.044)}px ${F.dodum}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; glowText(R, ctx, cap, cx, cy + h / 2 + H * 0.07, '#eef1ff', 'rgba(170,190,255,.8)', easeOut((lt - 0.4) / 0.8)); }
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - W * 0.012, cy + h / 2 - H * 0.025);
  },
};

/* ---------- 오프닝 ---------- */
export const MORE_INTRO = {
  sketch(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.sketch; ctx.drawImage(R.tex('sketch'), 0, 0);
    for (const [type, x, y, sz, col, t0] of [['sun', 0.13, 0.28, 0.085, '#f2a12e', 0.3], ['cloud', 0.85, 0.27, 0.075, '#3e7bd6', 0.55], ['heart', 0.12, 0.76, 0.06, '#e5609c', 0.85], ['star', 0.88, 0.74, 0.065, '#f2c12e', 1.1], ['flower', 0.25, 0.84, 0.045, '#46a758', 1.35], ['star', 0.74, 0.86, 0.035, '#8e5cd9', 1.5]]) {
      crayon(R, ctx, doodle(type, W * x, H * y, H * sz, hash(type + x)), col, H * 0.009, easeOut((lt - t0) / 0.8));
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const title = S.opt.title; fitFont(ctx, title, T.tf, 700, H * 0.155, W * 0.66);
    const ch = [...title], ws = ch.map((c) => ctx.measureText(c).width), tw = ws.reduce((a, b) => a + b, 0); let x = (W - tw) / 2;
    ch.forEach((c, i) => {
      const k = easeOut((lt - 0.35 - i * 0.07) / 0.45);
      if (k > 0 && c.trim()) { ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate(x + ws[i] / 2, H * 0.45); ctx.rotate(((hash(c + i) % 9) - 4) * 0.012); const z = lerp(1.35, 1, k); ctx.scale(z, z); ctx.fillStyle = crayonPat(R, ctx, CRAYON_INK[i % CRAYON_INK.length]); ctx.fillText(c, -ws[i] / 2, 0); ctx.restore(); }
      x += ws[i];
    });
    crayon(R, ctx, [wave(W / 2 - tw * 0.42, W / 2 + tw * 0.42, H * 0.555, H * 0.01, 3)], '#f08c2e', H * 0.01, easeOut((lt - 1.2) / 0.8));
    ctx.textAlign = 'center'; ctx.save(); ctx.globalAlpha = easeOut((lt - 1.5) / 1); fitFont(ctx, S.opt.sub, T.cf, 700, H * 0.06, W * 0.7); ctx.fillStyle = '#55524b'; ctx.fillText(S.opt.sub, W / 2, H * 0.645); ctx.restore();
  },
  water(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.water; ctx.drawImage(R.tex('water'), 0, 0);
    for (const [c, x, y, rx, ry, t0] of [[WASH.spring, 0.38, 0.45, 0.2, 0.22, 0], [WASH.winter, 0.62, 0.47, 0.2, 0.21, 0.25], [WASH.summer, 0.71, 0.29, 0.075, 0.09, 0.55], [WASH.autumn, 0.29, 0.66, 0.065, 0.08, 0.75]]) {
      const e = easeOut((lt - t0) / 1.6); if (e <= 0) continue;
      ctx.save(); ctx.globalAlpha = e * 0.9; wash(ctx, W * x, H * y, W * rx * lerp(0.5, 1, e), H * ry * lerp(0.5, 1, e), c, 100 + Math.round(t0 * 10), R.s); ctx.restore();
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const a = easeOut((lt - 0.6) / 1.2), fs = fitFont(ctx, S.opt.title, T.tf, 400, H * 0.12, W * 0.7);
    ctx.fillStyle = `rgba(52,63,92,${a})`; ctx.fillText(S.opt.title, W / 2, H * 0.44 - (1 - a) * 16 * R.s);
    ctx.font = `400 ${Math.round(H * 0.046)}px ${T.cf}`; ctx.fillStyle = `rgba(170,82,108,${easeOut((lt - 1.3) / 1)})`; ctx.fillText(S.opt.sub, W / 2, H * 0.44 + fs * 0.95);
  },
  sky(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.sky, g = gtime(s, lt); skyBg(R, ctx, g);
    const P0 = [-W * 0.06, H * 0.8], P1 = [W * 0.3, H * 0.98], P2 = [W * 0.62, H * 0.02], P3 = [W * 1.08, H * 0.2], u = smooth(clamp((lt - 0.1) / 2.6, 0, 1));
    if (u > 0) {
      ctx.save(); ctx.globalAlpha = 1 - smooth((lt - 2.8) / 1.4); ctx.setLineDash([H * 0.016, H * 0.014]); ctx.lineCap = 'round'; ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = H * 0.004; ctx.beginPath();
      for (let i = 0; i <= 60; i++) { const p = bez(P0, P1, P2, P3, (i / 60) * u); if (i) ctx.lineTo(p[0], p[1]); else ctx.moveTo(p[0], p[1]); }
      ctx.stroke(); ctx.restore();
      if (u < 1) { const p = bez(P0, P1, P2, P3, u), q = bez(P0, P1, P2, P3, Math.min(1, u + 0.01)); plane(ctx, p[0], p[1], H * 0.055, Math.atan2(q[1] - p[1], q[0] - p[0])); }
    }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const a = easeOut((lt - 0.5) / 1.1), fs = fitFont(ctx, S.opt.title, T.tf, 400, H * 0.15, W * 0.78);
    ctx.save(); ctx.globalAlpha = a; ctx.shadowColor = 'rgba(25,80,140,.4)'; ctx.shadowBlur = 24 * R.s; ctx.shadowOffsetY = 6 * R.s; ctx.fillStyle = '#fff'; ctx.fillText(S.opt.title, W / 2, H * 0.44 + (1 - a) * 20 * R.s); ctx.restore();
    pill(ctx, S.opt.sub, W / 2, H * 0.44 + fs * 0.92, T.cf, H * 0.042, 'rgba(255,255,255,.9)', '#2a64a8', easeOut((lt - 1.2) / 0.9));
  },
  cork(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.cork; ctx.drawImage(R.tex('cork'), 0, 0);
    const items = ((R.plan && R.plan.segs) || []).filter((x) => x.item).slice(0, 4).map((x) => x.item);
    const spots = [[0.17, 0.3, -8], [0.84, 0.29, 7], [0.19, 0.74, 6], [0.82, 0.73, -6]];
    items.forEach((it, i) => pinnedPic(R, ctx, it, W * spots[i][0], H * spots[i][1], H * 0.24, spots[i][2], easeOut((lt - 0.15 * i) / 0.8), PINS[i % PINS.length]));
    const e = easeOut((lt - 0.45) / 0.9); if (e <= 0) return;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.02); const z = lerp(1.1, 1, e); ctx.scale(z, z); ctx.globalAlpha = clamp(e * 1.4, 0, 1);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fs = fitFont(ctx, S.opt.title, T.tf, 400, H * 0.1, W * 0.48), tw = ctx.measureText(S.opt.title).width; ctx.font = `700 ${Math.round(H * 0.058)}px ${T.cf}`; const sw = ctx.measureText(S.opt.sub).width;
    const cw = Math.max(tw, sw) + H * 0.18, chh = fs + H * 0.2;
    ctx.shadowColor = 'rgba(40,22,5,.35)'; ctx.shadowBlur = 26 * R.s; ctx.shadowOffsetY = 10 * R.s; ctx.fillStyle = '#fffdf6'; ctx.fillRect(-cw / 2, -chh / 2, cw, chh); ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(214,80,90,.18)'; ctx.fillRect(-cw / 2, -chh / 2 + H * 0.035, cw, 2 * R.s);
    ctx.fillStyle = '#3b2f25'; ctx.font = `400 ${Math.round(fs)}px ${T.tf}`; ctx.fillText(S.opt.title, 0, -chh / 2 + H * 0.06 + fs / 2);
    ctx.fillStyle = '#7a6552'; ctx.font = `700 ${Math.round(H * 0.058)}px ${T.cf}`; ctx.fillText(S.opt.sub, 0, chh / 2 - H * 0.07);
    pin(R, ctx, -cw / 2 + H * 0.04, -chh / 2 + H * 0.035, PINS[0], H * 0.02, (e - 0.3) / 0.7); pin(R, ctx, cw / 2 - H * 0.04, -chh / 2 + H * 0.035, PINS[1], H * 0.02, (e - 0.4) / 0.6);
    ctx.restore();
  },
  // 빙글빙글 돌며 날아와 멈추는 신문 1면
  news(R, ctx, s, lt) {
    const { W, H } = R; ctx.fillStyle = '#2a2b30'; ctx.fillRect(0, 0, W, H);
    const rg = ctx.createRadialGradient(W / 2, H / 2, 0, W / 2, H / 2, W * 0.6); rg.addColorStop(0, 'rgba(255,255,255,.14)'); rg.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = rg; ctx.fillRect(0, 0, W, H);
    const e = easeOut(clamp(lt / 1.4, 0, 1)), z = lerp(0.06, 1, e);
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate((1 - e) * Math.PI * 4); ctx.scale(z, z); ctx.translate(-W / 2, -H / 2);
    if (e < 1) { ctx.shadowColor = 'rgba(0,0,0,.55)'; ctx.shadowBlur = 40 * R.s; }
    ctx.drawImage(R.tex('news'), 0, 0); ctx.shadowColor = 'transparent';
    newsFront(R, ctx);
    ctx.restore();
  },
  pop(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.pop, g = gtime(s, lt); popBg(R, ctx, POP[0], g);
    confetti(R, ctx, 515, g, lt, 12, [W / 2, H * 0.5, W * 0.36, H * 0.35], POP[0][0]);
    ctx.save(); ctx.font = `400 ${Math.round(H * 0.15)}px ${T.tf}`; let size = H * 0.15; const tw0 = ctx.measureText(S.opt.title).width; if (tw0 > W * 0.66) size *= (W * 0.66) / tw0; ctx.restore();
    const tw = (tw0 * size) / (H * 0.15), e = backOut(lt / 0.5);
    if (e > 0) { ctx.save(); ctx.translate(W / 2, H * 0.45); ctx.rotate(g * 0.08); ctx.scale(e * Math.max(1, (tw / 2 + H * 0.12) / (H * 0.3)), e); burstPath(ctx, H * 0.3, 16, 0.8, 9); ctx.restore(); ctx.save(); ctx.fillStyle = '#ff9f43'; ctx.fill(); ctx.lineWidth = H * 0.006; ctx.strokeStyle = '#1b1b1b'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); }
    popTitle(R, ctx, S.opt.title, W / 2, H * 0.45, size, 0.3, lt);
    pill(ctx, S.opt.sub, W / 2, H * 0.8, T.cf, H * 0.046, '#1b1b1b', '#ffffff', easeOut((lt - 1.1) / 0.6));
  },
  star(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.star, g = gtime(s, lt); starBg(R, ctx, g);
    shoot(R, ctx, (lt - 0.25) / 1.1, W * 0.6, H * 0.05, W * 0.92, H * 0.3);
    const pts = [[0.1, 0.2], [0.15, 0.15], [0.2, 0.18], [0.245, 0.12], [0.29, 0.16], [0.275, 0.25], [0.215, 0.235]], k = clamp((lt - 1.6) / 1.4, 0, 1), sp = glowStar(R);
    if (k > 0) {
      ctx.save(); ctx.strokeStyle = 'rgba(200,215,255,.5)'; ctx.lineWidth = 1.6 * R.s; ctx.beginPath(); const segs = pts.length - 1, upto = k * segs;
      for (let i = 0; i <= Math.min(segs, Math.floor(upto)); i++) { const p = pts[i]; if (i) ctx.lineTo(p[0] * W, p[1] * H); else ctx.moveTo(p[0] * W, p[1] * H); }
      const i0 = Math.floor(upto); if (i0 < segs) { const a = pts[i0], b = pts[i0 + 1], u = upto - i0; ctx.lineTo(lerp(a[0], b[0], u) * W, lerp(a[1], b[1], u) * H); }
      ctx.stroke(); ctx.restore();
    }
    pts.forEach(([x, y], i) => { const a = clamp((lt - 1.4 - i * 0.2) / 0.4, 0, 1); if (a > 0) { const d = sp.width * 0.7; ctx.globalAlpha = a; ctx.drawImage(sp, x * W - d / 2, y * H - d / 2, d, d); } });
    ctx.globalAlpha = 1;
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const a = easeOut((lt - 0.6) / 1.4), fs = fitFont(ctx, S.opt.title, T.tf, 700, H * 0.11, W * 0.74);
    glowText(R, ctx, S.opt.title, W / 2, H * 0.47 - (1 - a) * 18 * R.s, '#fff4dc', 'rgba(255,220,150,.6)', a);
    ctx.font = `400 ${Math.round(H * 0.046)}px ${T.cf}`; glowText(R, ctx, S.opt.sub, W / 2, H * 0.47 + fs * 0.95, '#c8d2ff', 'rgba(150,170,255,.6)', easeOut((lt - 1.4) / 1.2));
  },
};

/* ---------- 챕터 ---------- */
export const MORE_CHAPTER = {
  sketch(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.sketch, col = CRAYON_INK[s.month % CRAYON_INK.length], sea = SEASON_DOODLE[seasonOf(s.month)] || 'star'; ctx.drawImage(R.tex('sketch'), 0, 0);
    crayon(R, ctx, [crayonEllipse(W / 2, H * 0.43, H * 0.36, H * 0.2, s.seed)], col, H * 0.011, easeOut(lt / 0.7));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const k = backOut((lt - 0.15) / 0.5); if (k > 0) { ctx.save(); ctx.translate(W / 2, H * 0.44); ctx.scale(k, k); ctx.font = `700 ${Math.round(H * 0.22)}px ${T.tf}`; ctx.fillStyle = crayonPat(R, ctx, col); ctx.fillText(s.month + '월', 0, 0); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.8); fitFont(ctx, chapSub(s.key), T.cf, 700, H * 0.075, W * 0.7); ctx.fillStyle = '#55524b'; ctx.fillText(chapSub(s.key), W / 2, H * 0.73); ctx.restore();
    crayon(R, ctx, doodle(sea, W * 0.19, H * 0.42, H * 0.09, s.seed), seasonInk(s.month, 0, s.seed), H * 0.01, easeOut((lt - 0.3) / 0.8));
    crayon(R, ctx, doodle(sea, W * 0.81, H * 0.47, H * 0.07, s.seed + 1), seasonInk(s.month, 1, s.seed), H * 0.01, easeOut((lt - 0.45) / 0.8));
  },
  water(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.water, tint = washOf(s.month); ctx.drawImage(R.tex('water'), 0, 0);
    const e = easeOut(lt / 1.0); ctx.save(); ctx.globalAlpha = e; wash(ctx, W / 2, H * 0.47, H * 0.44 * lerp(0.6, 1, e), H * 0.3 * lerp(0.6, 1, e), tint, s.seed, R.s); ctx.restore();
    const its = (s.items || []).slice(0, 2);
    if (its[0]) washPic(R, ctx, its[0], W * 0.17, H * 0.6, H * 0.14, s.seed + 1, tint, easeOut((lt - 0.2) / 0.7));
    if (its[1]) washPic(R, ctx, its[1], W * 0.83, H * 0.38, H * 0.14, s.seed + 2, tint, easeOut((lt - 0.35) / 0.7));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.2) / 0.7); ctx.font = `400 ${Math.round(H * 0.2)}px ${T.tf}`; ctx.fillStyle = '#343f5c'; ctx.fillText(s.month + '월', W / 2, H * 0.45); ctx.restore();
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.8); fitFont(ctx, chapSub(s.key), T.cf, 400, H * 0.066, W * 0.56); ctx.fillStyle = '#5b6880'; ctx.fillText(chapSub(s.key), W / 2, H * 0.68); ctx.restore();
  },
  sky(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.sky, g = gtime(s, lt); skyBg(R, ctx, g);
    const e = easeOut(lt / 0.8), c = cloudSprite(R, 0), cw = W * 0.5, ch = (cw * c.height) / c.width, dx = lerp(W * 0.08, 0, e);
    ctx.save(); ctx.globalAlpha = clamp(e * 1.4, 0, 1); ctx.drawImage(c, W / 2 - cw / 2 + dx, H * 0.43 - ch * 0.56, cw, ch);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = easeOut((lt - 0.25) / 0.6); ctx.font = `400 ${Math.round(H * 0.17)}px ${T.tf}`; ctx.fillStyle = '#2f6db5'; ctx.fillText(s.month + '월', W / 2 + dx, H * 0.45); ctx.restore();
    ctx.save(); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.globalAlpha = easeOut((lt - 0.5) / 0.8); fitFont(ctx, chapSub(s.key), T.tf, 400, H * 0.07, W * 0.7);
    ctx.shadowColor = 'rgba(25,80,140,.45)'; ctx.shadowBlur = 16 * R.s; ctx.shadowOffsetY = 4 * R.s; ctx.fillStyle = '#fff'; ctx.fillText(chapSub(s.key), W / 2, H * 0.74); ctx.restore();
  },
  cork(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.cork; ctx.drawImage(R.tex('cork'), 0, 0);
    const its = (s.items || []).slice(0, 2);
    if (its[0]) pinnedPic(R, ctx, its[0], W * 0.19, H * 0.52, H * 0.27, -7, easeOut((lt - 0.2) / 0.7), PINS[2]);
    if (its[1]) pinnedPic(R, ctx, its[1], W * 0.81, H * 0.48, H * 0.27, 6, easeOut((lt - 0.35) / 0.7), PINS[3]);
    const e = easeOut(lt / 0.6), ns = H * 0.56;
    ctx.save(); ctx.translate(W / 2, H * 0.5); ctx.rotate(-0.03); const z = lerp(1.12, 1, e); ctx.scale(z, z); ctx.globalAlpha = clamp(e * 1.5, 0, 1);
    ctx.shadowColor = 'rgba(40,22,5,.35)'; ctx.shadowBlur = 24 * R.s; ctx.shadowOffsetY = 10 * R.s; ctx.fillStyle = MEMO[s.month % MEMO.length]; ctx.fillRect(-ns / 2, -ns / 2, ns, ns); ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(0,0,0,.05)'; ctx.fillRect(-ns / 2, -ns / 2, ns, ns * 0.16);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#d9434f'; ctx.font = `400 ${Math.round(ns * 0.36)}px ${T.tf}`; ctx.fillText(s.month + '월', 0, -ns * 0.04);
    ctx.fillStyle = '#4a3d31'; fitFont(ctx, chapSub(s.key), T.cf, 700, ns * 0.13, ns * 0.86); ctx.fillText(chapSub(s.key), 0, ns * 0.3);
    pin(R, ctx, 0, -ns / 2 + ns * 0.06, PINS[s.month % PINS.length], H * 0.024, (lt - 0.3) / 0.35);
    ctx.restore();
  },
  news(R, ctx, s, lt) {
    const { W, H } = R, m = W * 0.05; ctx.drawImage(R.tex('news'), 0, 0);
    newsHead(R, ctx, S.opt.title, `${Math.floor(s.key / 100)}년 ${s.month}월호`, H * 0.065);
    const e = easeOut(lt / 0.5); ctx.fillStyle = RED; ctx.fillRect(m, H * 0.155, (W - 2 * m) * e, H * 0.072);
    ctx.save(); ctx.globalAlpha = clamp((lt - 0.25) / 0.3, 0, 1); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = `400 ${Math.round(H * 0.042)}px ${F.black}`; ctx.fillText(`${s.month}월 소식`, m + W * 0.018, H * 0.191); ctx.restore();
    const k = easeOut((lt - 0.3) / 0.6), head = chapSub(s.key);
    if (k > 0) { ctx.save(); ctx.globalAlpha = clamp(k * 1.5, 0, 1); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = INK; fitFont(ctx, head, F.black, 400, H * 0.16, W * 0.86); ctx.translate(W / 2, H * 0.37); const z = lerp(1.15, 1, k); ctx.scale(z, z); ctx.fillText(head, 0, 0); ctx.restore(); }
    ctx.fillStyle = INK; ctx.fillRect(m, H * 0.5, W - 2 * m, 1.2 * R.s);
    const its = (s.items || []).slice(0, 2), pw = W * 0.27, ph = H * 0.36, py = H * 0.54, a = clamp((lt - 0.4) / 0.5, 0, 1);
    let x0 = m, x1 = W - m;
    its.forEach((it, i) => { const src = srcOf(it), px = i ? W - m - pw : m; if (src) { ctx.save(); ctx.globalAlpha = a; cover(ctx, src, px, py, pw, ph); ctx.strokeStyle = INK; ctx.lineWidth = 1.5 * R.s; ctx.strokeRect(px, py, pw, ph); ctx.restore(); } if (i) x1 = px - W * 0.025; else x0 = px + pw + W * 0.025; });
    const cw = x1 - x0; columns(R, ctx, x0, py, cw, ph, cw > W * 0.5 ? 3 : cw > W * 0.25 ? 2 : 1, s.seed, easeOut((lt - 0.4) / 1.2));
  },
  pop(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.pop, g = gtime(s, lt), P = POP[s.month % POP.length]; popBg(R, ctx, P, g);
    confetti(R, ctx, s.seed, g, lt, 8, [W / 2, H * 0.5, W * 0.26, H * 0.36], P[0]);
    const e = backOut(lt / 0.5);
    if (e > 0) { ctx.save(); ctx.translate(W / 2, H * 0.43); ctx.rotate(Math.sin(g * 1.4) * 0.04); ctx.scale(e, e); burstPath(ctx, H * 0.27, 14, 0.78, s.seed); ctx.fillStyle = P[2]; ctx.fill(); ctx.lineWidth = H * 0.006; ctx.strokeStyle = '#1b1b1b'; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore(); }
    popTitle(R, ctx, s.month + '월', W / 2, H * 0.44, H * 0.17, 0.15, lt);
    ctx.save(); ctx.font = `${Math.round(H * 0.05)}px ${T.cf}`; const w = ctx.measureText(chapSub(s.key)).width; ctx.restore();
    pill(ctx, chapSub(s.key), W / 2, H * 0.8, T.cf, w > W * 0.7 ? (H * 0.05 * W * 0.7) / w : H * 0.05, '#1b1b1b', '#ffffff', easeOut((lt - 0.4) / 0.5));
  },
  star(R, ctx, s, lt) {
    const { W, H } = R, T = MORE_THEMES.star, g = gtime(s, lt); starBg(R, ctx, g);
    const e = easeOut(lt / 0.8); moon(ctx, W / 2, H * 0.42, H * 0.2 * lerp(0.9, 1, e), e);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.3) / 0.6); ctx.font = `700 ${Math.round(H * 0.14)}px ${T.tf}`; ctx.fillStyle = '#1f2b5c'; ctx.fillText(s.month + '월', W / 2, H * 0.43); ctx.restore();
    fitFont(ctx, chapSub(s.key), T.cf, 400, H * 0.06, W * 0.7); glowText(R, ctx, chapSub(s.key), W / 2, H * 0.73, '#eef1ff', 'rgba(170,190,255,.8)', easeOut((lt - 0.5) / 0.8));
  },
};

/* ---------- 엔딩(배경, 글씨 색, 글씨 쓰는 법) ---------- */
// write(R, ctx, 글, x, y, 색, 씨앗, 보이는 정도). 씨앗 31은 '함께한 우리 반', 40~는 이름, 91은 인사, 92는 보내는 사람이다(themes.js ending).
const plainWrite = (R, ctx, text, x, y, col, seed, k) => { if (!text || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore(); };
export const END = {
  sketch: {
    bg: (R, ctx) => ctx.drawImage(R.tex('sketch'), 0, 0), ink: '#3d3a35', acc: '#e5484d',
    write(R, ctx, text, x, y, col, seed, k) { if (!text || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = crayonPat(R, ctx, seed >= 40 && seed < 90 ? CRAYON_INK[(seed - 40) % CRAYON_INK.length] : col); ctx.fillText(text, x, y); ctx.restore(); },
  },
  water: { bg: (R, ctx) => ctx.drawImage(R.tex('water'), 0, 0), ink: '#343f5c', acc: '#b05870', write: plainWrite },
  sky: {
    bg: (R, ctx, s, lt) => skyBg(R, ctx, gtime(s, lt)), ink: '#1d4a85', acc: '#e8663d',
    write(R, ctx, text, x, y, col, seed, k) { if (!text || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, R.H * 0.009); ctx.strokeStyle = 'rgba(255,255,255,.9)'; ctx.strokeText(text, x, y); ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore(); },
  },
  cork: {
    bg(R, ctx) {
      const { W, H } = R, x0 = W * 0.07, y0 = H * 0.07, w = W * 0.86, h = H * 0.86; ctx.drawImage(R.tex('cork'), 0, 0);
      ctx.save(); ctx.shadowColor = 'rgba(40,22,5,.35)'; ctx.shadowBlur = 24 * R.s; ctx.shadowOffsetY = 10 * R.s; ctx.fillStyle = '#fffdf6'; ctx.fillRect(x0, y0, w, h); ctx.restore();
      for (const [px, py, i] of [[x0 + H * 0.04, y0 + H * 0.04, 0], [x0 + w - H * 0.04, y0 + H * 0.04, 1], [x0 + H * 0.04, y0 + h - H * 0.04, 2], [x0 + w - H * 0.04, y0 + h - H * 0.04, 3]]) pin(R, ctx, px, py, PINS[i], H * 0.02, 1);
      ctx.beginPath(); ctx.rect(x0, y0 + H * 0.01, w, h - H * 0.02); ctx.clip();
    },
    ink: '#3b2f25', acc: '#d9434f', write: plainWrite,
  },
  news: {
    bg(R, ctx) { const { W, H } = R, m = W * 0.035; ctx.drawImage(R.tex('news'), 0, 0); ctx.strokeStyle = INK; ctx.lineWidth = 3 * R.s; ctx.strokeRect(m, m, W - 2 * m, H - 2 * m); ctx.lineWidth = 1.2 * R.s; ctx.strokeRect(m + 7 * R.s, m + 7 * R.s, W - 2 * m - 14 * R.s, H - 2 * m - 14 * R.s); },
    ink: INK, acc: RED, write: plainWrite,
  },
  pop: {
    bg: (R, ctx, s, lt) => popBg(R, ctx, POP[0], gtime(s, lt)), ink: '#1b1b1b', acc: '#e63946',
    write(R, ctx, text, x, y, col, seed, k) { if (!text || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; if (seed === 31 || seed === 92) { ctx.lineJoin = 'round'; ctx.lineWidth = Math.max(3, R.H * 0.012); ctx.strokeStyle = '#1b1b1b'; ctx.strokeText(text, x, y); } ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore(); },
  },
  star: {
    bg: (R, ctx, s, lt) => starBg(R, ctx, gtime(s, lt)), ink: '#eef1ff', acc: '#ffd98a',
    write(R, ctx, text, x, y, col, seed, k) { glowText(R, ctx, text, x, y, col, 'rgba(170,190,255,.55)', k); },
  },
};
