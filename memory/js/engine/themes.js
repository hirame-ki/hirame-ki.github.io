// 테마와 장면 그리기 (PRD 7.1, 7.2)
// 12-12 사용자 요청으로 테마를 모두 새로 그렸다. 시안 reference/prototype.html 의 세 테마(필름·폴라로이드·칠판)와
// 12-11 에 더한 일곱 테마는 걷어 냈다. 새 테마 20종의 그림은 themes2.js(9종)와 themes3.js(11종)에 있고, 이 파일은 그것을 모아 내보낸다.
// 시안에서 그대로 남은 것: 꽉 채우기·내 PNG 프레임(FRAME.full, FRAME.custom), 엔딩의 짜임(ending), fontsReady.
// state.js 와 서로 불러온다. 그래서 이 파일의 맨 위 코드는 state.js 의 값을 쓰지 않고, 함수 안에서만 쓴다.
// 테마의 cw 는 엔딩 이름·보내는 사람·사진 문구의 글씨 굵기다.
import { clamp, lerp, smooth, easeOut } from '../util.js';
import { S, stampOn } from '../state.js';
import { cover, fitBox, fitFont, stamp, tinyOf, kbAt } from './draw.js';
import { THEME_DEFS, FRAME2, INTRO2, CHAPTER2, END as END2, TEX as TEX2, FONTS, FONT_ORDER, THEME_FONT, bigF, midF, font } from './themes2.js';
import { THEME_DEFS3, ALL3, END3, TEX3 } from './themes3.js';
// themes2.js 와 themes3.js 는 이 파일을 거쳐서만 불러온다(state.js → themes.js → themes2.js → themes3.js 차례를 지켜야 고리에서 값이 비지 않는다).
// 테마 20종: 밝은 테마 12종(themes2.js 5종 + themes3.js 7종), 깊은 테마 8종(4종 + 4종).
export const THEMES = { ...THEME_DEFS, ...THEME_DEFS3 };
// 큰 글씨체(themes2.js). 테마마다 정해 둔 것(THEME_FONT)을 쓰고, 사용자가 1단계에서 고르면(S.opt.font) 그것을 쓴다.
export { FONTS, FONT_ORDER, THEME_FONT, midF };
// 1단계 테마 카드의 차례(12-12 사용자가 정해 준 순서. 밝은 테마와 깊은 테마를 섞어 놓았으므로 묶음 제목은 두지 않는다).
// 여기에 없는 테마는 맨 뒤에 붙는다.
const ORDER = ['pop', 'line', 'disc', 'star', 'road', 'night', 'wine', 'neon', 'mint', 'grid', 'bubble', 'field', 'ink', 'casa', 'forest', 'mono', 'window', 'motion', 'gallery', 'mag'];
export const THEME_ORDER = [...ORDER.filter((id) => THEMES[id]), ...Object.keys(THEMES).filter((id) => !ORDER.includes(id))];
export const TEX = { ...TEX2, ...TEX3 };
const END = { ...END2, ...END3 };
const pick3 = (k) => Object.fromEntries(Object.entries(ALL3).map(([id, v]) => [id, v[k]]));

// 영상 글꼴 (PRD 7.2): 만들기 전에 모두 받는다(최대 6초 기다림).
export const FONT_SPECS = ['900 40px "Noto Serif KR"', '700 40px "Noto Serif KR"', '700 40px "Gowun Batang"', '400 40px "Gowun Batang"', '40px "Black Han Sans"', '500 40px "Pretendard Variable"', '700 40px "Pretendard Variable"', '40px Anton', 'italic 400 40px "Instrument Serif"', '40px Jua', '700 40px Gaegu', '40px "Bagel Fat One"'];
// 12-13 에 더한 글씨체 12종은 쓰는 때에 받는다(모두 미리 받으면 글꼴만 1MB 넘게 더 받는다). 처음 골라져 있는 스낵 팝의 베이글만 미리 받는다.
// 테마 카드는 그리기 전에 loadFont 로 기다리고(ui/tiles.js), 그 밖에는 그리면서 받다가 도착하면 다시 그린다(main.js 의 loadingdone).
export const fontIdOf = (theme = S.opt.theme, font = S.opt.font) => (FONTS[font] ? font : THEME_FONT[theme]);
const fontP = new Map();
export function loadFont(id, text = '') {
  const f = FONTS[id]; if (!f || !document.fonts) return Promise.resolve();
  const t = text + ' 가나다 0123456789월 일 MARCH', key = id + '|' + t;
  if (!fontP.has(key)) { if (fontP.size > 200) fontP.clear(); fontP.set(key, Promise.race([document.fonts.load(f.spec, t).catch(() => null), new Promise((r) => setTimeout(r, 4000))])); }
  return fontP.get(key);
}
export const fontsReady = Promise.race([Promise.all(FONT_SPECS.map((f) => document.fonts.load(f, '가나다 1월 MARCH').catch(() => null))), new Promise((r) => setTimeout(r, 6000))]);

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
  // 이 사진만 '화면 가득'(PRD F1-23, 12-29 사용자 요청): 세로 사진도 화면을 덮게 키우고 넘치는 곳을 자른다. 중심(it.focus)을 정했으면 그곳이 남는다.
  fill(R, ctx, s, lt, src) {
    const { W, H } = R; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (src) { const k = s.kind === 'photo' ? kbAt(s, lt) : { z: 1, x: 0, y: 0 }; cover(ctx, src, 0, 0, W, H, k.z, k.x, k.y); }
    if (stampOn()) stamp(R, ctx, s.item, W * 0.955, H * 0.93);
  },
  // 이 사진만 '전부 보이기': 잘리는 곳 없이 화면에 꼭 맞추고, 남는 곳은 같은 사진을 흐리게 깐다.
  whole(R, ctx, s, lt, src) {
    const { W, H } = R; ctx.fillStyle = '#000'; ctx.fillRect(0, 0, W, H);
    if (src) {
      const tiny = tinyOf(s.item), z = s.kind === 'photo' ? 0.96 + clamp((kbAt(s, lt).z - 1) / 0.18, 0, 1) * 0.04 : 1, [w, h] = fitBox(src, W * z, H * z);
      if (tiny) { ctx.drawImage(tiny, -W * 0.06, -H * 0.06, W * 1.12, H * 1.12); ctx.fillStyle = 'rgba(0,0,0,.38)'; ctx.fillRect(0, 0, W, H); }
      ctx.drawImage(src.img, (W - w) / 2, (H - h) / 2, w, h);
    }
    if (stampOn()) stamp(R, ctx, s.item, W * 0.955, H * 0.93);
  },
  custom(R, ctx, s, lt, src) { FRAME.full(R, ctx, s, lt, src); if (S.overlay) ctx.drawImage(S.overlay, 0, 0, R.W, R.H); },
  ...FRAME2,
  ...pick3('frame'),
};

/* ---------- 오프닝 · 챕터 · 엔딩 ---------- */
export const INTRO = { ...INTRO2, ...pick3('intro') };
export const CHAPTER = { ...CHAPTER2, ...pick3('chapter') };
// 엔딩: 이름이 있으면 이름 위 제목(S.opt.cast, 기본 '함께한 우리 반'. 비우면 제목 없이 이름만)과 이름을 먼저 보이고(많으면 위로 흐른다), 마지막 3.6초에 인사와 보내는 사람을 보인다.
// 배경·색·글씨 쓰는 법은 테마마다 다르다(themes2.js END).
export function ending(R, ctx, s, lt, T) {
  // m: 화면의 짧은 변. 가로 영상에서는 높이와 같아 시안과 같은 크기이고, 세로 영상에서는 이름이 서로 겹치지 않는다.
  const { W, H } = R, m = Math.min(W, H), names = (R.plan && R.plan.names) || [], E = END[T.id] || END.mag;
  E.bg(R, ctx, s, lt);
  const ink = E.ink, acc = E.acc, write = (text, x, y, col, seed, k) => E.write(R, ctx, text, x, y, col, seed, k);
  ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
  const msgAt = names.length ? s.dur - 3.6 : 0;
  if (names.length && lt < msgAt + 0.7) {
    const a = (1 - smooth((lt - msgAt) / 0.7)) * easeOut(lt / 0.8);
    const cols = names.length > 24 ? 4 : names.length > 8 ? 3 : 2, rowH = m * 0.085, rows = Math.ceil(names.length / cols), headH = S.opt.cast.trim() ? m * 0.17 : 0, cH = headH + rows * rowH;
    const y0 = cH <= H * 0.84 ? (H - cH) / 2 : lerp(H * 0.08, H * 0.92 - cH, clamp((lt - 0.8) / Math.max(1, msgAt - 1.6), 0, 1));
    if (headH) { fitFont(ctx, S.opt.cast, bigF(T.id), T.tw, m * 0.075, W * 0.84); write(S.opt.cast, W / 2, y0 + headH * 0.42, acc, 31, a); }
    font(ctx, T.cw || 400, m * 0.058, midF(T.cf)); const colW = Math.min(W * 0.24, (W * 0.84) / cols);
    names.forEach((n, i) => { const c = i % cols, r = Math.floor(i / cols), x = W / 2 + (c - (cols - 1) / 2) * colW, y = y0 + headH + r * rowH + rowH / 2; if (y > -rowH && y < H + rowH) write(n, x, y, ink, 40 + i, a); });
  }
  const mt = lt - msgAt;
  if (mt > 0) {
    fitFont(ctx, S.opt.msg, bigF(T.id), T.tw, m * 0.09, W * 0.84); write(S.opt.msg, W / 2, H / 2 - m * 0.05, ink, 91, easeOut(mt / 1.1));
    font(ctx, T.cw || 400, m * 0.058, midF(T.cf)); write(S.opt.from, W / 2, H / 2 + m * 0.1, acc, 92, easeOut((mt - 0.6) / 1));
  }
}
