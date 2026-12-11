// 테마와 장면 그리기 (PRD 7.1, 7.2)
// 시안 reference/prototype.html 의 '테마와 선택지'(THEMES, FONT_SPECS, fontsReady), '사진 장면(프레임)',
// '오프닝 · 챕터 · 엔딩'을 이름과 동작 그대로 옮겼다.
// state.js 와 서로 불러온다. 그래서 이 파일의 맨 위 코드는 state.js 의 값을 쓰지 않고, 함수 안에서만 쓴다.
// 12-11 사용자 요청으로 더한 테마 7종은 themes2.js 에 있고, 아래 THEMES·FRAME·INTRO·CHAPTER 끝과 ending 의 END 로 더한다.
// 새 테마의 cw(엔딩 이름·보내는 사람 글씨 굵기)는 가는 손글씨 글꼴에만 쓴다. 옛 세 테마에는 없어 시안과 같게 그린다.
import { clamp, lerp, smooth, easeOut, TAU, rng } from '../util.js';
import { S, chapSub, stampOn } from '../state.js';
import { rr, cover, fitBox, asSrc, fitFont, chalkText, chalkLine, chalkStar, capText, stamp, tinyOf, miniPolaroid, kbAt } from './draw.js';
import { MORE_THEMES, MORE_FRAME, MORE_INTRO, MORE_CHAPTER, END } from './themes2.js';
// themes2.js 는 이 파일을 거쳐서만 불러온다(state.js → themes.js → themes2.js 차례를 지켜야 고리에서 값이 비지 않는다).
export { TEX, THEME_GROUPS } from './themes2.js';

export const THEMES = {
  film: { id: 'film', name: '따뜻한 필름', desc: '필름 테두리 · 빛 번짐', frame: 'film', look: 'film', stamp: true, trans: ['FilmBurn', 'PhotoDevelop', 'SlideProjector', 'Dreamy', 'CrossZoom'], tf: '"Gowun Batang", serif', tw: 700, cf: '"Gowun Batang", serif' },
  polaroid: { id: 'polaroid', name: '폴라로이드 앨범', desc: '손글씨 캡션 · 책장 넘기기', frame: 'polaroid', look: 'warm', stamp: false, trans: ['Snapshot', 'BookFlip', 'Clothesline', 'HeartWipe', 'PolkaDotsCurtain', 'CardDeal'], tf: 'Jua, sans-serif', tw: 400, cf: '"Nanum Pen Script", cursive' },
  chalk: { id: 'chalk', name: '칠판·분필', desc: '분필 글씨 · 연필 스케치', frame: 'chalk', look: 'none', stamp: false, trans: ['SketchDissolve', 'Highlighter', 'PaperFold', 'Swirl', 'WaterDrop'], tf: '"Nanum Pen Script", cursive', tw: 400, cf: '"Nanum Pen Script", cursive' },
  ...MORE_THEMES,
};

// 영상 글꼴 (PRD 7.2): 만들기 전에 모두 받는다(최대 6초 기다림).
// 뒤의 넷은 12-11 새 테마 글꼴(개구·검은고딕·고운돋움, themes2.js)이다.
export const FONT_SPECS = ['700 40px "Gowun Batang"', '400 40px "Gowun Batang"', '40px Jua', '40px "Nanum Pen Script"', '700 40px Gaegu', '400 40px Gaegu', '40px "Black Han Sans"', '40px "Gowun Dodum"'];
export const fontsReady = Promise.race([Promise.all(FONT_SPECS.map((f) => document.fonts.load(f, '가나다 1월').catch(() => null))), new Promise((r) => setTimeout(r, 6000))]);

/* ---------- 사진 장면(프레임) ---------- */
export const FRAME = {
  full(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (src) {
      const k = s.kind === 'photo' ? kbAt(s, lt) : { z: 1, x: 0, y: 0 };
      if (it.aspect >= 1.3) cover(ctx, src, 0, 0, W, H, k.z, k.x, k.y);
      else {
        const tiny = tinyOf(it); if (tiny) { ctx.drawImage(tiny, -W * 0.06, -H * 0.06, W * 1.12, H * 1.12); ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fillRect(0, 0, W, H); }
        const [w, h] = fitBox(src, W * 0.94, H * 0.94 * (1 + (k.z - 1) * 0.35));
        ctx.save(); ctx.shadowColor = 'rgba(0,0,0,.5)'; ctx.shadowBlur = 40 * R.s; ctx.drawImage(src.img, (W - w) / 2, (H - h) / 2, w, h); ctx.restore();
      }
    }
    if (stampOn()) stamp(R, ctx, it, W * 0.955, H * 0.93);
  },
  custom(R, ctx, s, lt, src) { FRAME.full(R, ctx, s, lt, src); if (S.overlay) ctx.drawImage(S.overlay, 0, 0, R.W, R.H); },
  polaroid(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, land = it.aspect >= 1; ctx.drawImage(R.tex('kraft'), 0, 0);
    const k = s.kind === 'photo' ? kbAt(s, lt) : { z: 1, x: 0, y: 0, r: 0 };
    const ph = H * (land ? 0.6 : 0.64), pw = ph * (land ? 4 / 3 : 3 / 4), m = ph * 0.05, bot = ph * 0.2, cw = pw + 2 * m, chh = ph + m + bot;
    const enter = easeOut(lt / 0.7), sc = lerp(1.08, 1, enter) * (1 + 0.03 * smooth(lt / s.dur));
    ctx.save(); ctx.translate(W / 2, H * 0.5); ctx.rotate(((k.r || 0) * Math.PI) / 180); ctx.scale(sc, sc); ctx.translate(-cw / 2, -chh / 2);
    ctx.shadowColor = 'rgba(40,25,10,.38)'; ctx.shadowBlur = lerp(60, 28, enter) * R.s; ctx.shadowOffsetY = lerp(30, 12, enter) * R.s;
    ctx.fillStyle = '#fbfaf5'; ctx.fillRect(0, 0, cw, chh); ctx.shadowColor = 'transparent';
    if (src) cover(ctx, src, m, m, pw, ph, s.kind === 'photo' ? 1 + (k.z - 1) * 0.6 : 1, k.x, k.y); else { ctx.fillStyle = '#d9d4ca'; ctx.fillRect(m, m, pw, ph); }
    ctx.strokeStyle = 'rgba(0,0,0,.08)'; ctx.lineWidth = 2 * R.s; ctx.strokeRect(m, m, pw, ph);
    const cap = capText(it, 'dot'); if (cap) { ctx.fillStyle = '#2d2a26'; ctx.font = `${Math.round(bot * 0.55)}px ${THEMES.polaroid.cf}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(cap, cw / 2, ph + m + bot * 0.52); }
    ctx.translate(cw / 2, 0); ctx.rotate(-0.04); ctx.fillStyle = 'rgba(236,224,192,.85)'; ctx.fillRect(-cw * 0.09, -chh * 0.03, cw * 0.18, chh * 0.065);
    ctx.restore();
    if (stampOn()) stamp(R, ctx, it, W * 0.955, H * 0.93);
  },
  film(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item, band = H * 0.1; ctx.fillStyle = '#120e0a'; ctx.fillRect(0, 0, W, H);
    const wh = H * 0.74, ww = wh * 1.5, x0 = (W - ww) / 2, y0 = (H - wh) / 2, gap = W * 0.03;
    ctx.fillStyle = '#1d1610'; ctx.fillRect(0, 0, W, band); ctx.fillRect(0, H - band, W, band);
    const hw = W * 0.021, hh = band * 0.42, step = W * 0.046, off = (lt * 34 * R.s) % step;
    ctx.fillStyle = 'rgba(240,228,206,.82)';
    for (let x = -step + off; x < W + step; x += step) { rr(ctx, x, band * 0.29, hw, hh, 4 * R.s); ctx.fill(); rr(ctx, x, H - band + band * 0.29, hw, hh, 4 * R.s); ctx.fill(); }
    const side = (nb, dx) => { const t = asSrc(nb && (nb.sample ? nb.src : nb.thumb)); if (!t) return; ctx.save(); ctx.globalAlpha = 0.35; cover(ctx, t, x0 + dx, y0, ww, wh); ctx.restore(); };
    side(s.prevItem, -(ww + gap)); side(s.nextItem, ww + gap);
    ctx.save(); ctx.beginPath(); rr(ctx, x0, y0, ww, wh, 8 * R.s); ctx.clip(); ctx.fillStyle = '#000'; ctx.fillRect(x0, y0, ww, wh);
    if (src) {
      const k = s.kind === 'photo' ? kbAt(s, lt) : { z: 1, x: 0, y: 0 };
      if (it.aspect >= 1.2) cover(ctx, src, x0, y0, ww, wh, k.z, k.x, k.y);
      else { const tiny = tinyOf(it); if (tiny) { ctx.drawImage(tiny, x0 - 20, y0 - 20, ww + 40, wh + 40); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x0, y0, ww, wh); } const [w, h] = fitBox(src, ww * 0.96, wh * 0.96); ctx.drawImage(src.img, x0 + (ww - w) / 2, y0 + (wh - h) / 2, w, h); }
    }
    ctx.restore();
    ctx.fillStyle = 'rgba(255,170,80,.8)'; ctx.font = `600 ${Math.round(band * 0.2)}px ui-monospace, "Courier New", monospace`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.fillText(`▸ ${String((s.i || 0) % 36 + 1).padStart(2, '0')}A`, W / 2, H - band * 0.12);
    if (stampOn()) stamp(R, ctx, it, x0 + ww - W * 0.015, y0 + wh - H * 0.03);
  },
  chalk(R, ctx, s, lt, src) {
    const { W, H } = R, it = s.item; ctx.drawImage(R.tex('chalk'), 0, 0);
    const k = s.kind === 'photo' ? kbAt(s, lt) : { z: 1, x: 0, y: 0, r: 0 };
    const ar = clamp(it.aspect, 0.72, 1.6), bh = H * 0.62, bw = bh * ar, b = H * 0.014, enter = easeOut(lt / 0.6);
    ctx.save(); ctx.translate(W / 2, H * 0.46); ctx.rotate(((k.r || 0) * 0.5 * Math.PI) / 180); ctx.scale(lerp(0.96, 1, enter), lerp(0.96, 1, enter));
    ctx.shadowColor = 'rgba(0,0,0,.45)'; ctx.shadowBlur = 24 * R.s; ctx.shadowOffsetY = 10 * R.s;
    ctx.fillStyle = '#f7f5ee'; ctx.fillRect(-bw / 2 - b, -bh / 2 - b, bw + 2 * b, bh + 2 * b); ctx.shadowColor = 'transparent';
    if (src) cover(ctx, src, -bw / 2, -bh / 2, bw, bh, s.kind === 'photo' ? 1 + (k.z - 1) * 0.6 : 1, k.x, k.y);
    ctx.fillStyle = 'rgba(240,226,180,.8)';
    for (const sx of [-1, 1]) { ctx.save(); ctx.translate((sx * bw) / 2, -bh / 2); ctx.rotate(sx * 0.6); ctx.fillRect(-bw * 0.08, -H * 0.02, bw * 0.16, H * 0.04); ctx.restore(); }
    ctx.restore();
    const cap = capText(it, 'kor');
    if (cap) { ctx.font = `${Math.round(H * 0.07)}px ${THEMES.chalk.cf}`; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; chalkText(R, ctx, cap, W / 2, H * 0.875, '#f4f1e6', s.seed, easeOut((lt - 0.3) / 0.9)); }
    const r = rng(s.seed + 5), kk = easeOut((lt - 0.4) / 0.8);
    chalkStar(R, ctx, W * (0.1 + r() * 0.06), H * (0.2 + r() * 0.14), H * 0.035, kk, 'rgba(255,216,77,.85)');
    chalkStar(R, ctx, W * (0.86 + r() * 0.05), H * (0.62 + r() * 0.14), H * 0.03, kk, 'rgba(246,243,234,.8)');
    if (stampOn()) stamp(R, ctx, it, W * 0.94, H * 0.9);
  },
  ...MORE_FRAME,
};

/* ---------- 오프닝 · 챕터 · 엔딩 ---------- */
export const INTRO = {
  film(R, ctx, s, lt) {
    const { W, H } = R, T = THEMES.film; ctx.fillStyle = '#0b0908'; ctx.fillRect(0, 0, W, H);
    const first = R.plan && R.plan.segs.find((x) => x.item), t = asSrc(first && (first.item.sample ? first.item.src : first.item.thumb));
    if (t) { ctx.save(); ctx.globalAlpha = 0.5; cover(ctx, t, 0, 0, W, H, 1.05 + 0.06 * smooth(lt / s.dur)); ctx.restore(); ctx.fillStyle = 'rgba(10,8,6,.58)'; ctx.fillRect(0, 0, W, H); }
    const a = easeOut((lt - 0.4) / 1.4); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fs = fitFont(ctx, S.opt.title, T.tf, 700, H * 0.1, W * 0.8); ctx.fillStyle = `rgba(246,236,218,${a})`; ctx.fillText(S.opt.title, W / 2, H * 0.47 - (1 - a) * 24 * R.s);
    ctx.font = `400 ${Math.round(H * 0.038)}px ${T.tf}`; ctx.fillStyle = `rgba(246,236,218,${0.85 * easeOut((lt - 1.1) / 1.2)})`; ctx.fillText(S.opt.sub, W / 2, H * 0.47 + fs * 0.9);
    const lw = W * 0.16 * easeOut((lt - 0.8) / 1.2); ctx.fillStyle = 'rgba(255,190,120,.75)'; ctx.fillRect(W / 2 - lw, H * 0.47 - fs * 0.88, lw * 2, 2 * R.s);
  },
  polaroid(R, ctx, s, lt) {
    const { W, H } = R, T = THEMES.polaroid; ctx.drawImage(R.tex('kraft'), 0, 0);
    const items = ((R.plan && R.plan.segs) || []).filter((x) => x.item).slice(0, 4).map((x) => x.item);
    const spots = [[0.17, 0.3, -8], [0.84, 0.29, 7], [0.19, 0.75, 6], [0.82, 0.74, -6]];
    items.forEach((it, i) => miniPolaroid(R, ctx, it, W * spots[i][0], H * spots[i][1], H * 0.27, spots[i][2], easeOut((lt - 0.15 * i) / 0.8)));
    const e = easeOut((lt - 0.45) / 0.9); if (e <= 0) return;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.02); const z = lerp(1.1, 1, e); ctx.scale(z, z); ctx.globalAlpha = clamp(e * 1.4, 0, 1);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    const fs = fitFont(ctx, S.opt.title, T.tf, 400, H * 0.1, W * 0.5), tw = ctx.measureText(S.opt.title).width;
    ctx.font = `${Math.round(H * 0.06)}px ${T.cf}`; const sw = ctx.measureText(S.opt.sub).width;
    const cw = Math.max(tw, sw) + H * 0.16, ch = fs + H * 0.06 + H * 0.12;
    ctx.shadowColor = 'rgba(40,25,10,.3)'; ctx.shadowBlur = 26 * R.s; ctx.shadowOffsetY = 10 * R.s; ctx.fillStyle = '#fffdf8'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch); ctx.shadowColor = 'transparent';
    ctx.fillStyle = 'rgba(236,224,192,.9)'; ctx.save(); ctx.translate(-cw / 2, -ch / 2); ctx.rotate(-0.5); ctx.fillRect(-H * 0.05, -H * 0.018, H * 0.1, H * 0.036); ctx.restore(); ctx.save(); ctx.translate(cw / 2, -ch / 2); ctx.rotate(0.5); ctx.fillRect(-H * 0.05, -H * 0.018, H * 0.1, H * 0.036); ctx.restore();
    ctx.fillStyle = '#3b2f25'; ctx.font = `400 ${Math.round(fs)}px ${T.tf}`; ctx.fillText(S.opt.title, 0, -ch / 2 + H * 0.05 + fs / 2);
    ctx.fillStyle = '#7a6552'; ctx.font = `${Math.round(H * 0.06)}px ${T.cf}`; ctx.fillText(S.opt.sub, 0, ch / 2 - H * 0.075);
    ctx.restore();
  },
  chalk(R, ctx, s, lt) {
    const { W, H } = R, T = THEMES.chalk; ctx.drawImage(R.tex('chalk'), 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    fitFont(ctx, S.opt.title, T.tf, 400, H * 0.16, W * 0.78); chalkText(R, ctx, S.opt.title, W / 2, H * 0.42, '#f6f3ea', 11, easeOut((lt - 0.3) / 1.5));
    chalkLine(R, ctx, W * 0.3, H * 0.53, W * 0.7, H * 0.53, easeOut((lt - 1.2) / 0.8), 13);
    ctx.font = `400 ${Math.round(H * 0.068)}px ${T.tf}`; chalkText(R, ctx, S.opt.sub, W / 2, H * 0.63, '#ffd84d', 12, easeOut((lt - 1.6) / 1.2));
    const k = easeOut((lt - 2) / 0.8); chalkStar(R, ctx, W * 0.18, H * 0.27, H * 0.045, k, 'rgba(255,216,77,.85)'); chalkStar(R, ctx, W * 0.83, H * 0.7, H * 0.038, k, 'rgba(246,243,234,.8)');
  },
  ...MORE_INTRO,
};
export const CHAPTER = {
  film(R, ctx, s, lt) {
    const { W, H } = R, T = THEMES.film, cx = W / 2, cy = H * 0.43, rad = H * 0.25; ctx.fillStyle = '#0b0908'; ctx.fillRect(0, 0, W, H);
    ctx.strokeStyle = 'rgba(240,225,200,.5)'; ctx.lineWidth = 3 * R.s;
    ctx.beginPath(); ctx.arc(cx, cy, rad, 0, TAU); ctx.stroke(); ctx.beginPath(); ctx.arc(cx, cy, rad * 0.82, 0, TAU); ctx.stroke();
    ctx.beginPath(); ctx.moveTo(cx - rad * 1.4, cy); ctx.lineTo(cx + rad * 1.4, cy); ctx.moveTo(cx, cy - rad * 1.2); ctx.lineTo(cx, cy + rad * 1.2); ctx.stroke();
    const a0 = -Math.PI / 2; ctx.fillStyle = 'rgba(240,225,200,.14)'; ctx.beginPath(); ctx.moveTo(cx, cy); ctx.arc(cx, cy, rad * 0.82, a0, a0 + (lt % 1) * TAU); ctx.closePath(); ctx.fill();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#f6ecda'; ctx.font = `700 ${Math.round(H * 0.15)}px ${T.tf}`; ctx.fillText(s.month + '월', cx, cy + H * 0.01);
    ctx.globalAlpha = easeOut((lt - 0.4) / 0.8); fitFont(ctx, chapSub(s.key), T.tf, 400, H * 0.05, W * 0.8); ctx.fillText(chapSub(s.key), cx, cy + rad + H * 0.11); ctx.globalAlpha = 1;
  },
  polaroid(R, ctx, s, lt) {
    const { W, H } = R, T = THEMES.polaroid; ctx.drawImage(R.tex('kraft'), 0, 0);
    const its = (s.items || []).slice(0, 2);
    if (its[0]) miniPolaroid(R, ctx, its[0], W * 0.2, H * 0.52, H * 0.3, -7, easeOut((lt - 0.2) / 0.7));
    if (its[1]) miniPolaroid(R, ctx, its[1], W * 0.8, H * 0.48, H * 0.3, 6, easeOut((lt - 0.35) / 0.7));
    const e = easeOut(lt / 0.6), cw = H * 0.5, ch = H * 0.6;
    ctx.save(); ctx.translate(W / 2, H / 2); ctx.rotate(-0.035); const z = lerp(1.12, 1, e); ctx.scale(z, z); ctx.globalAlpha = clamp(e * 1.5, 0, 1);
    ctx.shadowColor = 'rgba(40,25,10,.35)'; ctx.shadowBlur = 30 * R.s; ctx.shadowOffsetY = 12 * R.s; ctx.fillStyle = '#fffdf8'; rr(ctx, -cw / 2, -ch / 2, cw, ch, 14 * R.s); ctx.fill(); ctx.shadowColor = 'transparent';
    ctx.save(); rr(ctx, -cw / 2, -ch / 2, cw, ch, 14 * R.s); ctx.clip(); ctx.fillStyle = '#e04f5a'; ctx.fillRect(-cw / 2, -ch / 2, cw, ch * 0.2); ctx.restore();
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = '#fff'; ctx.font = `${Math.round(ch * 0.085)}px ${T.tf}`; ctx.fillText(String(Math.floor(s.key / 100)), 0, -ch / 2 + ch * 0.1);
    ctx.fillStyle = '#e04f5a'; ctx.font = `${Math.round(ch * 0.32)}px ${T.tf}`; ctx.fillText(s.month + '월', 0, -ch * 0.02);
    ctx.fillStyle = '#4a3d31'; fitFont(ctx, chapSub(s.key), T.cf, 400, ch * 0.12, cw * 0.86); ctx.fillText(chapSub(s.key), 0, ch * 0.3);
    ctx.fillStyle = '#c9c2b5'; for (const rx of [-cw * 0.25, cw * 0.25]) { ctx.beginPath(); ctx.arc(rx, -ch / 2 + ch * 0.035, 8 * R.s, 0, TAU); ctx.fill(); }
    ctx.restore();
  },
  chalk(R, ctx, s, lt) {
    const { W, H } = R, T = THEMES.chalk; ctx.drawImage(R.tex('chalk'), 0, 0); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
    ctx.font = `400 ${Math.round(H * 0.24)}px ${T.tf}`; chalkText(R, ctx, s.month + '월', W / 2, H * 0.4, '#ffd84d', s.seed, easeOut(lt / 0.7));
    chalkLine(R, ctx, W * 0.37, H * 0.55, W * 0.63, H * 0.55, easeOut((lt - 0.5) / 0.6), s.seed + 1);
    fitFont(ctx, chapSub(s.key), T.tf, 400, H * 0.08, W * 0.8); chalkText(R, ctx, chapSub(s.key), W / 2, H * 0.68, '#f6f3ea', s.seed + 2, easeOut((lt - 0.7) / 0.9));
  },
  ...MORE_CHAPTER,
};
export function ending(R, ctx, s, lt, T) {
  const { W, H } = R, names = (R.plan && R.plan.names) || [], E = END[T.id]; // E: 새 테마의 배경·색·글씨(themes2.js)
  if (E) E.bg(R, ctx, s, lt); else if (T.id === 'film') { ctx.fillStyle = '#0b0908'; ctx.fillRect(0, 0, W, H); } else ctx.drawImage(R.tex(T.id === 'chalk' ? 'chalk' : 'kraft'), 0, 0);
  const ink = E ? E.ink : T.id === 'film' ? '#f6ecda' : T.id === 'chalk' ? '#f6f3ea' : '#3b2f25', acc = E ? E.acc : T.id === 'film' ? '#ffb46b' : T.id === 'chalk' ? '#ffd84d' : '#d9434f';
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const write = E ? (text, x, y, col, seed, k) => E.write(R, ctx, text, x, y, col, seed, k) : (text, x, y, col, seed, k) => { if (!text || k <= 0) return; if (T.id === 'chalk') chalkText(R, ctx, text, x, y, col, seed, 1, k); else { ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore(); } };
  const msgAt = names.length ? s.dur - 3.6 : 0;
  if (names.length && lt < msgAt + 0.7) {
    const a = (1 - smooth((lt - msgAt) / 0.7)) * easeOut(lt / 0.8);
    const cols = names.length > 24 ? 4 : names.length > 8 ? 3 : 2, rowH = H * 0.085, rows = Math.ceil(names.length / cols), headH = H * 0.17, cH = headH + rows * rowH;
    const y0 = cH <= H * 0.84 ? (H - cH) / 2 : lerp(H * 0.08, H * 0.92 - cH, clamp((lt - 0.8) / Math.max(1, msgAt - 1.6), 0, 1));
    ctx.font = `${T.tw} ${Math.round(H * 0.075)}px ${T.tf}`; write('함께한 우리 반', W / 2, y0 + headH * 0.42, acc, 31, a);
    ctx.font = `${T.cw ? T.cw + ' ' : ''}${Math.round(H * 0.058)}px ${T.cf}`; const colW = Math.min(W * 0.24, (W * 0.84) / cols);
    names.forEach((n, i) => { const c = i % cols, r = Math.floor(i / cols), x = W / 2 + (c - (cols - 1) / 2) * colW, y = y0 + headH + r * rowH + rowH / 2; if (y > -rowH && y < H + rowH) write(n, x, y, ink, 40 + i, a); });
  }
  const mt = lt - msgAt;
  if (mt > 0) {
    fitFont(ctx, S.opt.msg, T.tf, T.tw, H * 0.09, W * 0.84); write(S.opt.msg, W / 2, H * 0.45, ink, 91, easeOut(mt / 1.1));
    ctx.font = `${T.cw ? T.cw + ' ' : ''}${Math.round(H * 0.058)}px ${T.cf}`; write(S.opt.from, W / 2, H * 0.6, acc, 92, easeOut((mt - 0.6) / 1));
  }
}
