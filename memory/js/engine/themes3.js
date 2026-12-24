// 영상 테마 11종의 그림 (12-12 사용자 요청: 테마를 20종으로 늘렸다. 밝은 테마 7종과 깊은 테마 4종을 더했다. 시안에는 없다).
// themes2.js 와 같은 원칙으로 그린다: 납작한 색면, 큰 글자와 아주 작은 글자, 테마마다 두세 가지 색, 흉내 낸 질감 없음.
// cssdesignawards.com 의 오늘의 사이트 수상작에서 화면 짜임을 참고했다.
//   앨범 재킷(disc): 흰 바탕, 재킷에서 나와 도는 판                    — 참고: A24
//   바탕화면(window): 하늘색 바탕화면, 창으로 열리는 사진, 폴더          — 참고: Arc Marumo
//   운동회(field): 초록 운동장, 흰 판과 검은 글자, 등번호                — 참고: Chande Bootcamp 2026
//   비눗방울(bubble): 연보라 바탕, 둥근 흰 글자, 떠오르는 방울           — 참고: Bulles
//   모눈 노트(grid): 흰 바탕의 가는 모눈, 작은 글자, 주황 점 하나         — 참고: Grids
//   민트 아침(mint): 민트색 면, 흰 고리, 명조                           — 참고: Polparma Biologics
//   파란 잉크(ink): 흰 바탕에 파란색 하나, 톱니 딱지                     — 참고: The Design Society
//   별자리(star): 밤하늘, 별을 잇는 선                                  — 참고: Star Party Silverlake
//   네온 라임(neon): 짙은 보라와 형광 연두, 화면을 채우는 글자            — 참고: 1minus1
//   와인빛 저녁(wine): 와인색 면, 아치 창, 금빛 선                       — 참고: Agrumea Farm
//   숲속 캠프(forest): 짙은 초록, 분홍 손글씨, 나무 줄                   — 참고: Catskills
// 세로 영상은 가로 장면을 가운데에 놓는 방식(export.js tallFrame)이라 가로 장면만 그린다.
// themes.js 를 거쳐서만 불러온다. 맨 위 코드에서는 state.js 의 값을 쓰지 않는다.
import { clamp, lerp, smooth, easeOut, TAU, rng } from '../util.js';
import { S, chapSub, stampOn } from '../state.js';
import { rr, cover, fitFont, star4, stamp } from './draw.js';
import { F, bigF, midF, PAPER_FX, MON, WD, halves, srcOf, bigSrc, backOut, gtime, kOf, dOf, mdOf, mLab, nLab, capOn, pad2, pad3, firsts, fyOf, lyOf, yearSpan, cLab, cMon, cYear, cap1, cNum, cUnit, cFit, cRise, dims, px1, ordOf, font, boxOf, photo, pic, rise, spaced, sticker, plainWrite } from './themes2.js';

const FR = F.round; // 둥근 글자
const FH = F.hand; // 손글씨

export const THEME_DEFS3 = {
  disc: { id: 'disc', quiet: ['sparkle'], name: '앨범 재킷', desc: '재킷에서 나오는 판 · 묵직한 글자', frame: 'disc', look: 'none', stamp: false, trans: ['Directional', 'Fade', 'CardDeal', 'CrossZoom'], tw: 800, cf: F.sans, cw: 500, fxCol: PAPER_FX },
  window: { id: 'window', quiet: ['sparkle'], name: '바탕화면', desc: '창으로 열리는 사진 · 폴더', frame: 'window', look: 'none', stamp: false, trans: ['Snapshot', 'CardDeal', 'Directional', 'Fade'], tw: 800, cf: F.sans, cw: 600, fxCol: PAPER_FX },
  field: { id: 'field', quiet: ['sparkle'], name: '운동회', desc: '초록 운동장 · 등번호', frame: 'field', look: 'none', stamp: false, trans: ['Directional', 'CardDeal', 'CrossZoom', 'PolkaDotsCurtain'], tw: 400, cf: F.sans, cw: 700 },
  bubble: { id: 'bubble', quiet: ['sparkle'], name: '비눗방울', desc: '연보라 바탕 · 둥근 글자', frame: 'bubble', look: 'none', stamp: false, trans: ['WaterDrop', 'Dreamy', 'Fade', 'PolkaDotsCurtain'], tw: 400, cf: FR, cw: 400 },
  grid: { id: 'grid', quiet: ['sparkle'], name: '모눈 노트', desc: '가는 모눈 · 작은 글자', frame: 'grid', look: 'none', stamp: false, trans: ['Directional', 'Fade', 'Snapshot', 'SlideProjector'], tw: 700, cf: F.sans, cw: 500, fxCol: PAPER_FX },
  mint: { id: 'mint', quiet: ['sparkle'], name: '민트 아침', desc: '민트색 면 · 흰 고리', frame: 'mint', look: 'none', stamp: false, trans: ['Fade', 'Dreamy', 'WaterDrop', 'Directional'], tw: 700, cf: F.batang, cw: 700, fxCol: PAPER_FX },
  ink: { id: 'ink', quiet: ['sparkle'], name: '파란 잉크', desc: '흰 바탕 · 파란색 하나', frame: 'ink', look: 'none', stamp: false, trans: ['Directional', 'Fade', 'PaperFold', 'Highlighter'], tw: 900, cf: F.sans, cw: 600, fxCol: PAPER_FX },
  star: { id: 'star', name: '별자리', desc: '밤하늘 · 별을 잇는 선', frame: 'star', look: 'none', stamp: false, trans: ['Fade', 'Dreamy', 'CrossZoom', 'Snowflake'], tw: 700, cf: F.batang, cw: 400 },
  neon: { id: 'neon', quiet: ['sparkle'], name: '네온 라임', desc: '보랏빛 밤 · 형광 글자', frame: 'neon', look: 'none', stamp: false, trans: ['Directional', 'CrossZoom', 'Snapshot', 'Cube'], tw: 400, cf: F.sans, cw: 600 },
  wine: { id: 'wine', quiet: ['sparkle'], name: '와인빛 저녁', desc: '아치 창 · 금빛 선', frame: 'wine', look: 'none', stamp: false, trans: ['Fade', 'Dreamy', 'PhotoDevelop', 'Directional'], tw: 700, cf: F.batang, cw: 700 },
  forest: { id: 'forest', name: '숲속 캠프', desc: '짙은 초록 · 분홍 손글씨', frame: 'forest', look: 'none', stamp: false, trans: ['Fade', 'Directional', 'PetalGust', 'CrossZoom'], tw: 700, cf: F.sans, cw: 600 },
};

/* ---------- 공용 도구 ---------- */
const chapNo = (R, s) => ((R.plan && R.plan.segs) || []).filter((x) => x.kind === 'chapter').findIndex((x) => x.key === s.key) + 1;
const dot = (ctx, x, y, r) => { ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.fill(); };
const ring = (ctx, x, y, r, a0 = 0, a1 = TAU) => { ctx.beginPath(); ctx.arc(x, y, r, a0, a1); ctx.stroke(); };
// 제목을 한 줄로 넣어 보고, 글자가 min 보다 작아지면 두 줄로 나눈다. [줄들, 줄마다 글자 크기, 모두 더한 높이(줄 높이 lh 배)]
function titleFit(ctx, fam, wt, max, width, min, lh = 1.1) {
  let lines = [S.opt.title], sizes = [fitFont(ctx, S.opt.title, fam, wt, max, width)];
  if (sizes[0] < min) { lines = halves(S.opt.title).filter(Boolean); sizes = lines.map((t) => fitFont(ctx, t, fam, wt, max, width)); }
  return [lines, sizes, sizes.reduce((a, b) => a + b, 0) * lh];
}
// 그림이 튀어나오듯 나타나게: (cx, cy) 를 가운데로 k 배
function pop(ctx, cx, cy, k, draw, rot = 0) { if (k <= 0) return; ctx.save(); ctx.translate(cx, cy); ctx.rotate(rot); ctx.scale(k, k); draw(); ctx.restore(); }
// 점들을 이은 선을 k 만큼 그리고, 지나간 점에 별을 찍는다. 지나간 점의 수를 돌려준다.
function link(ctx, pts, k, lw, col, r, al = 0.6) {
  if (k <= 0 || pts.length < 2) return 0; const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const goal = L[L.length - 1] * clamp(k, 0, 1); let seen = 1;
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.globalAlpha *= al; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= goal + 1e-6) { ctx.lineTo(pts[i][0], pts[i][1]); seen = i + 1; continue; }
    const u = (goal - L[i - 1]) / (L[i] - L[i - 1] || 1); ctx.lineTo(lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)); break;
  }
  ctx.stroke(); ctx.restore();
  if (r) { ctx.save(); ctx.fillStyle = col; for (let i = 0; i < seen; i++) dot(ctx, pts[i][0], pts[i][1], r); ctx.restore(); }
  return seen;
}

/* ---------- 앨범 재킷 ---------- */
const DISC = { bg: '#EEF0F2', ink: '#15171B', vinyl: '#17181C', gray: '#7A7F89', labels: ['#E5482D', '#2F6BE0', '#F2B91D', '#1E9E6A'] };
const discCol = (mth) => DISC.labels[((mth || 3) + 1) % 4];
function vinyl(ctx, cx, cy, r, ang, col, text) {
  ctx.save(); ctx.translate(cx, cy); ctx.fillStyle = DISC.vinyl; dot(ctx, 0, 0, r);
  ctx.strokeStyle = 'rgba(255,255,255,.1)'; ctx.lineWidth = Math.max(1, r * 0.006); for (const q of [0.48, 0.6, 0.72, 0.84, 0.94]) ring(ctx, 0, 0, r * q);
  ctx.rotate(ang);
  // 도는 것이 보이게 마주 보는 빛 두 줄기
  ctx.strokeStyle = 'rgba(255,255,255,.11)'; ctx.lineWidth = r * 0.5; for (const a of [0.5, 0.5 + Math.PI]) ring(ctx, 0, 0, r * 0.68, a - 0.17, a + 0.17);
  ctx.fillStyle = col; dot(ctx, 0, 0, r * 0.36);
  if (text) { ctx.fillStyle = '#fff'; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 400, r * 0.17, F.cond); ctx.fillText(text, 0, -r * 0.19); }
  ctx.fillStyle = DISC.bg; dot(ctx, 0, 0, r * 0.045); ctx.restore();
}
const disc = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), hero = firsts(R, 1)[0], side = m * 0.58, sx = W * 0.47, sy = (H - side) / 2, k = easeOut((lt - 0.15) / 0.9), out = easeOut((lt - 0.6) / 1.1);
    ctx.fillStyle = DISC.bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate(0, (1 - k) * m * 0.04);
    vinyl(ctx, sx + side * lerp(0.5, 0.94, out), sy + side / 2, side * 0.47, g * 0.9, DISC.labels[0], String(fyOf(R) || ''));
    ctx.fillStyle = 'rgba(20,22,28,.14)'; ctx.fillRect(sx + m * 0.012, sy + m * 0.016, side, side); pic(ctx, hero && bigSrc(R, hero), sx, sy, side, side, 0); ctx.restore();
    const x0 = W * 0.06, tw = sx - x0 - m * 0.07; ctx.fillStyle = DISC.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const lines = halves(S.opt.title).filter(Boolean), sizes = lines.map((t) => fitFont(ctx, t, bigF('disc'), 800, m * 0.15, tw)); let y = H * 0.42 - sizes.reduce((a, b) => a + b, 0) * 0.54;
    lines.forEach((t, i) => { font(ctx, 800, sizes[i], bigF('disc')); rise(ctx, t, x0, y + sizes[i] * 0.54, sizes[i], easeOut((lt - 0.3 - i * 0.14) / 0.8)); y += sizes[i] * 1.08; });
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.9) / 0.7); ctx.fillStyle = DISC.labels[0]; ctx.fillRect(x0, y + m * 0.03, m * 0.06, px1(R, 3));
    ctx.fillStyle = DISC.ink; fitFont(ctx, S.opt.sub, F.sans, 600, m * 0.032, tw); ctx.fillText(S.opt.sub, x0, y + m * 0.085);
    ctx.fillStyle = DISC.gray; font(ctx, 'italic 400', m * 0.04, F.it); ctx.fillText('Side A', x0, H * 0.1); font(ctx, 500, m * 0.022, F.sans); ctx.fillText(yearSpan(R), x0, H * 0.9); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), r = m * 0.55, k = easeOut(lt / 0.9), x0 = W * 0.06, y0 = H * 0.45, size = m * 0.34, sub = chapSub(s.key);
    ctx.fillStyle = DISC.bg; ctx.fillRect(0, 0, W, H);
    vinyl(ctx, W * 0.8 + (1 - k) * m * 0.25, H * 0.56, r, g * 0.9 - (1 - k) * 2, discCol(s.month), cMon(s));
    ctx.fillStyle = DISC.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; font(ctx, 800, size, bigF('disc')); cRise(ctx, s, x0, y0, size, easeOut(lt / 0.8));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.45) / 0.6); ctx.fillStyle = DISC.gray; font(ctx, 'italic 400', m * 0.045, F.it); ctx.fillText('Track ' + pad2(chapNo(R, s)), x0 + m * 0.012, y0 - size * 0.68);
    ctx.fillStyle = DISC.ink; fitFont(ctx, sub, midF(F.sans), 600, m * 0.046, W * 0.4); ctx.fillText(sub, x0 + m * 0.012, y0 + size * 0.7); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), g = gtime(s, lt), it = s.item, [n, total] = ordOf(R, s), d = dOf(it), k = easeOut(lt / 0.7), out = easeOut((lt - 0.15) / 0.9);
    const [w, h] = boxOf(it, W * 0.5, H * 0.66), r = Math.min(h * 0.47, m * 0.3), x = W / 2 - (w + r * 1.3) / 2, y = H * 0.46 - h / 2;
    ctx.fillStyle = DISC.bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate(0, (1 - k) * m * 0.03);
    vinyl(ctx, x + w + r * lerp(-0.75, 0.3, out), y + h / 2, r, g * 0.9, discCol(s.month), MON[s.month] || '');
    ctx.fillStyle = 'rgba(20,22,28,.14)'; ctx.fillRect(x + m * 0.01, y + m * 0.014, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); photo(ctx, s, lt, src, x, y, w, h); ctx.restore(); ctx.restore();
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.35) / 0.6); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = DISC.ink; font(ctx, 700, m * 0.034, F.sans); ctx.fillText(d ? mdOf(d) : mLab(s), x, y + h + m * 0.06);
    ctx.fillStyle = DISC.gray; font(ctx, 'italic 400', m * 0.036, F.it); ctx.textAlign = 'right'; ctx.fillText(nLab(`No. ${n} of ${total}`), x + w, y + h + m * 0.06); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 바탕화면 ---------- */
const WIN = { desk: '#CFE3F3', ink: '#1C2333', white: '#FFFFFF', bars: ['#FFD84D', '#FF9DB8', '#8FE0C2', '#9DB8FF'] };
function winDesk(R, ctx, left, right) {
  const { W, H, m } = dims(R), mb = m * 0.058; ctx.fillStyle = WIN.desk; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = WIN.white; ctx.fillRect(0, 0, W, mb); ctx.fillStyle = WIN.ink; ctx.fillRect(0, mb, W, Math.max(1.5, m * 0.004));
  ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; font(ctx, 800, m * 0.026, F.sans); ctx.fillText(left || '', W * 0.025, mb * 0.54);
  ctx.textAlign = 'right'; font(ctx, 600, m * 0.024, F.sans); ctx.fillText(right || '', W * 0.975, mb * 0.54);
}
// 창: 굵은 테두리, 납작한 그림자, 색 띠 제목 줄. draw(x, y, w, h) 로 창 안을 그린다.
function win(R, ctx, x, y, w, h, bar, title, draw) {
  const m = Math.min(R.W, R.H), lw = Math.max(1.5, m * 0.004), tb = m * 0.052, o = m * 0.011, q = tb * 0.3;
  ctx.fillStyle = WIN.ink; ctx.fillRect(x + o, y + o, w, h); ctx.fillStyle = WIN.white; ctx.fillRect(x, y, w, h); ctx.fillStyle = bar; ctx.fillRect(x, y, w, tb);
  if (draw) { ctx.save(); ctx.beginPath(); ctx.rect(x, y + tb, w, h - tb); ctx.clip(); draw(x, y + tb, w, h - tb); ctx.restore(); }
  ctx.strokeStyle = WIN.ink; ctx.lineWidth = lw; ctx.strokeRect(x, y, w, h); ctx.beginPath(); ctx.moveTo(x, y + tb); ctx.lineTo(x + w, y + tb); ctx.stroke();
  if (title) { ctx.save(); ctx.beginPath(); ctx.rect(x, y, w - tb * 2.2, tb); ctx.clip(); ctx.fillStyle = WIN.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; font(ctx, 700, tb * 0.46, F.sans); ctx.fillText(title, x + tb * 0.4, y + tb * 0.54); ctx.restore(); }
  for (let i = 0; i < 3; i++) { const bx = x + w - tb * 0.38 - q - i * (q + tb * 0.2), by = y + (tb - q) / 2; ctx.fillStyle = WIN.white; ctx.fillRect(bx, by, q, q); ctx.strokeRect(bx, by, q, q); }
}
function folder(R, ctx, x, y, w, col) {
  const h = w * 0.72, lw = Math.max(1.5, Math.min(R.W, R.H) * 0.004); ctx.fillStyle = col; ctx.strokeStyle = WIN.ink; ctx.lineWidth = lw; ctx.lineJoin = 'round';
  ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y); ctx.lineTo(x + w * 0.38, y); ctx.lineTo(x + w * 0.48, y + h * 0.16); ctx.lineTo(x + w, y + h * 0.16); ctx.lineTo(x + w, y + h); ctx.closePath(); ctx.fill(); ctx.stroke();
  ctx.beginPath(); ctx.moveTo(x, y + h * 0.3); ctx.lineTo(x + w, y + h * 0.3); ctx.stroke();
}
function cursor(ctx, x, y, z) {
  ctx.save(); ctx.translate(x, y); ctx.scale(z, z); ctx.beginPath(); ctx.moveTo(0, 0); ctx.lineTo(0, 1); ctx.lineTo(0.27, 0.76); ctx.lineTo(0.46, 1.16); ctx.lineTo(0.6, 1.09); ctx.lineTo(0.42, 0.7); ctx.lineTo(0.74, 0.7); ctx.closePath();
  ctx.fillStyle = WIN.white; ctx.fill(); ctx.strokeStyle = WIN.ink; ctx.lineWidth = 0.075; ctx.lineJoin = 'round'; ctx.stroke(); ctx.restore();
}
const fileName = (it, d, n) => { const t = d ? `${d.getFullYear()}-${pad2(d.getMonth() + 1)}-${pad2(d.getDate())}` : nLab('사진_' + pad3(n)); return t && t + (it && it.type === 'video' ? '.mp4' : '.jpg'); };
const windowT = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), its = firsts(R, 2), chaps = ((R.plan && R.plan.segs) || []).filter((x) => x.kind === 'chapter').slice(0, 4);
    winDesk(R, ctx, S.opt.sub, yearSpan(R));
    chaps.forEach((c, i) => {
      const fw = m * 0.105, cx = W * 0.075, cy = m * 0.17 + i * m * 0.185;
      pop(ctx, cx, cy, backOut((lt - 0.15 - i * 0.09) / 0.5), () => { folder(R, ctx, -fw / 2, -fw * 0.36, fw, WIN.bars[i % 4]); ctx.fillStyle = WIN.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 700, m * 0.026, F.sans); ctx.fillText(cLab(c), 0, fw * 0.36 + m * 0.032); });
    });
    const spots = [[W * 0.31, H * 0.31, m * 0.6, m * 0.44, 1], [W * 0.77, H * 0.71, m * 0.5, m * 0.4, 3]];
    its.forEach((it, i) => { const [cx, cy, w, h, c] = spots[i], t = srcOf(it); pop(ctx, cx, cy, backOut((lt - 0.3 - i * 0.15) / 0.55), () => win(R, ctx, -w / 2, -h / 2, w, h, WIN.bars[c], fileName(it, dOf(it), i + 1), (x, y, pw, ph) => { if (t) cover(ctx, t, x, y, pw, ph); })); });
    const w = W * 0.5, h = H * 0.42, cx = W * 0.5, cy = H * 0.52;
    pop(ctx, cx, cy, backOut((lt - 0.6) / 0.55), () => win(R, ctx, -w / 2, -h / 2, w, h, WIN.bars[0], '엔딩 크레딧', (x, y, pw, ph) => {
      ctx.fillStyle = WIN.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const [tl, ts, th] = titleFit(ctx, bigF('window'), 800, m * 0.12, pw * 0.86, m * 0.075); let ty = y + ph * 0.38 - th / 2;
      tl.forEach((t, i) => { font(ctx, 800, ts[i], bigF('window')); ctx.fillText(t, x + pw / 2, ty + ts[i] * 0.55); ty += ts[i] * 1.1; });
      // 불러오는 막대
      const bw = pw * 0.56, bh = m * 0.03, bx = x + (pw - bw) / 2, by = ty + m * 0.03, p = clamp((lt - 1) / Math.max(0.5, s.dur - 2.2), 0, 1);
      ctx.fillStyle = WIN.bars[2]; ctx.fillRect(bx, by, bw * p, bh); ctx.strokeStyle = WIN.ink; ctx.lineWidth = Math.max(1.5, m * 0.004); ctx.strokeRect(bx, by, bw, bh);
      ctx.fillStyle = WIN.ink; font(ctx, 600, m * 0.022, F.sans); ctx.fillText(p < 1 ? '한 해를 불러오는 중' : '준비 끝', x + pw / 2, by + bh + m * 0.035);
    }));
    const ck = easeOut((lt - 0.5) / 0.9); cursor(ctx, lerp(W * 0.95, cx + w * 0.3, ck), lerp(H * 1.02, cy + h * 0.36, ck), m * 0.05);
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), fw = m * 0.56, cx = W / 2, cy = H * 0.47, sub = chapSub(s.key), cnt = (s.items || []).length, col = WIN.bars[(s.month || 0) % 4];
    winDesk(R, ctx, S.opt.sub, cMon(s));
    pop(ctx, cx, cy, lerp(0.8, 1, backOut(lt / 0.6)), () => {
      const o = m * 0.014; ctx.save(); ctx.translate(o, o); folder(R, ctx, -fw / 2, -fw * 0.36, fw, WIN.ink); ctx.restore(); folder(R, ctx, -fw / 2, -fw * 0.36, fw, col);
      ctx.fillStyle = WIN.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 800, m * 0.2, bigF('window')); const f = cFit(ctx, s); ctx.translate(0, fw * 0.075); ctx.scale(f, f); ctx.fillText(cLab(s), 0, 0);
    });
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); ctx.fillStyle = WIN.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; fitFont(ctx, sub, midF(F.sans), 700, m * 0.046, W * 0.7); ctx.fillText(sub, cx, cy + fw * 0.36 + m * 0.085);
    font(ctx, 600, m * 0.024, F.sans); if (cnt) ctx.fillText(`항목 ${cnt}개`, cx, cy + fw * 0.36 + m * 0.14); ctx.restore();
    cursor(ctx, cx + fw * 0.3, cy + fw * 0.2 + Math.sin(gtime(s, lt) * 1.6) * m * 0.004, m * 0.05);
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), it = s.item, [n, total] = ordOf(R, s), d = dOf(it), tb = m * 0.052, sb = m * 0.05;
    const [w, h] = boxOf(it, W * 0.56, H * 0.6), wh = h + tb + sb, cx = W / 2, cy = H * 0.525, k = lerp(0.9, 1, backOut(lt / 0.5));
    winDesk(R, ctx, S.opt.sub, d ? `${d.getFullYear()}. ${d.getMonth() + 1}. ${d.getDate()}. ${WD[d.getDay()]}` : MON[s.month] || '');
    if (s.prevItem) { const t = srcOf(s.prevItem), bw = w * 0.86, bh = wh * 0.86; win(R, ctx, cx - w / 2 - m * 0.09, cy - wh / 2 - m * 0.035, bw, bh, WIN.bars[(n + 2) % 4], '', (x, y, pw, ph) => { if (t) cover(ctx, t, x, y, pw, ph); }); }
    ctx.save(); ctx.globalAlpha = clamp(lt / 0.2, 0, 1);
    pop(ctx, cx, cy, k, () => win(R, ctx, -w / 2, -wh / 2, w, wh, WIN.bars[n % 4], fileName(it, d, n), (x, y, pw, ph) => {
      photo(ctx, s, lt, src, x, y, pw, h);
      ctx.fillStyle = WIN.white; ctx.fillRect(x, y + h, pw, sb); ctx.fillStyle = WIN.ink; ctx.fillRect(x, y + h, pw, Math.max(1.5, m * 0.004));
      ctx.textBaseline = 'middle'; font(ctx, 600, m * 0.022, F.sans); ctx.textAlign = 'left'; ctx.fillText(nLab(`${n} / ${total}`), x + m * 0.02, y + h + sb * 0.56);
      ctx.textAlign = 'right'; ctx.fillText(d ? mdOf(d) : mLab(s), x + pw - m * 0.02, y + h + sb * 0.56);
    }));
    ctx.restore();
    cursor(ctx, cx + w / 2 + m * 0.03, cy + wh / 2 - m * 0.09 + Math.sin(gtime(s, lt) * 1.6) * m * 0.004, m * 0.05);
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.02, cy - wh / 2 + tb + h - m * 0.025);
  },
};

/* ---------- 운동회 ---------- */
const FIELD = { green: '#1DB556', deep: '#19A64E', dark: '#0F0F10', white: '#FFFFFF' };
function fieldBg(R, ctx) {
  const { W, H, m } = dims(R), bw = W / 10; ctx.fillStyle = FIELD.green; ctx.fillRect(0, 0, W, H);
  ctx.fillStyle = FIELD.deep; for (let i = 0; i < 10; i += 2) ctx.fillRect(i * bw, 0, bw, H);
  // 달리기 길
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.7)'; ctx.lineWidth = Math.max(1.5, m * 0.006); for (let i = 0; i < 5; i++) ring(ctx, W * 1.02, H * 1.75, H * 1.02 + i * m * 0.085); ctx.restore();
}
// 흰 테두리 딱지 사진
function tag(ctx, m, w, h, draw) { const b = m * 0.014, o = m * 0.014; ctx.fillStyle = FIELD.dark; ctx.fillRect(-w / 2 - b + o, -h / 2 - b + o, w + 2 * b, h + 2 * b); ctx.fillStyle = FIELD.white; ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b); draw(-w / 2, -h / 2, w, h); }
const field = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), its = firsts(R, 3), lines = halves(S.opt.title).filter(Boolean), k = easeOut((lt - 0.1) / 0.8), bw = W * 0.5, bh = H * 0.52, bx = W * 0.3, by = H * 0.42;
    fieldBg(R, ctx);
    const spots = [[W * 0.74, H * 0.3, m * 0.44, m * 0.32, 0.07], [W * 0.84, H * 0.63, m * 0.36, m * 0.27, -0.06], [W * 0.63, H * 0.7, m * 0.3, m * 0.22, 0.03]];
    its.forEach((it, i) => { const [cx, cy, w, h, r] = spots[i], t = srcOf(it); pop(ctx, cx, cy, backOut((lt - 0.45 - i * 0.14) / 0.55), () => tag(ctx, m, w, h, (x, y, pw, ph) => { if (t) cover(ctx, t, x, y, pw, ph); }), r); });
    ctx.save(); ctx.translate(bx - (1 - k) * W * 0.6, by); ctx.rotate(-0.035); const o = m * 0.016;
    ctx.fillStyle = FIELD.dark; ctx.fillRect(-bw / 2 + o, -bh / 2 + o, bw, bh); ctx.fillStyle = FIELD.white; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
    ctx.fillStyle = FIELD.dark; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const x0 = -bw / 2 + m * 0.05;
    font(ctx, 400, m * 0.03, F.cond); spaced(ctx, 'ENDING CREDITS', x0, -bh / 2 + m * 0.065, m * 0.008); const fy = fyOf(R); if (fy) spaced(ctx, String(fy), bw / 2 - m * 0.05, -bh / 2 + m * 0.065, m * 0.008, 'right');
    const sizes = lines.map((t) => fitFont(ctx, t, bigF('field'), 400, m * 0.19, bw - m * 0.1)); let y = m * 0.035 - sizes.reduce((a, b) => a + b, 0) * 0.52;
    lines.forEach((t, i) => { font(ctx, 400, sizes[i], bigF('field')); rise(ctx, t, x0, y + sizes[i] * 0.52, sizes[i], easeOut((lt - 0.45 - i * 0.14) / 0.7)); y += sizes[i] * 1.04; });
    ctx.restore();
    sticker(ctx, S.opt.sub, bx - bw * 0.14, by + bh / 2 + m * 0.045, m * 0.036, F.sans, 800, FIELD.dark, FIELD.white, -0.035, backOut((lt - 0.9) / 0.5));
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), dg = pad2(cNum(s)), pw = m * 0.3, ph = m * 0.44, gap = m * 0.03, cy = H * 0.46, x0 = W / 2 - pw - gap / 2 - m * 0.12, sub = chapSub(s.key);
    fieldBg(R, ctx);
    [...dg].forEach((c, i) => {
      const k = backOut((lt - i * 0.12) / 0.5), cx = x0 + pw / 2 + i * (pw + gap); if (k <= 0) return;
      ctx.save(); ctx.translate(cx, cy); ctx.scale(1, k); ctx.fillStyle = FIELD.dark; rr(ctx, -pw / 2, -ph / 2, pw, ph, m * 0.02); ctx.fill();
      ctx.fillStyle = FIELD.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 400, ph * 0.86, F.cond); ctx.fillText(c, 0, ph * 0.035);
      ctx.fillStyle = FIELD.dark; ctx.fillRect(-pw / 2, -m * 0.003, pw, m * 0.006); ctx.restore();
    });
    ctx.fillStyle = FIELD.dark; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; font(ctx, 400, m * 0.24, bigF('field')); rise(ctx, cUnit(s), x0 + 2 * pw + gap + m * 0.03, cy + ph * 0.2, m * 0.24, easeOut((lt - 0.3) / 0.6));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); ctx.fillStyle = FIELD.white; font(ctx, 400, m * 0.034, F.cond); spaced(ctx, cMon(s), x0, cy - ph / 2 - m * 0.05, m * 0.012); ctx.restore();
    sticker(ctx, sub, W / 2, cy + ph / 2 + m * 0.09, m * 0.042, midF(F.sans), 800, FIELD.white, FIELD.dark, -0.02, backOut((lt - 0.45) / 0.5));
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), it = s.item, [n] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, W * 0.56, H * 0.64), cx = W / 2, cy = H * 0.47, rot = (n % 2 ? -1 : 1) * 0.02;
    fieldBg(R, ctx);
    ctx.save(); ctx.globalAlpha = clamp(lt / 0.2, 0, 1);
    pop(ctx, cx, cy, lerp(0.85, 1, backOut(lt / 0.55)), () => tag(ctx, m, w, h, (x, y, pw, ph) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, pw, ph); ctx.clip(); photo(ctx, s, lt, src, x, y, pw, ph); ctx.restore(); }), rot);
    ctx.restore();
    // 등번호
    const bw = m * 0.15, bh = m * 0.115;
    if (nLab(n)) pop(ctx, cx - w / 2 + m * 0.01, cy - h / 2 + m * 0.005, backOut((lt - 0.3) / 0.5), () => {
      ctx.fillStyle = FIELD.dark; ctx.fillRect(-bw / 2 + m * 0.008, -bh / 2 + m * 0.008, bw, bh); ctx.fillStyle = FIELD.white; ctx.fillRect(-bw / 2, -bh / 2, bw, bh);
      ctx.fillStyle = FIELD.dark; for (const [px, py] of [[-1, -1], [1, -1], [-1, 1], [1, 1]]) dot(ctx, px * (bw / 2 - m * 0.012), py * (bh / 2 - m * 0.012), m * 0.004);
      ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 400, bh * 0.72, F.cond); ctx.fillText(String(n), 0, bh * 0.04);
    }, -0.1);
    sticker(ctx, d ? mdOf(d) : mLab(s), cx + w / 2 - m * 0.1, cy + h / 2 + m * 0.012, m * 0.036, F.sans, 800, FIELD.dark, FIELD.white, -0.03, backOut((lt - 0.4) / 0.5));
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.02, cy + h / 2 - m * 0.05);
  },
};

/* ---------- 비눗방울 ---------- */
const BUB = { bg: '#BBAAF7', ink: '#35246F', white: '#FFFFFF', yellow: '#FFE680' };
function bubble(ctx, x, y, r, a = 1) {
  ctx.save(); ctx.globalAlpha *= a; ctx.fillStyle = 'rgba(255,255,255,.17)'; dot(ctx, x, y, r); ctx.strokeStyle = 'rgba(255,255,255,.85)'; ctx.lineWidth = Math.max(1.2, r * 0.045); ring(ctx, x, y, r);
  ctx.lineCap = 'round'; ctx.lineWidth = Math.max(1.5, r * 0.09); ring(ctx, x, y, r * 0.7, -2.5, -1.9); ctx.restore();
}
// 아래에서 위로 천천히 떠오르는 방울들
function bubbles(R, ctx, g, seed, n, k = 1) {
  const { W, H, m } = dims(R), r = rng(seed * 733 + 9);
  for (let i = 0; i < n; i++) {
    const rad = m * (0.02 + r() * 0.075), x0 = r() * W, sp = m * (0.012 + r() * 0.025), ph = r() * 1e3, span = H + rad * 4, y = H + rad * 2 - ((r() * span + g * sp) % span);
    bubble(ctx, x0 + Math.sin(g * 0.5 + ph) * m * 0.02, y, rad, k);
  }
}
function ringPhoto(ctx, t, x, y, r, b) { ctx.fillStyle = BUB.white; dot(ctx, x, y, r + b); ctx.save(); ctx.beginPath(); ctx.arc(x, y, r, 0, TAU); ctx.clip(); if (t) cover(ctx, t, x - r, y - r, 2 * r, 2 * r); else { ctx.fillStyle = '#d9d2f3'; ctx.fillRect(x - r, y - r, 2 * r, 2 * r); } ctx.restore(); }
const bubbleT = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), its = firsts(R, 3), lines = halves(S.opt.title).filter(Boolean);
    ctx.fillStyle = BUB.bg; ctx.fillRect(0, 0, W, H); bubbles(R, ctx, g, 4, 12, easeOut(lt / 0.8));
    const spots = [[W * 0.5, H * 0.79, m * 0.165], [W * 0.21, H * 0.64, m * 0.12], [W * 0.79, H * 0.62, m * 0.135]];
    its.forEach((it, i) => { const [x, y, r] = spots[i]; pop(ctx, x + Math.sin(g * 0.7 + i * 2) * m * 0.008, y + Math.cos(g * 0.9 + i) * m * 0.01, backOut((lt - 0.6 - i * 0.15) / 0.6), () => ringPhoto(ctx, i ? srcOf(it) : bigSrc(R, it), 0, 0, r, m * 0.012)); });
    ctx.fillStyle = BUB.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sizes = lines.map((t) => fitFont(ctx, t, bigF('bubble'), 400, m * 0.2, W * 0.8)), one = lines.length < 2; let y = H * (one ? 0.3 : 0.26) - sizes.reduce((a, b) => a + b, 0) * 0.52;
    lines.forEach((t, i) => { font(ctx, 400, sizes[i], bigF('bubble')); rise(ctx, t, W / 2, y + sizes[i] * 0.52, sizes[i], easeOut((lt - 0.2 - i * 0.15) / 0.8)); y += sizes[i] * 1.04; });
    sticker(ctx, S.opt.sub, W / 2, y + m * 0.05, m * 0.034, midF(FR), 400, BUB.white, BUB.ink, 0, backOut((lt - 0.9) / 0.5));
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), size = m * 0.4, cy = H * 0.46, sub = chapSub(s.key);
    ctx.fillStyle = BUB.bg; ctx.fillRect(0, 0, W, H); bubbles(R, ctx, g, s.month * 7 + 1, 11);
    pop(ctx, W / 2, cy, lerp(0.6, 1, backOut(lt / 0.7)), () => { bubble(ctx, 0, 0, m * 0.4); });
    ctx.fillStyle = BUB.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const fs = fitFont(ctx, cLab(s), bigF('bubble'), 400, size, m * 0.66); rise(ctx, cLab(s), W / 2, cy + fs * 0.03, fs, easeOut((lt - 0.1) / 0.7));
    sticker(ctx, sub, W / 2, cy + m * 0.4 + m * 0.03, m * 0.04, midF(FR), 400, BUB.white, BUB.ink, 0, backOut((lt - 0.45) / 0.5));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.6); ctx.fillStyle = BUB.ink; font(ctx, 400, m * 0.028, F.cond); spaced(ctx, cMon(s), W / 2, cy - size * 0.66, m * 0.014, 'center'); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), g = gtime(s, lt), it = s.item, d = dOf(it), [w, h] = boxOf(it, W * 0.58, H * 0.66), cx = W / 2, cy = H * 0.455, rad = m * 0.05, b = m * 0.014;
    ctx.fillStyle = BUB.bg; ctx.fillRect(0, 0, W, H); bubbles(R, ctx, g, (s.month || 1) * 7 + 3, 12);
    ctx.save(); ctx.globalAlpha = clamp(lt / 0.2, 0, 1);
    pop(ctx, cx, cy + Math.sin(g * 0.9) * m * 0.004, lerp(0.86, 1, backOut(lt / 0.6)), () => {
      ctx.fillStyle = BUB.white; rr(ctx, -w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b, rad + b); ctx.fill();
      ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, rad); ctx.clip(); photo(ctx, s, lt, src, -w / 2, -h / 2, w, h); ctx.restore();
    });
    ctx.restore();
    // 사진 앞을 지나는 작은 방울
    bubble(ctx, cx - w / 2 - m * 0.01 + Math.sin(g * 0.6) * m * 0.01, cy + h * 0.28 - ((g * m * 0.012) % (m * 0.1)), m * 0.045); bubble(ctx, cx + w / 2 + m * 0.005, cy - h * 0.3 + Math.cos(g * 0.7) * m * 0.012, m * 0.03);
    pop(ctx, cx - w / 2 + m * 0.02, cy - h / 2 + m * 0.02, backOut((lt - 0.3) / 0.5), () => { ctx.fillStyle = BUB.yellow; dot(ctx, 0, 0, m * 0.062); ctx.fillStyle = BUB.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 400, m * 0.046, bigF('bubble')); ctx.fillText(`${s.month || ''}월`, 0, m * 0.003); }, -0.12);
    sticker(ctx, d ? `${mdOf(d)} ${WD[d.getDay()]}` : S.opt.sub, cx, cy + h / 2 + b + m * 0.01, m * 0.034, midF(FR), 400, BUB.white, BUB.ink, 0, backOut((lt - 0.4) / 0.5));
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.03, cy + h / 2 - m * 0.04);
  },
};

/* ---------- 모눈 노트 ---------- */
const GRID = { bg: '#FBFBFA', line: '#DADDE2', ink: '#101216', gray: '#7A7F87', acc: '#FF4A1C' };
const SCHOOL = [3, 4, 5, 6, 7, 8, 9, 10, 11, 12, 1, 2];
// 가로 16칸(16:9 에서는 세로 9칸)의 모눈. k: 선이 그어지는 정도
function gridBg(R, ctx, k = 1) {
  const { W, H } = R, c = W / 16, lw = px1(R, 1.4); ctx.fillStyle = GRID.bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = GRID.line;
  for (let i = 1; i < 16; i++) ctx.fillRect(i * c - lw / 2, 0, lw, H * easeOut(k * 1.3 - i * 0.018));
  for (let j = 1; j * c < H; j++) ctx.fillRect(0, j * c - lw / 2, W * easeOut(k * 1.3 - j * 0.03), lw);
  return c;
}
const gridT = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), c = gridBg(R, ctx, clamp(lt / 1, 0, 1)), its = firsts(R, 4), g = px1(R, 5);
    const cells = [[9, 1, 4, 3], [13, 1, 2, 2], [13, 3, 2, 3], [9, 4, 4, 2]];
    its.forEach((it, i) => { const [cx, cy, cw, ch] = cells[i], k = easeOut((lt - 0.45 - i * 0.13) / 0.6), t = i ? srcOf(it) : bigSrc(R, it); if (k <= 0 || !t) return; ctx.save(); ctx.beginPath(); ctx.rect(cx * c + g, cy * c + g, (cw * c - 2 * g) * k, ch * c - 2 * g); ctx.clip(); cover(ctx, t, cx * c + g, cy * c + g, cw * c - 2 * g, ch * c - 2 * g); ctx.restore(); });
    ctx.fillStyle = GRID.acc; const q = c * 0.5 * backOut((lt - 0.2) / 0.5); ctx.fillRect(c + (c * 0.5 - q) / 2, c + (c * 0.5 - q) / 2, q, q);
    ctx.fillStyle = GRID.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const [tl, ts, th] = titleFit(ctx, bigF('grid'), 700, c * 1.45, c * 7.3, c * 0.9); let ty = c * 4.45 - th / 2;
    tl.forEach((t, i) => { font(ctx, 700, ts[i], bigF('grid')); rise(ctx, t, c, ty + ts[i] * 0.55, ts[i], easeOut((lt - 0.35 - i * 0.14) / 0.8)); ty += ts[i] * 1.1; });
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.85) / 0.7); fitFont(ctx, S.opt.sub, F.sans, 500, c * 0.34, c * 7); ctx.fillText(S.opt.sub, c, ty + c * 0.32);
    ctx.fillStyle = GRID.gray; font(ctx, 500, c * 0.2, F.sans); spaced(ctx, 'ENDING CREDITS', c * 2, c * 1.25, c * 0.05); ctx.fillText(yearSpan(R), c, c * 7.5); ctx.textAlign = 'right'; const cnt = firsts(R, 999).length; ctx.fillText(`001 – ${pad3(cnt)}`, c * 15, c * 7.5); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), c = gridBg(R, ctx), sub = chapSub(s.key), num = s.year ? String(s.year) : String(s.month); let size = c * 5;
    ctx.fillStyle = GRID.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; font(ctx, 800, size, bigF('grid')); if (s.year) { size *= Math.min(1, (ctx.measureText('12').width + c * 1.5) / ctx.measureText(num).width); font(ctx, 800, size, bigF('grid')); }
    const nw = ctx.measureText(num).width; rise(ctx, num, c * 0.85, c * 3.6, size, easeOut(lt / 0.8));
    font(ctx, 700, c * 1.3, bigF('grid')); if (!s.year) rise(ctx, '월', c * 1.1 + nw, c * 4.75, c * 1.3, easeOut((lt - 0.2) / 0.7));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); const tx = Math.max(c * 9, c * 2.6 + nw);
    ctx.fillStyle = GRID.gray; font(ctx, 500, c * 0.2, F.sans); spaced(ctx, cMon(s), tx, c * 2.5, c * 0.05); ctx.textAlign = 'right'; ctx.fillText(cYear(s), c * 15, c * 2.5); ctx.textAlign = 'left';
    ctx.fillStyle = GRID.ink; fitFont(ctx, sub, midF(F.sans), 600, c * 0.5, c * 15 - tx); ctx.fillText(sub, tx, c * 3.5); ctx.restore();
    // 한 해의 열두 칸: 지나온 달은 옅게, 이번 달은 주황
    const cells = s.year ? ((R.plan && R.plan.segs) || []).filter((x) => x.kind === 'chapter' && x.year).slice(0, 12).map((x) => x.year) : SCHOOL, at = cells.indexOf(s.year || s.month), g = px1(R, 4);
    cells.forEach((mth, i) => {
      const k = easeOut((lt - 0.3 - i * 0.035) / 0.4); if (k <= 0) return; const x = c * (2 + i), y = c * 7; ctx.save(); ctx.globalAlpha = k;
      if (i === at) { ctx.fillStyle = GRID.acc; ctx.fillRect(x + g, y + g, c - 2 * g, c - 2 * g); } else if (i < at) { ctx.fillStyle = 'rgba(16,18,22,.07)'; ctx.fillRect(x + g, y + g, c - 2 * g, c - 2 * g); }
      ctx.fillStyle = i === at ? '#fff' : i < at ? GRID.ink : GRID.gray; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, i === at ? 700 : 500, c * 0.26, F.sans); ctx.fillText(s.year ? pad2(mth % 100) : String(mth), x + c / 2, y + c / 2); ctx.restore();
    });
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), c = gridBg(R, ctx), it = s.item, [n, total] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, c * 9.4, c * 5.9), x = W / 2 - w / 2, y = c * 4.3 - h / 2, k = easeOut(lt / 0.7), e = c * 0.2, lw = px1(R, 2);
    ctx.fillStyle = GRID.bg; ctx.fillRect(x - c * 0.12, y - c * 0.12, w + c * 0.24, h + c * 0.24);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w * k, h); ctx.clip(); photo(ctx, s, lt, src, x, y, w, h); ctx.restore();
    if (k < 1) { ctx.fillStyle = GRID.acc; ctx.fillRect(x + w * k - lw, y, lw * 2, h); }
    // 네 귀퉁이 맞춤 표
    ctx.fillStyle = GRID.ink; for (const [px, py] of [[x - e, y - e], [x + w + e, y - e], [x - e, y + h + e], [x + w + e, y + h + e]]) { ctx.fillRect(px - e * 0.6, py - lw / 2, e * 1.2, lw); ctx.fillRect(px - lw / 2, py - e * 0.6, lw, e * 1.2); }
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.3) / 0.6); ctx.textBaseline = 'middle'; const ty = y - c * 0.52, by = y + h + c * 0.62;
    ctx.fillStyle = GRID.gray; font(ctx, 500, c * 0.2, F.sans); ctx.textAlign = 'left'; spaced(ctx, nLab('NO. ' + pad3(n)), x + e, ty, c * 0.04); spaced(ctx, MON[s.month] || '', x + w - e, ty, c * 0.04, 'right');
    ctx.textAlign = 'right'; if (!capOn(R, s)) ctx.fillText(nLab(`${pad3(n)} / ${pad3(total)}`), x + w - e, by);
    const lab = d ? `${mdOf(d)} ${WD[d.getDay()]}` : mLab(s);
    if (!capOn(R, s) && lab) { ctx.fillStyle = GRID.acc; ctx.fillRect(x + e, by - c * 0.11, c * 0.22, c * 0.22); ctx.fillStyle = GRID.ink; ctx.textAlign = 'left'; font(ctx, 700, c * 0.36, F.sans); ctx.fillText(lab, x + e + c * 0.42, by); } ctx.restore();
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 민트 아침 ---------- */
const MINT = { bg: '#CDEBE1', deep: '#A9DCCD', ink: '#0E4741', white: '#FFFFFF' };
function mintBg(R, ctx, g, seed = 1) {
  const { W, H, m } = dims(R), r = rng(seed * 97 + 5); ctx.fillStyle = MINT.bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.strokeStyle = 'rgba(255,255,255,.8)'; ctx.lineWidth = Math.max(1.2, m * 0.0035);
  for (let i = 0; i < 3; i++) { const x = r() * W, y = r() * H, rad = m * (0.3 + r() * 0.35), ph = r() * 9; ring(ctx, x + Math.sin(g * 0.13 + ph) * m * 0.05, y + Math.cos(g * 0.11 + ph) * m * 0.04, rad); }
  ctx.restore();
}
const mint = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), hero = firsts(R, 1)[0], r = m * 0.3, cx = W * 0.72, cy = H * 0.5, k = easeOut((lt - 0.2) / 0.9), x0 = W * 0.07, tw = cx - r - x0 - m * 0.1, lines = halves(S.opt.title).filter(Boolean);
    mintBg(R, ctx, g, 2);
    ctx.fillStyle = MINT.deep; dot(ctx, cx + m * 0.05, cy + m * 0.045, r * k);
    if (k > 0) { ctx.save(); ctx.beginPath(); ctx.arc(cx, cy, r * k, 0, TAU); ctx.clip(); const t = hero && bigSrc(R, hero); if (t) cover(ctx, t, cx - r, cy - r, 2 * r, 2 * r, 1.03 + 0.05 * smooth(lt / s.dur)); else { ctx.fillStyle = MINT.deep; ctx.fillRect(cx - r, cy - r, 2 * r, 2 * r); } ctx.restore(); }
    ctx.save(); ctx.strokeStyle = MINT.white; ctx.lineWidth = Math.max(1.5, m * 0.006); ctx.lineCap = 'round'; ring(ctx, cx, cy, r * 1.12, -Math.PI / 2, -Math.PI / 2 + TAU * easeOut((lt - 0.4) / 1.3)); ctx.restore();
    ctx.fillStyle = MINT.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const sizes = lines.map((t) => fitFont(ctx, t, bigF('mint'), 700, m * 0.135, tw)); let y = H * 0.47 - sizes.reduce((a, b) => a + b, 0) * 0.6;
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.7) / 0.7); font(ctx, 'italic 400', m * 0.046, F.it); ctx.fillText('Ending Credits', x0, y - m * 0.045); ctx.restore();
    lines.forEach((t, i) => { font(ctx, 700, sizes[i], bigF('mint')); rise(ctx, t, x0, y + sizes[i] * 0.6, sizes[i], easeOut((lt - 0.3 - i * 0.15) / 0.9)); y += sizes[i] * 1.2; });
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.95) / 0.7); fitFont(ctx, S.opt.sub, F.sans, 500, m * 0.03, tw); ctx.fillText(S.opt.sub, x0, y + m * 0.05); font(ctx, 500, m * 0.022, F.sans); ctx.fillText(yearSpan(R), x0, y + m * 0.1); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), r = m * 0.33, cx = W / 2, cy = H * 0.46, size = m * 0.25, sub = chapSub(s.key);
    mintBg(R, ctx, g, s.month + 3);
    ctx.fillStyle = MINT.deep; dot(ctx, cx + m * 0.045, cy + m * 0.04, r * easeOut(lt / 0.8));
    ctx.save(); ctx.strokeStyle = MINT.white; ctx.lineWidth = Math.max(1.5, m * 0.007); ctx.lineCap = 'round'; ring(ctx, cx, cy, r, -Math.PI / 2, -Math.PI / 2 + TAU * easeOut(lt / 1.2)); ctx.restore();
    ctx.fillStyle = MINT.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 700, size, bigF('mint')); cRise(ctx, s, cx, cy + size * 0.06, size, easeOut((lt - 0.1) / 0.8));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.45) / 0.6); font(ctx, 'italic 400', m * 0.05, F.it); ctx.fillText(cap1(cMon(s)), cx, cy - size * 0.72);
    fitFont(ctx, sub, midF(F.batang), 700, m * 0.046, W * 0.7); ctx.fillText(sub, cx, cy + r + m * 0.085); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), g = gtime(s, lt), it = s.item, [n] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, W * 0.52, H * 0.68), cx = W * 0.43, cy = H * 0.5, rad = m * 0.016, k = easeOut(lt / 0.8), cr = Math.max(h, w * 0.8) * 0.56, ox = cx + w * 0.3, oy = cy - h * 0.06;
    mintBg(R, ctx, g, (s.month || 1) + 11);
    ctx.fillStyle = MINT.deep; dot(ctx, ox, oy, cr * lerp(0.9, 1, k));
    ctx.save(); ctx.strokeStyle = MINT.white; ctx.lineWidth = Math.max(1.5, m * 0.006); ctx.lineCap = 'round'; ring(ctx, ox, oy, cr * 1.09, -1 + g * 0.04, -1 + g * 0.04 + TAU * easeOut(lt / 1.2)); ctx.restore();
    ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate(0, (1 - k) * m * 0.03); rr(ctx, cx - w / 2, cy - h / 2, w, h, rad); ctx.clip(); photo(ctx, s, lt, src, cx - w / 2, cy - h / 2, w, h); ctx.restore();
    const tx = cx + w / 2 + m * 0.07; ctx.save(); ctx.globalAlpha = easeOut((lt - 0.35) / 0.6); ctx.fillStyle = MINT.ink; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    font(ctx, 'italic 400', m * 0.042, F.it); ctx.fillText(nLab('No. ' + n), tx, cy + h / 2 - m * 0.125);
    font(ctx, 700, m * 0.052, bigF('mint')); ctx.fillText(d ? mdOf(d) : mLab(s), tx, cy + h / 2 - m * 0.06);
    if (d) { font(ctx, 500, m * 0.024, F.sans); ctx.fillText(WD[d.getDay()], tx, cy + h / 2 - m * 0.012); } ctx.restore();
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.02, cy + h / 2 - m * 0.025);
  },
};

/* ---------- 파란 잉크 ---------- */
const INK = { bg: '#F7F8FC', blue: '#2638E0', pale: '#D9DEFF', white: '#FFFFFF' };
// 톱니 딱지(뾰족한 끝이 n 개)
function burst(ctx, cx, cy, r, n, q, rot) { ctx.beginPath(); for (let i = 0; i < n * 2; i++) { const a = rot + (i * Math.PI) / n, rad = i % 2 ? r * q : r; ctx.lineTo(cx + Math.cos(a) * rad, cy + Math.sin(a) * rad); } ctx.closePath(); ctx.fill(); }
function inkBand(R, ctx, left, right, mid) {
  const { W, H, m } = dims(R), bh = H * 0.115, y = H - bh; ctx.fillStyle = INK.blue; ctx.fillRect(0, y, W, bh);
  ctx.fillStyle = INK.white; ctx.textBaseline = 'middle'; font(ctx, 600, m * 0.03, F.sans); ctx.textAlign = 'left'; ctx.fillText(left || '', W * 0.05, y + bh * 0.52); ctx.textAlign = 'right'; ctx.fillText(right || '', W * 0.95, y + bh * 0.52);
  if (mid) { ctx.textAlign = 'center'; fitFont(ctx, mid, F.sans, 700, m * 0.04, W * 0.5); ctx.fillText(mid, W / 2, y + bh * 0.52); }
}
const ink = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), hero = firsts(R, 1)[0], cx = W * 0.25, cy = H * 0.44, r = m * 0.33, x0 = W * 0.47, tw = W * 0.47, lines = halves(S.opt.title).filter(Boolean);
    ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H);
    pop(ctx, cx, cy, backOut((lt - 0.1) / 0.7), () => {
      ctx.fillStyle = INK.blue; burst(ctx, 0, 0, r, 16, 0.86, g * 0.12);
      const pr = r * 0.66, t = hero && bigSrc(R, hero); ctx.save(); ctx.beginPath(); ctx.arc(0, 0, pr, 0, TAU); ctx.clip(); if (t) cover(ctx, t, -pr, -pr, 2 * pr, 2 * pr); else { ctx.fillStyle = INK.pale; ctx.fillRect(-pr, -pr, 2 * pr, 2 * pr); } ctx.restore();
    });
    ctx.fillStyle = INK.blue; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const sizes = lines.map((t) => fitFont(ctx, t, bigF('ink'), 900, m * 0.15, tw)); let y = H * 0.42 - sizes.reduce((a, b) => a + b, 0) * 0.6;
    lines.forEach((t, i) => { font(ctx, 900, sizes[i], bigF('ink')); rise(ctx, t, x0, y + sizes[i] * 0.6, sizes[i], easeOut((lt - 0.3 - i * 0.15) / 0.9)); y += sizes[i] * 1.2; });
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.9) / 0.7); ctx.fillRect(x0, y + m * 0.02, m * 0.07, px1(R, 3)); fitFont(ctx, S.opt.sub, F.sans, 600, m * 0.034, tw); ctx.fillText(S.opt.sub, x0, y + m * 0.075); ctx.restore();
    inkBand(R, ctx, yearSpan(R), 'ENDING CREDITS');
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), r = m * 0.36, cx = W / 2, cy = H * 0.445, size = m * 0.24;
    ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H);
    pop(ctx, cx, cy, lerp(0.7, 1, backOut(lt / 0.7)), () => { ctx.fillStyle = INK.blue; burst(ctx, 0, 0, r, 18, 0.87, g * 0.12); });
    ctx.fillStyle = INK.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 900, size, bigF('ink')); cRise(ctx, s, cx, cy + size * 0.04, size, easeOut((lt - 0.15) / 0.7));
    inkBand(R, ctx, cMon(s), cYear(s), chapSub(s.key));
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), g = gtime(s, lt), it = s.item, [n, total] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, W * 0.56, H * 0.62), x = W / 2 - w / 2, y = H * 0.435 - h / 2, o = m * 0.028, k = easeOut(lt / 0.7);
    ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.fillStyle = INK.pale; ctx.fillRect(x + o * k, y + o * k, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); photo(ctx, s, lt, src, x, y, w, h); ctx.restore();
    ctx.strokeStyle = INK.blue; ctx.lineWidth = Math.max(2, m * 0.006); ctx.strokeRect(x, y, w, h); ctx.restore();
    const bn = d ? String(d.getDate()) : nLab(n);
    if (bn) pop(ctx, x + w - m * 0.005, y + m * 0.01, backOut((lt - 0.3) / 0.55), () => {
      ctx.fillStyle = INK.blue; burst(ctx, 0, 0, m * 0.085, 12, 0.82, g * 0.2);
      ctx.fillStyle = INK.white; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 400, m * 0.07, F.cond); ctx.fillText(bn, 0, m * 0.004);
    });
    inkBand(R, ctx, d ? `${mdOf(d)} ${WD[d.getDay()]}` : mLab(s), nLab(`${n} / ${total}`));
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 별자리 ---------- */
const STAR = { bg: '#0A0F24', cream: '#F2E9D0', gold: '#E6C36A' };
function starBg(R, ctx, g, seed = 1) {
  const { W, H, m } = dims(R), r = rng(seed * 311 + 7); ctx.drawImage(R.tex('star'), 0, 0);
  // 깜박이는 별 몇 개
  ctx.save(); ctx.fillStyle = STAR.cream; for (let i = 0; i < 9; i++) { const x = r() * W, y = r() * H, a = 0.35 + 0.65 * Math.abs(Math.sin(g * (0.5 + r()) + r() * 9)); ctx.globalAlpha = a; ctx.save(); ctx.translate(x, y); star4(ctx, m * (0.006 + r() * 0.008)); ctx.restore(); } ctx.restore();
}
// 숫자를 별자리처럼 잇는 점(가로 0~1, 세로 0~2)
const DIGIT = {
  0: [[0, 0], [1, 0], [1, 2], [0, 2], [0, 0]], 1: [[0.15, 0.45], [0.6, 0], [0.6, 2]], 2: [[0, 0], [1, 0], [1, 1], [0, 1], [0, 2], [1, 2]], 3: [[0, 0], [1, 0], [1, 1], [0.25, 1], [1, 1], [1, 2], [0, 2]],
  4: [[0, 0], [0, 1], [1, 1], [1, 0], [1, 2]], 5: [[1, 0], [0, 0], [0, 1], [1, 1], [1, 2], [0, 2]], 6: [[1, 0], [0, 0], [0, 2], [1, 2], [1, 1], [0, 1]], 7: [[0, 0], [1, 0], [0.4, 2]],
  8: [[0, 1], [0, 0], [1, 0], [1, 2], [0, 2], [0, 1], [1, 1]], 9: [[1, 1], [0, 1], [0, 0], [1, 0], [1, 2], [0, 2]],
};
const star = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), its = firsts(R, 3), x0 = W * 0.06;
    starBg(R, ctx, g, 2);
    const pts = [[0.3, 0.5], [0.44, 0.3], [0.57, 0.46], [0.7, 0.22], [0.83, 0.4], [0.94, 0.62]].map(([x, y]) => [x * W, y * H]), seen = link(ctx, pts, (lt - 0.2) / 1.5, px1(R, 2), STAR.cream, m * 0.007);
    [1, 3, 4].forEach((pi, i) => {
      const it = its[i]; if (!it || seen <= pi) return; const [x, y] = pts[pi], r = m * (i === 1 ? 0.115 : 0.09), t = i === 1 ? bigSrc(R, it) : srcOf(it), at = 0.2 + (pi / (pts.length - 1)) * 1.5;
      pop(ctx, x, y, backOut((lt - at + 0.15) / 0.5), () => { ctx.save(); ctx.beginPath(); ctx.arc(0, 0, r, 0, TAU); ctx.clip(); if (t) cover(ctx, t, -r, -r, 2 * r, 2 * r); ctx.restore(); ctx.strokeStyle = STAR.cream; ctx.lineWidth = px1(R, 2.4); ring(ctx, 0, 0, r + m * 0.01); });
    });
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = STAR.cream; const [tl, ts, th] = titleFit(ctx, bigF('star'), 700, m * 0.13, W * 0.6, m * 0.085, 1.2), top = H * 0.83 - th; let ty = top;
    tl.forEach((t, i) => { font(ctx, 700, ts[i], bigF('star')); rise(ctx, t, x0, ty + ts[i] * 0.6, ts[i], easeOut((lt - 0.4 - i * 0.14) / 0.9)); ty += ts[i] * 1.2; });
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.9) / 0.7); ctx.fillStyle = STAR.gold; font(ctx, 'italic 400', m * 0.046, F.it); ctx.fillText('Ending Credits', x0, top - m * 0.03);
    ctx.fillStyle = STAR.cream; ctx.globalAlpha *= 0.75; fitFont(ctx, S.opt.sub, F.sans, 400, m * 0.03, W * 0.5); ctx.fillText(S.opt.sub, x0, ty + m * 0.035); ctx.textAlign = 'right'; font(ctx, 400, m * 0.024, F.sans); ctx.fillText(yearSpan(R), W * 0.94, ty + m * 0.035); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), dg = [...cNum(s)], dw = m * 0.2, dh = m * 0.42, gap = m * 0.12, ws = m * 0.2, total = dg.length * dw + (dg.length - 1) * gap + m * 0.07 + ws, x0 = W / 2 - total / 2, y0 = H * 0.44 - dh / 2, sub = chapSub(s.key), r = rng(s.month * 53 + 1);
    starBg(R, ctx, g, s.month + 5);
    dg.forEach((c, i) => { const pts = (DIGIT[c] || DIGIT[0]).map(([x, y]) => [x0 + i * (dw + gap) + (x + (r() - 0.5) * 0.14) * dw + (1 - y / 2) * dw * 0.12, y0 + ((y + (r() - 0.5) * 0.1) / 2) * dh]); link(ctx, pts, (lt - i * 0.25) / 1, px1(R, 3), STAR.cream, m * 0.013, 0.85); });
    ctx.fillStyle = STAR.cream; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; font(ctx, 700, ws, bigF('star')); rise(ctx, cUnit(s), x0 + total - ws, y0 + dh - ws * 0.42, ws, easeOut((lt - 0.4) / 0.7));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.6); ctx.textAlign = 'center'; ctx.fillStyle = STAR.gold; font(ctx, 'italic 400', m * 0.05, F.it); ctx.fillText(cap1(cMon(s)), W / 2, y0 - m * 0.09);
    ctx.fillStyle = STAR.cream; fitFont(ctx, sub, midF(F.batang), 400, m * 0.046, W * 0.7); ctx.fillText(sub, W / 2, y0 + dh + m * 0.11); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), g = gtime(s, lt), it = s.item, [n] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, W * 0.56, H * 0.64), x = W / 2 - w / 2, y = H * 0.45 - h / 2, k = easeOut(lt / 0.8), r = rng((n || 1) * 71 + 3), e = m * 0.014;
    starBg(R, ctx, g, (s.month || 1) + 17);
    const pts = [[0.04, 0.62 + r() * 0.2], [0.12, 0.2 + r() * 0.2], [0.2, 0.5 + r() * 0.1], [0.82, 0.3 + r() * 0.2], [0.9, 0.12 + r() * 0.15], [0.97, 0.5 + r() * 0.25]].map(([px, py]) => [px * W, py * H]); link(ctx, pts, lt / 1.2, px1(R, 2), STAR.cream, m * 0.007);
    ctx.fillStyle = STAR.bg; ctx.fillRect(x - e, y - e, w + 2 * e, h + 2 * e);
    ctx.save(); ctx.globalAlpha = clamp(k * 1.5, 0, 1); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); photo(ctx, s, lt, src, x, y, w, h); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.9 * k; ctx.strokeStyle = STAR.cream; ctx.lineWidth = px1(R, 1.6); ctx.strokeRect(x - e, y - e, w + 2 * e, h + 2 * e); ctx.restore();
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.35) / 0.6); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = STAR.cream; font(ctx, 700, m * 0.04, bigF('star')); ctx.fillText(d ? mdOf(d) : mLab(s), x - e, y + h + e + m * 0.058);
    ctx.textAlign = 'right'; ctx.fillStyle = STAR.gold; font(ctx, 'italic 400', m * 0.042, F.it); ctx.fillText(nLab('No. ' + n), x + w + e, y + h + e + m * 0.058); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 네온 라임 ---------- */
const NEON = { bg: '#1A0B38', mid: '#34186E', lime: '#C9FF3A', lilac: '#E9E0FF' };
// 귀퉁이에서 흩어지는 네모 점들(sx, sy: 퍼지는 쪽)
function pixels(ctx, x, y, c, sx, sy, seed, col, k = 1) {
  const r = rng(seed * 131 + 11); ctx.fillStyle = col;
  for (let i = 0; i < 7; i++) for (let j = 0; j < 5; j++) { const far = (i / 7 + j / 5) / 2; if (r() > 1.05 - far * 1.5 && far > 0.12) continue; if (far > k) continue; ctx.fillRect(x + sx * i * c - (sx < 0 ? c : 0), y + sy * j * c - (sy < 0 ? c : 0), c * 0.999, c * 0.999); }
}
const neon = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), hero = firsts(R, 1)[0], lines = halves(S.opt.title).filter(Boolean), x0 = W * 0.05, pw = W * 0.3, ph = H * 0.56, px = W * 0.645, py = H * 0.17, k = easeOut((lt - 0.4) / 0.8), o = m * 0.024;
    ctx.fillStyle = NEON.bg; ctx.fillRect(0, 0, W, H);
    pixels(ctx, W, H, m * 0.045, -1, -1, 3, NEON.mid, easeOut(lt / 0.9)); pixels(ctx, 0, 0, m * 0.045, 1, 1, 8, NEON.mid, easeOut(lt / 0.9));
    ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate((1 - k) * m * 0.12, 0); ctx.fillStyle = NEON.lime; ctx.fillRect(px - o, py + o, pw, ph); pic(ctx, hero && bigSrc(R, hero), px, py, pw, ph, 0); ctx.restore();
    ctx.fillStyle = NEON.lime; ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
    const sizes = lines.map((t) => fitFont(ctx, t, bigF('neon'), 400, m * 0.3, W * 0.55)); let y = H * 0.44 - sizes.reduce((a, b) => a + b, 0) * 0.5;
    lines.forEach((t, i) => { font(ctx, 400, sizes[i], bigF('neon')); rise(ctx, t, x0, y + sizes[i] * 0.5, sizes[i], easeOut((lt - 0.15 - i * 0.14) / 0.75)); y += sizes[i] * 1.0; });
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.9) / 0.7); ctx.fillStyle = NEON.lilac; fitFont(ctx, S.opt.sub, F.sans, 600, m * 0.034, W * 0.5); ctx.fillText(S.opt.sub, x0, y + m * 0.06);
    font(ctx, 400, m * 0.028, F.cond); spaced(ctx, 'ENDING CREDITS', x0, H * 0.1, m * 0.012); spaced(ctx, yearSpan(R), px + pw, py + ph + o + m * 0.05, m * 0.006, 'right'); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), size = m * 0.58, x0 = W * 0.05, sub = chapSub(s.key);
    ctx.fillStyle = NEON.lime; ctx.fillRect(0, 0, W, H); pixels(ctx, W, H, m * 0.06, -1, -1, s.month + 2, NEON.bg, easeOut(lt / 0.8));
    ctx.fillStyle = NEON.bg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; font(ctx, 400, size, bigF('neon')); cRise(ctx, s, x0, H * 0.5, size, easeOut(lt / 0.7));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); font(ctx, 400, m * 0.04, F.cond); spaced(ctx, cMon(s), x0 + m * 0.01, H * 0.11, m * 0.016); spaced(ctx, cYear(s), W * 0.95, H * 0.11, m * 0.016, 'right'); ctx.restore();
    ctx.save(); font(ctx, 800, m * 0.042, midF(F.sans)); const sw = Math.min(W * 0.6, ctx.measureText(sub).width + m * 0.063); ctx.restore();
    sticker(ctx, sub, x0 + sw / 2 + m * 0.01, H * 0.87, m * 0.042, midF(F.sans), 800, NEON.bg, NEON.lime, 0, backOut((lt - 0.45) / 0.5));
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), it = s.item, [n, total] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, W * 0.56, H * 0.66), x = W / 2 - w / 2, y = H * 0.485 - h / 2, k = easeOut(lt / 0.7), o = m * 0.022, word = MON[s.month] || 'CLASS';
    ctx.fillStyle = NEON.bg; ctx.fillRect(0, 0, W, H);
    // 뒤에서 흐르는 테두리 글자
    ctx.save(); font(ctx, 400, H * 0.62, F.cond); ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.strokeStyle = NEON.mid; ctx.lineWidth = Math.max(2, m * 0.006); ctx.lineJoin = 'round'; const ww = ctx.measureText(word + '  ').width, off = (gtime(s, lt) * m * 0.035) % ww;
    for (let tx = -off; tx < W; tx += ww) ctx.strokeText(word, tx, H * 0.53); ctx.restore();
    ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate(0, (1 - k) * m * 0.04); ctx.fillStyle = NEON.lime; ctx.fillRect(x - o, y + o, w, h);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip(); photo(ctx, s, lt, src, x, y, w, h); ctx.restore();
    pixels(ctx, x + w, y + h, m * 0.022, 1, -1, n + 4, NEON.lime, easeOut((lt - 0.2) / 0.7)); ctx.restore();
    // 날짜 딱지
    const tk = easeOut((lt - 0.3) / 0.5), txt = d ? `${pad2(d.getMonth() + 1)}.${pad2(d.getDate())}` : mLab(s) && pad2(s.month || 0), th = m * 0.07;
    if (txt) { ctx.save(); font(ctx, 400, th * 0.72, F.cond); const tw = ctx.measureText(txt).width + th * 0.7; ctx.beginPath(); ctx.rect(x - o, y - th * 0.55, tw * tk, th); ctx.clip(); ctx.fillStyle = NEON.lime; ctx.fillRect(x - o, y - th * 0.55, tw, th);
    ctx.fillStyle = NEON.bg; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillText(txt, x - o + th * 0.35, y - th * 0.02); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); ctx.fillStyle = NEON.lilac; ctx.textBaseline = 'middle'; font(ctx, 400, m * 0.028, F.cond); spaced(ctx, nLab(`${pad3(n)} / ${pad3(total)}`), x + w, y + h + o + m * 0.04, m * 0.006, 'right'); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 와인빛 저녁 ---------- */
const WINE = { bg: '#571523', deep: '#47101B', cream: '#F4E4C9', gold: '#E2A545' };
// 위가 둥근 아치 창
function arch(ctx, x, y, w, h, r = Math.min(w / 2, h * 0.5)) { ctx.beginPath(); ctx.moveTo(x, y + h); ctx.lineTo(x, y + r); ctx.arc(x + r, y + r, r, Math.PI, 1.5 * Math.PI); ctx.lineTo(x + w - r, y); ctx.arc(x + w - r, y + r, r, 1.5 * Math.PI, TAU); ctx.lineTo(x + w, y + h); ctx.closePath(); }
const wine = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), hero = firsts(R, 1)[0], w = m * 0.44, h = m * 0.64, x = W / 2 - w / 2, y = H * 0.46 - h / 2, k = easeOut((lt - 0.15) / 1), e = m * 0.018, lines = halves(S.opt.title).filter(Boolean), side = x - e - W * 0.05 - m * 0.05;
    ctx.fillStyle = WINE.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = WINE.deep; arch(ctx, x, y, w, h); ctx.fill();
    ctx.save(); arch(ctx, x, y, w, h); ctx.clip(); ctx.beginPath(); ctx.rect(x, y + h * (1 - k), w, h * k); ctx.clip(); const t = hero && bigSrc(R, hero); if (t) cover(ctx, t, x, y, w, h, 1.03 + 0.05 * smooth(lt / s.dur)); ctx.restore();
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.8); ctx.strokeStyle = WINE.gold; ctx.lineWidth = px1(R, 2.6); arch(ctx, x - e, y - e, w + 2 * e, h + e, w / 2 + e); ctx.stroke(); ctx.restore();
    ctx.fillStyle = WINE.cream; ctx.textBaseline = 'middle';
    if (lines.length > 1) {
      const fs = Math.min(...lines.map((tx) => fitFont(ctx, tx, bigF('wine'), 700, m * 0.125, side))); font(ctx, 700, fs, bigF('wine'));
      ctx.textAlign = 'right'; rise(ctx, lines[0], x - e - m * 0.05, H * 0.46, fs, easeOut((lt - 0.4) / 0.9)); ctx.textAlign = 'left'; rise(ctx, lines[1], x + w + e + m * 0.05, H * 0.46, fs, easeOut((lt - 0.55) / 0.9));
    } else { const fs = fitFont(ctx, lines[0] || '', bigF('wine'), 700, m * 0.125, side); ctx.textAlign = 'right'; rise(ctx, lines[0] || '', x - e - m * 0.05, H * 0.46, fs, easeOut((lt - 0.4) / 0.9)); }
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.9) / 0.7); ctx.textAlign = 'center'; ctx.fillStyle = WINE.gold; font(ctx, 'italic 400', m * 0.044, F.it); ctx.fillText('Ending Credits', W / 2, H * 0.075);
    ctx.fillStyle = WINE.cream; fitFont(ctx, S.opt.sub, midF(F.batang), 700, m * 0.034, W * 0.6); ctx.fillText(S.opt.sub, W / 2, y + h + m * 0.065);
    const fy = fyOf(R); if (fy) { font(ctx, 'italic 400', m * 0.05, F.it); ctx.textAlign = 'left'; ctx.fillText(String(fy), W * 0.05, H * 0.9); ctx.textAlign = 'right'; ctx.fillText(String(lyOf(R) + 1), W * 0.95, H * 0.9); } ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), w = m * 0.5, h = m * 0.7, x = W / 2 - w / 2, y = H * 0.49 - h / 2, k = easeOut(lt / 0.9), size = m * 0.21, sub = chapSub(s.key);
    ctx.fillStyle = WINE.bg; ctx.fillRect(0, 0, W, H);
    ctx.save(); arch(ctx, x, y, w, h); ctx.clip(); ctx.fillStyle = WINE.deep; ctx.fillRect(x, y + h * (1 - k), w, h * k); ctx.restore();
    ctx.save(); ctx.globalAlpha = clamp(k * 1.4, 0, 1); ctx.strokeStyle = WINE.gold; ctx.lineWidth = px1(R, 2.6); arch(ctx, x, y, w, h); ctx.stroke(); ctx.restore();
    ctx.fillStyle = WINE.cream; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 700, size, bigF('wine')); cRise(ctx, s, W / 2, y + h * 0.5, size, easeOut((lt - 0.15) / 0.8));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.45) / 0.6); ctx.fillStyle = WINE.gold; font(ctx, 'italic 400', m * 0.05, F.it); ctx.fillText(cap1(cMon(s)), W / 2, y + h * 0.27); ctx.fillRect(W / 2 - m * 0.03, y + h * 0.69, m * 0.06, px1(R, 2));
    ctx.fillStyle = WINE.cream; fitFont(ctx, sub, midF(F.batang), 700, m * 0.036, w * 0.82); ctx.fillText(sub, W / 2, y + h * 0.79); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), it = s.item, [n] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, W * 0.54, H * 0.7, 0.72, 1.5), x = W / 2 - w / 2, y = H * 0.445 - h / 2, r = Math.min(w / 2, h * 0.4), k = easeOut(lt / 0.9), e = m * 0.016;
    ctx.fillStyle = WINE.bg; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = WINE.deep; arch(ctx, x, y, w, h, r); ctx.fill();
    ctx.save(); arch(ctx, x, y, w, h, r); ctx.clip(); ctx.beginPath(); ctx.rect(x, y + h * (1 - k), w, h * k); ctx.clip(); photo(ctx, s, lt, src, x, y, w, h); ctx.restore();
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.2) / 0.7); ctx.strokeStyle = WINE.gold; ctx.lineWidth = px1(R, 2.6); arch(ctx, x - e, y - e, w + 2 * e, h + e, r + e); ctx.stroke(); ctx.restore();
    const ty = y + h + m * 0.075, txt = d ? mdOf(d) : mLab(s);
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); ctx.textBaseline = 'middle'; ctx.textAlign = 'center'; ctx.fillStyle = WINE.cream; font(ctx, 700, m * 0.042, bigF('wine')); const tw = ctx.measureText(txt).width; ctx.fillText(txt, W / 2, ty);
    ctx.fillStyle = WINE.gold; if (txt) { ctx.fillRect(W / 2 - tw / 2 - m * 0.11, ty, m * 0.08, px1(R, 2)); ctx.fillRect(W / 2 + tw / 2 + m * 0.03, ty, m * 0.08, px1(R, 2)); } else ctx.fillRect(W / 2 - m * 0.08, ty, m * 0.16, px1(R, 2));
    font(ctx, 'italic 400', m * 0.04, F.it); ctx.textAlign = 'left'; ctx.fillText(nLab('No. ' + n), W * 0.05, H * 0.9); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 숲속 캠프 ---------- */
const FOR = { bg: '#153F2F', dark: '#0E2C21', mid: '#1F553F', pink: '#FFA9CB', cream: '#F5ECDC' };
function pine(ctx, x, base, w, h) { ctx.beginPath(); ctx.moveTo(x, base - h); ctx.lineTo(x + w * 0.34, base - h * 0.55); ctx.lineTo(x + w * 0.2, base - h * 0.55); ctx.lineTo(x + w * 0.5, base); ctx.lineTo(x - w * 0.5, base); ctx.lineTo(x - w * 0.2, base - h * 0.55); ctx.lineTo(x - w * 0.34, base - h * 0.55); ctx.closePath(); ctx.fill(); }
function forestBg(R, ctx, g, seed = 1, k = 1) {
  const { W, H, m } = dims(R), r = rng(seed * 577 + 3); ctx.fillStyle = FOR.bg; ctx.fillRect(0, 0, W, H);
  ctx.save(); ctx.fillStyle = FOR.cream; for (let i = 0; i < 7; i++) { const x = r() * W, y = r() * H * 0.45; ctx.globalAlpha = 0.3 + 0.6 * Math.abs(Math.sin(g * (0.4 + r()) + r() * 9)); ctx.save(); ctx.translate(x, y); star4(ctx, m * (0.007 + r() * 0.007)); ctx.restore(); } ctx.restore();
  const rise2 = (1 - k) * m * 0.12;
  ctx.fillStyle = FOR.mid; for (let x = -m * 0.05; x < W + m * 0.1; x += m * (0.11 + r() * 0.07)) pine(ctx, x, H + rise2, m * (0.13 + r() * 0.05), m * (0.2 + r() * 0.13));
  ctx.fillStyle = FOR.dark; for (let x = -m * 0.02; x < W + m * 0.1; x += m * (0.13 + r() * 0.1)) pine(ctx, x, H + rise2 * 1.6, m * (0.12 + r() * 0.05), m * (0.11 + r() * 0.09));
}
function card(ctx, m, w, h, draw) { const b = m * 0.014; ctx.fillStyle = 'rgba(8,24,18,.45)'; ctx.fillRect(-w / 2 - b + m * 0.012, -h / 2 - b + m * 0.016, w + 2 * b, h + 2 * b); ctx.fillStyle = FOR.cream; ctx.fillRect(-w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b); draw(-w / 2, -h / 2, w, h); }
const forest = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), hero = firsts(R, 1)[0], lines = halves(S.opt.title).filter(Boolean), tx = W * 0.32;
    forestBg(R, ctx, g, 2, easeOut(lt / 0.9));
    ctx.fillStyle = FOR.pink; dot(ctx, W * 0.9, H * 0.17 + (1 - easeOut(lt / 1.2)) * m * 0.1, m * 0.08);
    const t = hero && bigSrc(R, hero), w = m * 0.5, h = m * 0.38;
    pop(ctx, W * 0.77, H * 0.5, backOut((lt - 0.6) / 0.6), () => card(ctx, m, w, h, (x, y, pw, ph) => { if (t) cover(ctx, t, x, y, pw, ph); }), 0.06 + Math.sin(g * 0.8) * 0.006);
    ctx.save(); ctx.translate(tx, H * 0.4); ctx.rotate(-0.045); ctx.fillStyle = FOR.pink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const sizes = lines.map((l) => fitFont(ctx, l, bigF('forest'), 700, m * 0.26, W * 0.42)); let y = -sizes.reduce((a, b) => a + b, 0) * 0.45;
    lines.forEach((l, i) => { font(ctx, 700, sizes[i], bigF('forest')); rise(ctx, l, 0, y + sizes[i] * 0.45, sizes[i], easeOut((lt - 0.2 - i * 0.15) / 0.8)); y += sizes[i] * 0.9; });
    ctx.globalAlpha = easeOut((lt - 0.9) / 0.7); ctx.fillStyle = FOR.cream; fitFont(ctx, S.opt.sub, F.sans, 600, m * 0.034, W * 0.5); ctx.fillText(S.opt.sub, 0, y + m * 0.06); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.85 * easeOut((lt - 1) / 0.7); ctx.fillStyle = FOR.cream; ctx.textBaseline = 'middle'; font(ctx, 400, m * 0.026, F.cond); spaced(ctx, 'ENDING CREDITS', W * 0.05, H * 0.09, m * 0.012); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), size = m * 0.5, sub = chapSub(s.key);
    forestBg(R, ctx, g, s.month + 4);
    ctx.fillStyle = FOR.pink; dot(ctx, W * 0.9, H * 0.17, m * 0.075 * backOut((lt - 0.2) / 0.6));
    ctx.save(); ctx.translate(W / 2, H * 0.37); ctx.rotate(-0.05); ctx.fillStyle = FOR.pink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 700, size, bigF('forest')); cRise(ctx, s, 0, 0, size, easeOut(lt / 0.8));
    ctx.globalAlpha = easeOut((lt - 0.45) / 0.6); ctx.fillStyle = FOR.cream; fitFont(ctx, sub, midF(F.sans), 700, m * 0.046, W * 0.7); ctx.fillText(sub, 0, size * 0.64); ctx.restore();
    ctx.save(); ctx.globalAlpha = 0.85 * easeOut((lt - 0.5) / 0.6); ctx.fillStyle = FOR.cream; ctx.textBaseline = 'middle'; font(ctx, 400, m * 0.028, F.cond); spaced(ctx, cMon(s), W * 0.05, H * 0.09, m * 0.012); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), g = gtime(s, lt), it = s.item, [n] = ordOf(R, s), d = dOf(it), [w, h] = boxOf(it, W * 0.56, H * 0.62), cx = W / 2, cy = H * 0.44, rot = (n % 2 ? 1 : -1) * 0.018;
    forestBg(R, ctx, g, (s.month || 1) + 9);
    ctx.save(); ctx.globalAlpha = clamp(lt / 0.2, 0, 1);
    pop(ctx, cx, cy, lerp(0.88, 1, backOut(lt / 0.6)), () => card(ctx, m, w, h, (x, y, pw, ph) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, pw, ph); ctx.clip(); photo(ctx, s, lt, src, x, y, pw, ph); ctx.restore(); }), rot);
    ctx.restore();
    pop(ctx, cx - w / 2 - m * 0.005, cy - h / 2 + m * 0.005, backOut((lt - 0.3) / 0.5), () => { ctx.fillStyle = FOR.pink; dot(ctx, 0, 0, m * 0.068); ctx.fillStyle = FOR.dark; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 700, m * 0.062, bigF('forest')); ctx.fillText(`${s.month || ''}월`, 0, m * 0.002); }, -0.14);
    const txt = d ? `${mdOf(d)} ${WD[d.getDay()]}` : S.opt.sub;
    if (!capOn(R, s)) { ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); ctx.translate(cx + w / 2, cy + h / 2 + m * 0.085); ctx.rotate(-0.035); ctx.fillStyle = FOR.pink; ctx.textAlign = 'right'; ctx.textBaseline = 'middle'; fitFont(ctx, txt, bigF('forest'), 700, m * 0.064, w); ctx.fillText(txt, 0, 0); ctx.restore(); }
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.02, cy + h / 2 - m * 0.03);
  },
};

/* ---------- 모음 ---------- */
export const ALL3 = { disc, window: windowT, field, bubble: bubbleT, grid: gridT, mint, ink, star, neon, wine, forest };

export const TEX3 = {
  // 밤하늘의 잔별
  star(x, W, H, s, r) {
    x.fillStyle = STAR.bg; x.fillRect(0, 0, W, H); const n = Math.round((260 * W * H) / 2073600);
    for (let i = 0; i < n; i++) { x.fillStyle = `rgba(242,233,208,${(0.15 + r() * 0.6).toFixed(2)})`; const d = (0.8 + r() * 1.8) * s; x.beginPath(); x.arc(r() * W, r() * H, d / 2, 0, TAU); x.fill(); }
  },
};

export const END3 = {
  disc: { bg: (R, ctx) => { ctx.fillStyle = DISC.bg; ctx.fillRect(0, 0, R.W, R.H); const mx = R.W * 0.06; ctx.fillStyle = DISC.labels[0]; ctx.fillRect(mx, R.H * 0.07, Math.min(R.W, R.H) * 0.06, px1(R, 3)); }, ink: DISC.ink, acc: DISC.labels[0], write: plainWrite },
  window: { bg: (R, ctx) => { const { W, H, m } = dims(R), x = W * 0.07, y = m * 0.1; winDesk(R, ctx, S.opt.sub, ''); win(R, ctx, x, y, W - 2 * x, H - y - m * 0.045, WIN.bars[0], S.opt.cast); }, ink: WIN.ink, acc: '#3654D6', write: plainWrite },
  field: { bg: (R, ctx) => { const { W, H, m } = dims(R), x = W * 0.06, y = H * 0.07, o = m * 0.016; fieldBg(R, ctx); ctx.fillStyle = FIELD.dark; ctx.fillRect(x + o, y + o, W - 2 * x, H - 2 * y); ctx.fillStyle = FIELD.white; ctx.fillRect(x, y, W - 2 * x, H - 2 * y); }, ink: FIELD.dark, acc: '#0E8A3E', write: plainWrite },
  bubble: { bg: (R, ctx, s, lt) => { ctx.fillStyle = BUB.bg; ctx.fillRect(0, 0, R.W, R.H); bubbles(R, ctx, gtime(s, lt), 6, 9, 0.7); }, ink: BUB.ink, acc: '#5A3DC8', write: plainWrite },
  grid: { bg: (R, ctx) => { const c = gridBg(R, ctx); ctx.fillStyle = GRID.acc; ctx.fillRect(c, c, c * 0.5, c * 0.5); }, ink: GRID.ink, acc: GRID.acc, write: plainWrite },
  mint: { bg: (R, ctx, s, lt) => mintBg(R, ctx, gtime(s, lt), 4), ink: MINT.ink, acc: '#187A6E', write: plainWrite },
  ink: { bg: (R, ctx, s, lt) => { const { W, H, m } = dims(R), g = gtime(s, lt); ctx.fillStyle = INK.bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = INK.blue; burst(ctx, W * 0.07, H * 0.12, m * 0.06, 12, 0.82, g * 0.2); burst(ctx, W * 0.93, H * 0.88, m * 0.06, 12, 0.82, -g * 0.2); }, ink: INK.blue, acc: INK.blue, write: plainWrite },
  star: { bg: (R, ctx, s, lt) => starBg(R, ctx, gtime(s, lt), 3), ink: STAR.cream, acc: STAR.gold, write: plainWrite },
  neon: { bg: (R, ctx) => { const { W, H, m } = dims(R); ctx.fillStyle = NEON.bg; ctx.fillRect(0, 0, W, H); pixels(ctx, W, H, m * 0.045, -1, -1, 3, NEON.mid); pixels(ctx, 0, 0, m * 0.045, 1, 1, 8, NEON.mid); }, ink: NEON.lilac, acc: NEON.lime, write: plainWrite },
  wine: { bg: (R, ctx) => { const { W, H, m } = dims(R), x = W * 0.05, y = H * 0.07; ctx.fillStyle = WINE.bg; ctx.fillRect(0, 0, W, H); ctx.strokeStyle = WINE.gold; ctx.lineWidth = px1(R, 2.6); ctx.globalAlpha = 0.7; arch(ctx, x, y, W - 2 * x, H - y + m * 0.1, m * 0.5); ctx.stroke(); ctx.globalAlpha = 1; }, ink: WINE.cream, acc: WINE.gold, write: plainWrite },
  forest: { bg: (R, ctx, s, lt) => forestBg(R, ctx, gtime(s, lt), 6), ink: FOR.cream, acc: FOR.pink, write: plainWrite },
};
