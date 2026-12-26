// 영상 테마 20종 가운데 9종의 그림 (12-12 사용자 요청: 옛 테마 10종을 모두 걷어 내고 새로 그렸다. 시안 reference/prototype.html 에는 없다).
// 같은 날 더한 11종은 themes3.js 에 있고, 이 파일의 공용 도구를 가져다 쓴다.
// cssdesignawards.com 의 오늘의 사이트 수상작에서 화면 짜임(큰 글자, 넓은 여백, 납작한 색면, 가림막에서 올라오는 글줄)을 참고했다.
// 종이·코르크·분필 같은 흉내 낸 질감은 쓰지 않는다. 색은 테마마다 두세 가지만 쓴다.
//   매거진(mag): 흰 지면, 화면 너비를 채우는 좁고 높은 명조 제목, 작은 사진 칸   — 참고: Dirty Hands
//   우리 반 전시회(gallery): 흰 벽에 조명을 받는 액자, 어두운 바닥              — 참고: Shutabug
//   스낵 팝(pop): 원색 바탕, 화면을 채우는 굵은 글자, 아래에 흐르는 글줄          — 참고: Henrietta Said
//   흩날리는 사진(motion): 흰 판 위에 떠다니는 사진 카드, 반듯한 손글씨          — 참고: Premotio
//   한 줄 드로잉(line): 푸른 바탕에 끊지 않고 이어 그리는 흰 선                  — 참고: Gianluca Boccia
//   따뜻한 오후(casa): 카멜색 면과 사진을 반씩, 문이 열리듯 나타나는 사진         — 참고: Casa Momo
//   로드 무비(road): 화면 가득한 사진 위의 포스터 글자, 계절 포스터              — 참고: Route 66 Centennial
//   심야 상영(night): 어두운 방의 호박색 불빛, 기울인 명조                       — 참고: Latente
//   흑백 사진관(mono): 회색 바탕의 검은 판, 굵은 흰 글자, 흑백 사진              — 참고: Surya Aditya
// 테마마다 기본값(THEME_DEFS), 오프닝(INTRO2), 챕터(CHAPTER2), 사진 장면(FRAME2), 엔딩 꾸밈(END), 배경(TEX)을 둔다.
// 가로(16:9)와 세로(9:16) 영상을 모두 그린다. 길이는 화면의 짧은 변(m)에 맞춘다.
// state.js 와 themes.js 가 서로 불러오는 고리 안에서 먼저 읽히므로, 맨 위 코드에서는 state.js 의 값을 쓰지 않는다(함수 안에서만 쓴다).
import { clamp, lerp, smooth, easeOut, TAU, rng } from '../util.js';
import { S, chapSub, stampOn, seasonOf, syOf, endYear, endMonth } from '../state.js';
import { rr, cover, fitBox, asSrc, fitFont, star4, stamp, tinyOf, kbAt, shotOf } from './draw.js';

// 영상 글꼴. 받지 못하면 뒤에 적은 글꼴로 그린다.
export const F = {
  serif: '"Noto Serif KR", "Gowun Batang", "Pretendard Variable", serif',
  batang: '"Gowun Batang", "Pretendard Variable", serif',
  black: '"Black Han Sans", "Pretendard Variable", sans-serif',
  sans: '"Pretendard Variable", Pretendard, "Gowun Dodum", sans-serif',
  it: '"Instrument Serif", "Gowun Batang", "Pretendard Variable", serif', // 로마자·숫자 기울임
  cond: 'Anton, "Black Han Sans", "Pretendard Variable", sans-serif', // 로마자·숫자 좁은 굵은 글자
  round: 'Jua, "Gowun Dodum", "Pretendard Variable", sans-serif', // 둥근 글자
  hand: 'Gaegu, "Gowun Dodum", "Pretendard Variable", sans-serif', // 손글씨
};
// 큰 글씨체 19종 (PRD 7.2·F2-6, 12-13 사용자 요청: 테마마다 어울리는 글씨체를 쓰고, 1단계에서 글씨체를 고를 수 있다).
// wt: 굵기가 하나뿐인 글꼴의 굵기. 다른 굵기를 달라고 해도 이 굵기로 그린다(브라우저가 억지로 굵게 만든 글자가 되지 않게).
// dw·mw: 굵기가 여럿인 글꼴을 사용자가 골랐을 때의 큰 글씨·부제 굵기. spec: 글꼴을 미리 받을 때 쓰는 값(document.fonts.load).
export const FONTS = {
  sans: { name: '프리텐다드', note: '또렷한 고딕', fam: F.sans, dw: 800, mw: 600, spec: '700 40px "Pretendard Variable"' },
  dodum: { name: '고운돋움', note: '부드러운 고딕', fam: '"Gowun Dodum", "Pretendard Variable", sans-serif', wt: 400, spec: '40px "Gowun Dodum"' },
  orbit: { name: '오르빗', note: '가늘고 넓은 고딕', fam: 'Orbit, "Gowun Dodum", "Pretendard Variable", sans-serif', wt: 400, spec: '40px Orbit' },
  serif: { name: '본명조', note: '단정한 명조', fam: F.serif, dw: 900, mw: 700, spec: '700 40px "Noto Serif KR"' },
  batang: { name: '고운바탕', note: '부드러운 바탕', fam: F.batang, dw: 700, mw: 700, spec: '700 40px "Gowun Batang"' },
  hahmlet: { name: '함렛', note: '또렷한 명조', fam: 'Hahmlet, "Gowun Batang", "Pretendard Variable", serif', dw: 700, mw: 700, spec: '700 40px Hahmlet' },
  songmyung: { name: '송명', note: '옛 책 명조', fam: '"Song Myung", "Gowun Batang", "Pretendard Variable", serif', wt: 400, spec: '40px "Song Myung"' },
  diphylleia: { name: '디필레이아', note: '가는 명조', fam: 'Diphylleia, "Gowun Batang", "Pretendard Variable", serif', wt: 400, spec: '40px Diphylleia' },
  black: { name: '검은고딕', note: '포스터 글자', fam: F.black, wt: 400, spec: '40px "Black Han Sans"' },
  dohyeon: { name: '도현', note: '간판 글자', fam: '"Do Hyeon", "Black Han Sans", "Pretendard Variable", sans-serif', wt: 400, spec: '40px "Do Hyeon"' },
  gasoek: { name: '가석', note: '묵직한 글자', fam: '"Gasoek One", "Black Han Sans", "Pretendard Variable", sans-serif', wt: 400, spec: '40px "Gasoek One"' },
  bagel: { name: '베이글', note: '통통한 글자', fam: '"Bagel Fat One", "Black Han Sans", "Pretendard Variable", sans-serif', wt: 400, spec: '40px "Bagel Fat One"' },
  jua: { name: '주아', note: '둥근 글자', fam: F.round, wt: 400, spec: '40px Jua' },
  gugi: { name: '구기', note: '각진 글자', fam: 'Gugi, "Black Han Sans", "Pretendard Variable", sans-serif', wt: 400, spec: '40px Gugi' },
  yeonsung: { name: '연성', note: '붓으로 쓴 듯', fam: '"Yeon Sung", "Gowun Batang", "Pretendard Variable", serif', wt: 400, spec: '40px "Yeon Sung"' },
  gaegu: { name: '개구', note: '또박또박 손글씨', fam: F.hand, dw: 700, mw: 700, spec: '700 40px Gaegu' },
  gamja: { name: '감자꽃', note: '동글동글 손글씨', fam: '"Gamja Flower", Gaegu, "Pretendard Variable", sans-serif', wt: 400, spec: '40px "Gamja Flower"' },
  poorstory: { name: '푸어스토리', note: '반듯한 손글씨', fam: '"Poor Story", Gaegu, "Pretendard Variable", sans-serif', wt: 400, spec: '40px "Poor Story"' },
  himelody: { name: '하이멜로디', note: '가는 손글씨', fam: '"Hi Melody", Gaegu, "Pretendard Variable", sans-serif', wt: 400, spec: '40px "Hi Melody"' },
};
export const FONT_ORDER = Object.keys(FONTS);
// 테마마다 쓰는 큰 글씨체
export const THEME_FONT = {
  pop: 'bagel', line: 'gamja', disc: 'gasoek', star: 'diphylleia', road: 'black', night: 'batang', wine: 'serif', neon: 'gugi', mint: 'dodum', grid: 'orbit',
  bubble: 'jua', field: 'dohyeon', ink: 'serif', casa: 'songmyung', forest: 'gaegu', mono: 'black', window: 'sans', motion: 'poorstory', gallery: 'hahmlet', mag: 'serif',
};
// 사용자가 고른 글씨체(S.opt.font). '테마 기본'(theme)이거나 모르는 값이면 null.
const picked = () => FONTS[S.opt.font] || null;
// 큰 글씨(제목·달·날짜)의 글씨체: 고른 것이 있으면 그것, 없으면 그 테마의 것. font()·fitFont() 에 글꼴 자리로 넘긴다. (big·mid 라는 이름은 테마 코드의 변수와 겹쳐서 bigF·midF 로 지었다.)
export const bigF = (id) => { const p = picked(); if (p) return { fam: p.fam, wt: p.wt || p.dw }; const f = FONTS[THEME_FONT[id]]; return f.wt ? { fam: f.fam, wt: f.wt } : f.fam; };
// 손글씨는 같은 크기로 그려도 작게 보인다. 테마의 글씨체(손글씨)로 그릴 때만 k 배로 키우고, 사용자가 다른 글씨체를 고르면 원래 크기로 그린다.
export const own = (k) => (picked() ? 1 : k);
// 부제·챕터 제목·자막·이름의 글씨체: 고른 것이 있으면 그것, 없으면 원래 글꼴(fam) 그대로.
export const midF = (fam) => { const p = picked(); return p ? { fam: p.fam, wt: p.wt || p.mw } : fam; };
// 밝은 바탕에서는 흰 눈과 옅은 반짝이가 묻히므로 색을 바꾼다(particles.js 가 읽는다).
export const PAPER_FX = { snow: ['#b9d0ea'], sparkle: ['#f4bd3c', '#ffd25e', '#f0a234'] };

export const THEME_DEFS = {
  mag: { id: 'mag', quiet: ['sparkle'], name: '매거진', desc: '흰 지면 · 큰 명조 제목', frame: 'mag', look: 'none', stamp: false, trans: ['Directional', 'Fade', 'PaperFold', 'BookFlip'], tw: 900, cf: F.sans, cw: 500, fxCol: PAPER_FX },
  gallery: { id: 'gallery', quiet: ['sparkle'], name: '우리 반 전시회', desc: '흰 벽 · 조명 받는 액자', frame: 'gallery', look: 'none', stamp: false, trans: ['Directional', 'Fade', 'Clothesline', 'CrossZoom'], tw: 800, cf: F.sans, cw: 500, fxCol: PAPER_FX },
  pop: { id: 'pop', name: '스낵 팝', desc: '원색 바탕 · 화면을 채운 글자', frame: 'pop', look: 'bright', stamp: false, trans: ['PolkaDotsCurtain', 'CardDeal', 'CrossZoom', 'Directional'], tw: 400, cf: F.sans, cw: 700 },
  motion: { id: 'motion', quiet: ['sparkle'], name: '흩날리는 사진', desc: '떠다니는 카드 · 반듯한 손글씨', frame: 'motion', look: 'none', stamp: false, trans: ['CardDeal', 'CrossZoom', 'Directional', 'Snapshot'], tw: 700, cf: F.sans, cw: 500, fxCol: PAPER_FX },
  line: { id: 'line', quiet: ['sparkle'], name: '한 줄 드로잉', desc: '푸른 바탕 · 이어 그린 선', frame: 'line', look: 'none', stamp: false, trans: ['SketchDissolve', 'Fade', 'Highlighter', 'Directional'], tw: 600, cf: F.sans, cw: 500 },
  casa: { id: 'casa', quiet: ['sparkle'], name: '따뜻한 오후', desc: '카멜색 면 · 문이 열리듯', frame: 'casa', look: 'none', stamp: false, trans: ['Fade', 'Dreamy', 'Directional', 'PhotoDevelop'], tw: 700, cf: F.batang, cw: 700 },
  road: { id: 'road', name: '로드 무비', desc: '화면 가득 사진 · 포스터 글자', frame: 'road', look: 'none', stamp: false, trans: ['CrossZoom', 'FilmBurn', 'Fade', 'SlideProjector'], tw: 400, cf: F.batang, cw: 700 },
  night: { id: 'night', name: '심야 상영', desc: '어두운 방 · 호박색 불빛', frame: 'night', look: 'none', stamp: false, trans: ['Dreamy', 'Fade', 'PhotoDevelop', 'CrossZoom'], tw: 400, cf: F.sans, cw: 400 },
  mono: { id: 'mono', quiet: ['sparkle'], flat: true, name: '흑백 사진관', desc: '흑백 사진 · 굵은 흰 글자', frame: 'mono', look: 'mono', stamp: false, trans: ['Snapshot', 'Fade', 'CrossZoom', 'SlideProjector'], tw: 400, cf: F.sans, cw: 500 },
};

/* ---------- 공용 도구 ---------- */
export const MON = ['', 'JANUARY', 'FEBRUARY', 'MARCH', 'APRIL', 'MAY', 'JUNE', 'JULY', 'AUGUST', 'SEPTEMBER', 'OCTOBER', 'NOVEMBER', 'DECEMBER'];
export const WD = ['일요일', '월요일', '화요일', '수요일', '목요일', '금요일', '토요일'];
export const srcOf = (it) => asSrc(it && (it.sample ? it.src : it.thumb));
// 크게 그릴 사진: 렌더러가 읽어 둔 원본, 아직이면 작은 그림
export const bigSrc = (R, it) => (it && (it.sample || it.type === 'photo') ? asSrc(R.img(it)) : null) || srcOf(it);
export const backOut = (x) => { x = clamp(x, 0, 1); const c = 1.70158; return 1 + (c + 1) * (x - 1) ** 3 + c * (x - 1) ** 2; };
export const gtime = (s, lt) => (s.start || 0) + lt; // 영상 전체에서의 시각(떠다니는 것이 장면을 넘어 이어지게)
export const kOf = (s, lt) => (s.kind === 'photo' ? kbAt(s, lt) : { z: 1, x: 0, y: 0, r: 0 });
// 테마가 사진 곁에 쓰는 날짜 글(12-23 사용자 요청, PRD F3-11).
// - dOf: 그 사진에 써도 되는 찍은 날짜. 날짜를 읽지 못했거나 다른 달로 옮긴 사진은 null(draw.js 의 shotOf)이고, 「날짜 글」을 끄면(S.opt.dates) 모든 사진이 null 이다.
//   null 이면 날짜에서 나온 글(월·일, 요일, 연도, 시각)을 그리지 않고 테마마다 정해 둔 다른 글(달 이름, 사진 번호)을 쓴다.
// - mLab: 날짜 대신 쓰는 달 이름(「3월」). 「날짜 글」을 끄면 빈 글이라 그 자리에 아무것도 그리지 않는다.
export const datesOn = () => S.opt.dates !== false;
export const dOf = (it) => (datesOn() ? shotOf(it) : null);
export const mLab = (s) => (datesOn() ? `${s.month || ''}월` : '');
// - nLab: 사진 번호 글('No. 003', '3 / 12'). 「날짜 글」을 끄면 날짜 자리에 번호가 대신 나오지 않게 번호도 쓰지 않는다(12-23 사용자 요청: "아예 안 나오게"). 빈 글이면 그 글이 놓이는 딱지·카드도 그리지 않는다.
export const nLab = (t) => (datesOn() ? String(t) : '');
export const mdOf = (d) => `${d.getMonth() + 1}월 ${d.getDate()}일`;
// 자막(문구)이 있는 사진인가. 테마의 날짜 글이 자막 자리(화면 아래 가운데)와 겹치는 테마(로드 무비, 모눈 노트, 숲속 캠프)는 그 날짜 글을 그리지 않는다(F1-17, 12-12). 옵션 타일(mini)에는 자막이 없다.
export const capOn = (R, s) => !!(s.item && s.item.caption) && R.mode !== 'mini';
export const pad2 = (n) => String(n).padStart(2, '0'), pad3 = (n) => String(n).padStart(3, '0');
export const firsts = (R, n) => ((R.plan && R.plan.segs) || []).filter((x) => x.item).slice(0, n).map((x) => x.item);
// 학년도(3월이 든 해). 넣은 사진이 없어 예시 사진만 있을 때는 첫 사진의 날짜로 정한다.
// 연도별 정리(S.opt.byYear, PRD F1-21)를 켜면 여러 해가 들어가므로 영상의 첫 사진과 마지막 사진의 학년도를 쓴다(lyOf 는 마지막 학년도).
const yearsOf = (R) => { const P = R.plan; if (!P) return [0, 0]; if (!P._ys) { const its = (P.segs || []).filter((x) => x.item && x.item.gkey).map((x) => x.item); P._ys = its.length ? [syOf(its[0].gkey), syOf(its[its.length - 1].gkey)] : [0, 0]; } return P._ys; };
export const fyOf = (R) => { if (S.opt.byYear) return yearsOf(R)[0]; if (S.year) return S.year; const it = firsts(R, 1)[0]; return it && it.gkey ? syOf(it.gkey) : 0; };
export const lyOf = (R) => (S.opt.byYear ? yearsOf(R)[1] : 0) || fyOf(R);
// 한 해의 처음과 끝: '2025. 3 – 2026. 2', 1월에 시작하면 '2025. 1 – 2025. 12'(시작하는 달은 S.opt.startM, PRD F1-22)
const spanOf = (y0, y1) => `${y0}. ${S.opt.startM} – ${endYear(y1)}. ${endMonth()}`;
export const yearSpan = (R) => { const y = fyOf(R); return y ? spanOf(y, lyOf(R)) : ''; };
// 한 해의 앞뒤에 따로 적는 연도(로드 무비, 와인빛 저녁). 1월에 시작하는 한 해면 앞뒤가 같은 연도라 달까지 적는다.
export const yearEnds = (R) => { const y = fyOf(R), e = endYear(lyOf(R)); return !y ? null : y === e ? [`${y}. ${S.opt.startM}`, `${e}. ${endMonth()}`] : [String(y), String(e)]; };
// 챕터 카드의 글(12-24 사용자 요청, PRD F1-21·7.2). 해 챕터(s.year, plan.js)는 큰 글자가 '2021', 로마자 표지가 'FIRST YEAR', 작은 연도 글이 '2021. 3 – 2022. 2'다.
// 테마의 챕터에서 달 글자를 쓸 때는 s.month + '월' 대신 cLab(s) 를, MON[s.month] 대신 cMon(s) 를, 연도 글은 cYear(s) 를 쓴다.
const ORD = ['', 'FIRST', 'SECOND', 'THIRD', 'FOURTH', 'FIFTH', 'SIXTH', 'SEVENTH', 'EIGHTH', 'NINTH', 'TENTH', 'ELEVENTH', 'TWELFTH'];
export const cLab = (s) => (s.year ? String(s.year) : s.month + '월');
export const cMon = (s) => (s.year ? (ORD[s.no] ? ORD[s.no] + ' YEAR' : 'YEAR ' + s.no) : MON[s.month] || '');
export const cYear = (s) => (s.year ? spanOf(s.year, s.year) : String(Math.floor(s.key / 100)));
export const cap1 = (t) => (t || '').charAt(0) + (t || '').slice(1).toLowerCase();
// 숫자와 '월'을 따로 그리는 테마(운동회 점수판, 별자리)의 해 챕터는 '21' + '년'으로 그린다.
export const cNum = (s) => (s.year ? pad2(s.year % 100) : String(s.month));
export const cUnit = (s) => (s.year ? '년' : '월');
// 해 챕터의 큰 글자는 달 글자를 놓던 자리('12월'의 너비)에 들어가게 줄인다. 지금 글꼴(ctx.font)로 재고, 달 챕터는 늘 1 이다.
export const cFit = (ctx, s) => { if (!s.year) return 1; const w = ctx.measureText(cLab(s)).width, w0 = ctx.measureText('12월').width; return w > w0 ? w0 / w : 1; };
// rise 로 큰 챕터 글자를 그린다. 줄일 때는 글자를 놓는 점(x, y)을 중심으로 줄여 맞춤이 그대로다.
export function cRise(ctx, s, x, y, size, k, sk) { const f = cFit(ctx, s); if (f === 1) { rise(ctx, cLab(s), x, y, size, k, sk); return; } ctx.save(); ctx.translate(x, y); ctx.scale(f, f); rise(ctx, cLab(s), 0, 0, size, k, sk); ctx.restore(); }
export const dims = (R) => ({ W: R.W, H: R.H, T: R.H > R.W, m: Math.min(R.W, R.H) });
export const px1 = (R, n = 2) => Math.max(1, n * R.s * (R.H > R.W ? 1.78 : 1));
// 사진·영상이 몇 번째 장면인지(1부터)와 모두 몇 장인지
export function ordOf(R, s) {
  const P = R.plan; if (!P || !s.item) return [1, 1];
  if (!P._ord) { P._ord = new Map(); let n = 0; for (const x of P.segs) if (x.item) P._ord.set(x.item.id, ++n); P._n = n; }
  return [P._ord.get(s.item.id) || 1, P._n || 1];
}
// 제목을 두 줄로: 가운데에 가까운 빈칸에서 나눈다. 빈칸이 없으면 글자 수의 반에서 나눈다(짧으면 한 줄).
export function halves(t) {
  t = String(t || '').trim(); const sp = [...t.matchAll(/\s+/g)].map((x) => x.index);
  if (sp.length) { const mid = t.length / 2, i = sp.reduce((a, b) => (Math.abs(b - mid) < Math.abs(a - mid) ? b : a)); return [t.slice(0, i).trim(), t.slice(i).trim()]; }
  const c = [...t], h = Math.ceil(c.length / 2); return c.length < 5 ? [t, ''] : [c.slice(0, h).join(''), c.slice(h).join('')];
}
export const font = (ctx, wt, size, fam) => { if (fam.fam) { wt = fam.wt || wt; fam = fam.fam; } ctx.font = `${wt} ${Math.max(1, Math.round(size))}px ${fam}`; };
// 사진 칸: 가로세로 비를 lo~hi 로 묶어 maxW × maxH 안에 맞춘다.
export function boxOf(it, maxW, maxH, lo = 0.75, hi = 1.6) { const ar = clamp((it && it.aspect) || 1.5, lo, hi); let h = maxH, w = h * ar; if (w > maxW) { w = maxW; h = w / ar; } return [w, h]; }
export function photo(ctx, s, lt, src, x, y, w, h) {
  if (src) { const k = kOf(s, lt); cover(ctx, src, x, y, w, h, 1 + (k.z - 1) * 0.6, k.x, k.y); } else { ctx.fillStyle = '#cfcac0'; ctx.fillRect(x, y, w, h); }
}
// 모서리가 둥근 그림
export function pic(ctx, src, x, y, w, h, r, z = 1) { ctx.save(); rr(ctx, x, y, w, h, r); ctx.clip(); if (src) cover(ctx, src, x, y, w, h, z); else { ctx.fillStyle = '#cfcac0'; ctx.fillRect(x, y, w, h); } ctx.restore(); }
// 글줄이 가림막 안에서 아래에서 올라온다(k 0→1). sk: 글자를 기울이는 정도. 지금의 글꼴·색·맞춤을 쓴다.
export function rise(ctx, text, x, y, size, k, sk = 0) {
  if (!text || k <= 0) return; k = clamp(k, 0, 1);
  const up = ctx.textBaseline === 'alphabetic' ? size * 1.02 : size * 0.68, dn = ctx.textBaseline === 'alphabetic' ? size * 0.26 : size * 0.68;
  ctx.save(); ctx.beginPath(); ctx.rect(x - 2e4, y - up, 4e4, up + dn); ctx.clip(); ctx.transform(1, 0, sk, 1, x, y + (1 - k) * (up + dn)); ctx.fillText(text, 0, 0); ctx.restore();
}
// 글자 사이를 벌린 작은 글(로마자 표지)
export function spaced(ctx, text, x, y, sp, align = 'left') {
  const ch = [...String(text)], ws = ch.map((c) => ctx.measureText(c).width), w = ws.reduce((a, b) => a + b, 0) + sp * (ch.length - 1), al = ctx.textAlign;
  let p = align === 'center' ? x - w / 2 : align === 'right' ? x - w : x; ctx.textAlign = 'left';
  ch.forEach((c, i) => { ctx.fillText(c, p, y); p += ws[i] + sp; }); ctx.textAlign = al; return w;
}
// 좁고 높은 글자: 가로로만 눌러 그린다
function narrow(ctx, text, x, y, sx, align = 'left') { ctx.save(); ctx.translate(x, y); ctx.scale(sx, 1); ctx.textAlign = align; ctx.fillText(text, 0, 0); ctx.restore(); }
// 알약 모양 딱지
export function sticker(ctx, text, x, y, size, fam, wt, bg, fg, rot, k) {
  if (!text || k <= 0) return; ctx.save(); font(ctx, wt, size, fam); const w = ctx.measureText(text).width + size * 1.5, h = size * 1.9;
  ctx.translate(x, y); ctx.rotate(rot); ctx.scale(k, k); ctx.fillStyle = bg; rr(ctx, -w / 2, -h / 2, w, h, h / 2); ctx.fill();
  ctx.fillStyle = fg; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillText(text, 0, size * 0.04); ctx.restore();
}
// 꽉 채우는 사진(가로가 긴 사진은 채우고, 아니면 흐린 바탕 위에 다 보이게)
function bleed(R, ctx, s, lt, src, x, y, w, h) {
  const it = s.item; if (!src) { ctx.fillStyle = '#1b1512'; ctx.fillRect(x, y, w, h); return; }
  const k = kOf(s, lt);
  const ar = w / h; if (it.aspect >= ar * 0.72 && it.aspect <= ar * 1.75) { cover(ctx, src, x, y, w, h, k.z, k.x, k.y); return; }
  ctx.save(); ctx.beginPath(); ctx.rect(x, y, w, h); ctx.clip();
  const tiny = tinyOf(it); if (tiny) { ctx.drawImage(tiny, x - w * 0.06, y - h * 0.06, w * 1.12, h * 1.12); ctx.fillStyle = 'rgba(0,0,0,.4)'; ctx.fillRect(x, y, w, h); } else { ctx.fillStyle = '#1b1512'; ctx.fillRect(x, y, w, h); }
  const [fw, fh] = fitBox(src, w * 0.94, h * 0.94 * (1 + (k.z - 1) * 0.35)); ctx.drawImage(src.img, x + (w - fw) / 2, y + (h - fh) / 2, fw, fh); ctx.restore();
}
function grain(x, W, H, s, r, n, a, b) { n = Math.round((n * W * H) / 2073600); for (let i = 0; i < n; i++) { x.fillStyle = b && r() < 0.5 ? b : a; const d = (0.7 + r() * 1.5) * s; x.fillRect(r() * W, r() * H, d, d); } }
export const plainWrite = (R, ctx, text, x, y, col, seed, k) => { if (!text || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore(); };

/* ---------- 매거진 ---------- */
const MAG = { paper: '#F8F6F1', ink: '#151515', mat: '#ECE9E1', red: '#D8412F' }, MAG_SX = 0.64;
function magTile(ctx, it, x, y, w, h, k) {
  if (k <= 0) return; const p = w * 0.13, s = srcOf(it);
  ctx.save(); ctx.globalAlpha *= clamp(k * 1.6, 0, 1); ctx.translate(0, (1 - k) * h * 0.22); ctx.fillStyle = MAG.mat; ctx.fillRect(x, y, w, h); if (s) cover(ctx, s, x + p, y + p, w - 2 * p, h - 2 * p); ctx.restore();
}
const mag = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), mx = W * 0.045, cols = T ? 3 : 6, its = firsts(R, 6), gap = W * 0.014, tw = (W - 2 * mx - gap * (cols - 1)) / cols, th = tw * 1.16, top = H * (T ? 0.055 : 0.075);
    ctx.fillStyle = MAG.paper; ctx.fillRect(0, 0, W, H);
    its.forEach((it, i) => magTile(ctx, it, mx + (i % cols) * (tw + gap), top + Math.floor(i / cols) * (th + gap), tw, th, easeOut((lt - 0.1 - i * 0.08) / 0.7)));
    const rows = Math.max(1, Math.ceil(its.length / cols)), ly = top + rows * th + (rows - 1) * gap + m * 0.045;
    ctx.fillStyle = MAG.ink; ctx.fillRect(mx, ly, (W - 2 * mx) * easeOut((lt - 0.4) / 1), px1(R));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.9) / 0.8); font(ctx, 500, m * 0.028, F.sans); ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(S.opt.sub, mx, ly + m * 0.02);
    ctx.textAlign = 'right'; ctx.fillText(yearSpan(R), W - mx, ly + m * 0.02); ctx.restore();
    // 큰 제목: 아래에 붙여 화면 너비를 채운다(세로 영상은 두 줄)
    const lines = (T ? halves(S.opt.title) : [S.opt.title]).filter(Boolean); let by = H - m * 0.04; ctx.textBaseline = 'alphabetic';
    for (let i = lines.length - 1; i >= 0; i--) {
      font(ctx, 900, 100, bigF('mag')); const w100 = Math.max(1, ctx.measureText(lines[i]).width) * MAG_SX, size = Math.min(H * (T ? 0.19 : 0.4), ((W - 2 * mx) / w100) * 100), k = easeOut((lt - 0.5 - i * 0.15) / 1.1);
      font(ctx, 900, size, bigF('mag')); by -= size * 0.14; ctx.save(); ctx.beginPath(); ctx.rect(0, by - size * 1.02, W, size * 1.28); ctx.clip(); narrow(ctx, lines[i], mx, by + (1 - k) * size * 1.3, MAG_SX); ctx.restore();
      by -= size * 0.9;
    }
  },
  chapter(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), mx = W * 0.045, txt = cLab(s), size = T ? Math.min(H * 0.33, W * 0.6) : H * 0.62, by = T ? H * 0.41 : H * 0.8, k = easeOut(lt / 0.9);
    ctx.fillStyle = MAG.paper; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = MAG.ink; ctx.textBaseline = 'alphabetic'; font(ctx, 900, size, bigF('mag')); const sx = MAG_SX * cFit(ctx, s), tw = ctx.measureText(txt).width * sx;
    ctx.save(); ctx.beginPath(); ctx.rect(0, by - size * 1.02, W, size * 1.28); ctx.clip(); narrow(ctx, txt, mx, by + (1 - k) * size * 1.3, sx); ctx.restore();
    const cx = T ? mx : Math.max(mx + tw + W * 0.05, W * 0.56), cw = W - mx - cx, cy = T ? H * 0.5 : H * 0.26, sub = chapSub(s.key);
    ctx.fillRect(cx, cy, cw * easeOut((lt - 0.3) / 0.9), px1(R));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.6) / 0.7); font(ctx, 600, m * 0.021, F.sans); ctx.textBaseline = 'top'; spaced(ctx, cMon(s), cx, cy + m * 0.022, m * 0.007);
    ctx.textAlign = 'right'; ctx.fillText(cYear(s), cx + cw, cy + m * 0.022); ctx.restore();
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; const fs = fitFont(ctx, sub, midF(F.serif), 700, m * 0.062, cw); rise(ctx, sub, cx, cy + m * 0.125, fs, easeOut((lt - 0.5) / 0.8));
    const its = (s.items || []).slice(0, 2), w = Math.min(cw * 0.47, m * 0.42), h = w * 1.16;
    its.forEach((it, i) => magTile(ctx, it, cx + i * (w + cw * 0.06), cy + m * 0.2, w, h, easeOut((lt - 0.6 - i * 0.12) / 0.7)));
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), mx = W * 0.045, it = s.item, [n] = ordOf(R, s), d = dOf(it), flip = !T && n % 2 === 0;
    ctx.fillStyle = MAG.paper; ctx.fillRect(0, 0, W, H);
    const [w, h] = T ? boxOf(it, W - 2 * mx, H * 0.56) : boxOf(it, W * 0.58, H * 0.78), x = T ? (W - w) / 2 : flip ? W - mx - w : mx, y = T ? H * 0.085 : (H - h) / 2, k = easeOut(lt / 0.9);
    ctx.save(); ctx.beginPath(); ctx.rect(x, y + h * (1 - k), w, h * k); ctx.clip(); photo(ctx, s, lt, src, x, y, w, h); ctx.restore();
    // 글 단: 위에 가는 줄과 작은 표지, 아래에 큰 날짜 숫자
    const cx = T || flip ? mx : x + w + W * 0.05, cr = T || !flip ? W - mx : x - W * 0.05, cw = cr - cx, ty = T ? y + h + m * 0.07 : y, size = m * (T ? 0.3 : 0.34), by = T ? ty + m * 0.06 + size * 0.9 : y + h;
    ctx.fillStyle = MAG.ink; ctx.fillRect(cx, ty, cw * easeOut((lt - 0.2) / 0.8), px1(R));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.6); font(ctx, 600, m * 0.021, F.sans); ctx.textBaseline = 'top'; ctx.textAlign = 'left'; ctx.fillText(nLab('No. ' + pad3(n)), cx, ty + m * 0.022);
    spaced(ctx, `${MON[s.month] || ''} ${d ? d.getFullYear() : ''}`.trim(), cr, ty + m * 0.022, m * 0.006, 'right'); ctx.restore();
    const big = d ? String(d.getDate()) : nLab(pad2(n)), k2 = easeOut((lt - 0.35) / 0.9);
    font(ctx, 900, size, bigF('mag')); ctx.textBaseline = 'alphabetic'; ctx.save(); ctx.beginPath(); ctx.rect(cx - 4, by - size * 1.02, cw + 8, size * 1.28); ctx.clip(); narrow(ctx, big, cx, by + (1 - k2) * size * 1.3, MAG_SX); ctx.restore();
    if (d) {
      const bw = ctx.measureText(big).width * MAG_SX, lab = `${d.getMonth() + 1}월`, lab2 = WD[d.getDay()]; ctx.textBaseline = 'alphabetic'; ctx.textAlign = 'left';
      font(ctx, 700, m * 0.05, midF(F.serif)); rise(ctx, lab, cx + bw + m * 0.025, by - size * 0.42, m * 0.05, easeOut((lt - 0.55) / 0.7));
      font(ctx, 500, m * 0.026, F.sans); ctx.globalAlpha = easeOut((lt - 0.8) / 0.6); ctx.fillText(lab2, cx + bw + m * 0.027, by - size * 0.42 + m * 0.045); ctx.globalAlpha = 1;
    }
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 우리 반 전시회 ---------- */
const GAL = { wall: '#E8E5DE', dark: '#151A29', ink: '#15171C', gray: '#6B6E76', red: '#C4402F' };
function galWall(R, ctx) {
  const { W, H } = R, top = H * 0.085, fl = H * 0.85;
  ctx.fillStyle = GAL.wall; ctx.fillRect(0, 0, W, H); ctx.fillStyle = GAL.dark; ctx.fillRect(0, 0, W, top);
  const g = ctx.createLinearGradient(0, fl, 0, H); g.addColorStop(0, '#2A3147'); g.addColorStop(1, GAL.dark); ctx.fillStyle = g; ctx.fillRect(0, fl, W, H - fl);
  ctx.fillStyle = 'rgba(0,0,0,.18)'; ctx.fillRect(0, fl - px1(R, 3), W, px1(R, 3));
}
// 벽에 떨어지는 조명
function galLight(R, ctx, cx, cy, rx, ry, a = 1) {
  ctx.save(); ctx.beginPath(); ctx.rect(0, R.H * 0.085, R.W, R.H * 0.765 - px1(R, 3)); ctx.clip(); ctx.translate(cx, cy); ctx.scale(rx, ry); const g = ctx.createRadialGradient(0, 0, 0, 0, 0, 1);
  g.addColorStop(0, `rgba(255,254,249,${0.96 * a})`); g.addColorStop(0.62, `rgba(255,254,249,${0.55 * a})`); g.addColorStop(1, 'rgba(255,254,249,0)');
  ctx.fillStyle = g; ctx.beginPath(); ctx.arc(0, 0, 1, 0, TAU); ctx.fill(); ctx.restore();
}
// 액자(검은 테, 흰 속지). draw(x, y, w, h) 가 그림을 그린다.
function galFrame(R, ctx, cx, cy, w, h, draw) {
  const m = Math.min(R.W, R.H), mat = m * 0.02, fr = Math.max(1.5, m * 0.007), ow = w + 2 * (mat + fr), oh = h + 2 * (mat + fr), x = cx - ow / 2, y = cy - oh / 2;
  ctx.save(); ctx.shadowColor = 'rgba(20,22,30,.3)'; ctx.shadowBlur = m * 0.035; ctx.shadowOffsetY = m * 0.018; ctx.fillStyle = '#16181D'; ctx.fillRect(x, y, ow, oh); ctx.restore();
  ctx.fillStyle = '#FFFFFF'; ctx.fillRect(x + fr, y + fr, ow - 2 * fr, oh - 2 * fr); draw(cx - w / 2, cy - h / 2, w, h);
}
const thumbIn = (ctx, it) => (x, y, w, h) => { const t = srcOf(it); if (t) cover(ctx, t, x, y, w, h); else { ctx.fillStyle = '#cfcac0'; ctx.fillRect(x, y, w, h); } };
const gallery = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), its = firsts(R, 6), fh = H * (T ? 0.2 : 0.34), cy = H * (T ? 0.6 : 0.47), gap = m * 0.16;
    galWall(R, ctx);
    ctx.save(); if (!T) { ctx.beginPath(); ctx.rect(W * 0.4, 0, W, H); ctx.clip(); }
    let x = (T ? W * 0.14 : W * 0.5) - lt * m * 0.035 + (1 - easeOut(lt / 1.6)) * W * 0.12;
    for (const it of its) { const fw = fh * clamp(it.aspect || 1.4, 0.75, 1.5); galLight(R, ctx, x + fw / 2, cy, fw * 1.05, fh * 0.98); galFrame(R, ctx, x + fw / 2, cy, fw, fh, thumbIn(ctx, it)); x += fw + gap; }
    ctx.restore();
    if (!T) { const g = ctx.createLinearGradient(W * 0.4, 0, W * 0.5, 0); g.addColorStop(0, GAL.wall); g.addColorStop(1, 'rgba(232,229,222,0)'); ctx.fillStyle = g; ctx.fillRect(W * 0.4, H * 0.085, W * 0.1, H * 0.765 - px1(R, 3)); }
    const x0 = W * 0.06, y0 = H * (T ? 0.2 : 0.4); ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = GAL.ink;
    const fs = fitFont(ctx, S.opt.title, bigF('gallery'), 800, m * 0.11, W * (T ? 0.86 : 0.33)); rise(ctx, S.opt.title, x0, y0, fs, easeOut((lt - 0.3) / 0.9));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.8) / 0.8); ctx.fillStyle = GAL.gray; fitFont(ctx, S.opt.sub, F.sans, 500, m * 0.03, W * (T ? 0.86 : 0.33)); ctx.fillText(S.opt.sub, x0, y0 + fs * 0.62 + m * 0.035);
    ctx.fillStyle = GAL.ink; ctx.fillRect(x0, y0 + fs * 0.62 + m * 0.085, m * 0.05, px1(R));
    ctx.fillStyle = GAL.gray; font(ctx, 500, m * 0.022, F.sans); ctx.fillText(yearSpan(R), x0, y0 + fs * 0.62 + m * 0.125); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), x0 = W * 0.06, y0 = H * (T ? 0.25 : 0.44), size = m * 0.3, it = (s.items || [])[0], sub = chapSub(s.key);
    galWall(R, ctx);
    if (it) {
      const fh = H * (T ? 0.3 : 0.46), fw = fh * clamp(it.aspect || 1.4, 0.75, 1.4), e = easeOut(lt / 1.1), cx = W * (T ? 0.5 : 0.72) + (1 - e) * W * 0.06, cy = H * (T ? 0.63 : 0.47);
      ctx.save(); ctx.globalAlpha = clamp(e * 1.5, 0, 1); galLight(R, ctx, cx, cy, fw * 1.05, fh * 0.98); galFrame(R, ctx, cx, cy, fw, fh, thumbIn(ctx, it)); ctx.restore();
    }
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = GAL.ink; font(ctx, 800, size, bigF('gallery')); cRise(ctx, s, x0, y0, size, easeOut(lt / 0.8));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.7); ctx.fillStyle = GAL.gray; font(ctx, 600, m * 0.021, F.sans); spaced(ctx, cMon(s), x0 + m * 0.01, y0 - size * 0.66, m * 0.007);
    ctx.fillStyle = GAL.ink; fitFont(ctx, sub, midF(F.sans), 500, m * 0.045, W * (T ? 0.86 : 0.4)); ctx.fillText(sub, x0 + m * 0.01, y0 + size * 0.7); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), it = s.item, [n] = ordOf(R, s), d = dOf(it), drift = lerp(m * 0.025, -m * 0.025, clamp(lt / s.dur, 0, 1));
    const [w, h] = boxOf(it, W * (T ? 0.7 : 0.5), H * (T ? 0.48 : 0.56)), cx = W * (T ? 0.5 : 0.47) + drift, cy = H * 0.465, gap = m * 0.4, e = easeOut(lt / 0.8);
    galWall(R, ctx);
    for (const [nb, dir] of [[s.prevItem, -1], [s.nextItem, 1]]) {
      if (!nb) continue; const [nw, nh] = boxOf(nb, W * 0.3, H * (T ? 0.3 : 0.4)), nx = cx + dir * (w / 2 + gap + nw / 2);
      galLight(R, ctx, nx, cy, nw * 1.05, nh * 0.98, 0.7); galFrame(R, ctx, nx, cy, nw, nh, thumbIn(ctx, nb));
    }
    galLight(R, ctx, cx, cy, w * 0.98, h * 0.98);
    galFrame(R, ctx, cx, cy, w, h, (x, y, pw, ph) => { ctx.save(); ctx.beginPath(); ctx.rect(x, y, pw, ph); ctx.clip(); photo(ctx, s, lt, src, x, y, pw, ph); ctx.restore(); });
    // 작품 설명 카드
    const cw = m * 0.21, ch = m * 0.082, px = T ? cx - cw / 2 : cx + w / 2 + m * 0.085, py = T ? cy + h / 2 + m * 0.085 : cy + h / 2 - ch + m * 0.027;
    const lab = d ? mdOf(d) : mLab(s), no = nLab('No. ' + pad3(n));
    if (lab || no) {
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.4) / 0.6); ctx.translate(0, (1 - e) * m * 0.01); ctx.shadowColor = 'rgba(20,22,30,.16)'; ctx.shadowBlur = m * 0.012; ctx.shadowOffsetY = m * 0.004; ctx.fillStyle = '#FFFFFF'; ctx.fillRect(px, py, cw, ch); ctx.shadowColor = 'transparent';
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = GAL.ink; font(ctx, 700, m * 0.026, F.sans); ctx.fillText(lab, px + m * 0.018, py + ch * 0.36);
    ctx.fillStyle = GAL.gray; font(ctx, 500, m * 0.018, F.sans); ctx.fillText(no, px + m * 0.018, py + ch * (lab ? 0.72 : 0.52)); ctx.restore();
    }
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.015, cy + h / 2 - m * 0.02);
  },
};

/* ---------- 스낵 팝 ---------- */
const POP = { cream: '#F8EEDD', dark: '#2B1B17', bgs: ['#EE9C85', '#EFB73E', '#63C5A0', '#6FB4EA', '#B596E6', '#F08FB4'], chip: ['#F8EEDD', '#F8EEDD', '#E8642C', '#FFD9A0'] };
const popBg = (month) => POP.bgs[(((month || 3) - 3) % 6 + 6) % 6]; // 3월이 첫 색
// 떠다니는 과자 조각
function popChips(R, ctx, g, seed, n, k = 1) {
  const { W, H, m } = dims(R), r = rng(seed + 77);
  for (let i = 0; i < n; i++) {
    const bx = r() * W, by = r() * H * 0.84, sz = m * (0.016 + r() * 0.026), ph = r() * TAU, kind = Math.floor(r() * 3), col = POP.chip[Math.floor(r() * POP.chip.length)], sp = (r() - 0.5) * 0.7;
    ctx.save(); ctx.globalAlpha *= clamp(k, 0, 1); ctx.translate(bx + Math.sin(g * 0.5 + ph) * m * 0.014, by + Math.cos(g * 0.7 + ph) * m * 0.018); ctx.rotate(ph + g * sp); ctx.fillStyle = col;
    if (kind === 0) { rr(ctx, -sz, -sz * 0.45, sz * 2, sz * 0.9, sz * 0.45); ctx.fill(); } else if (kind === 1) { ctx.beginPath(); ctx.arc(0, 0, sz * 0.62, 0, TAU); ctx.fill(); } else { ctx.beginPath(); ctx.arc(0, 0, sz * 0.85, 0, Math.PI); ctx.fill(); }
    ctx.restore();
  }
}
// 아래에 흐르는 글줄
function popTicker(R, ctx, g, bg, words) {
  const { W, H, m } = dims(R), h = m * 0.064, y = H - h, gap = m * 0.07; words = words.filter(Boolean); if (!words.length) return;
  ctx.save(); ctx.fillStyle = bg; ctx.fillRect(0, y, W, h); ctx.fillStyle = POP.dark; ctx.fillRect(0, y, W, px1(R));
  font(ctx, 700, m * 0.022, F.sans); ctx.textAlign = 'left'; ctx.textBaseline = 'middle';
  const ws = words.map((t) => ctx.measureText(t).width), total = ws.reduce((a, b) => a + b + gap, 0); let x = -((g * m * 0.045) % total);
  for (let guard = 0; x < W && guard < 200; guard++) { const i = guard % words.length; ctx.fillText(words[i], x, y + h * 0.54); ctx.save(); ctx.translate(x + ws[i] + gap / 2, y + h * 0.52); star4(ctx, m * 0.008); ctx.restore(); x += ws[i] + gap; }
  ctx.restore();
}
const pop = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), g = gtime(s, lt), bg = POP.bgs[0], lines = halves(S.opt.title).filter(Boolean), hero = firsts(R, 1)[0];
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); popChips(R, ctx, g, 3, 10, easeOut((lt - 0.3) / 0.8));
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = POP.cream;
    const sizes = lines.map((t) => fitFont(ctx, t, bigF('pop'), 400, m * (T ? 0.34 : 0.27), W * 0.9)), th = sizes.reduce((a, b) => a + b, 0); let y = H * (T ? 0.3 : 0.37) - th / 2;
    lines.forEach((t, i) => { font(ctx, 400, sizes[i], bigF('pop')); rise(ctx, t, W / 2, y + sizes[i] * 0.5, sizes[i], easeOut((lt - 0.2 - i * 0.16) / 0.8)); y += sizes[i]; });
    const side = m * (T ? 0.5 : 0.36), k = backOut((lt - 0.8) / 0.7), cx = W / 2, cy = Math.max(y + side * 0.42, H * (T ? 0.62 : 0.74));
    if (hero && k > 0) {
      const src = bigSrc(R, hero); ctx.save(); ctx.translate(cx, cy + Math.sin(g * 1.2) * m * 0.006); ctx.rotate(-0.07 + Math.sin(g * 0.8) * 0.012); ctx.scale(k, k);
      ctx.fillStyle = 'rgba(43,27,23,.22)'; rr(ctx, -side / 2 + m * 0.012, -side / 2 + m * 0.016, side, side, side * 0.22); ctx.fill(); pic(ctx, src, -side / 2, -side / 2, side, side, side * 0.22); ctx.restore();
    }
    popTicker(R, ctx, g, bg, [S.opt.sub, 'ENDING CREDITS', yearSpan(R)]);
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), g = gtime(s, lt), bg = popBg(s.month), size = m * 0.52, cy = H * 0.45, k = lerp(0.7, 1, backOut(lt / 0.7));
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H); popChips(R, ctx, g, s.month * 13, 9);
    ctx.save(); ctx.globalAlpha = clamp(lt / 0.25, 0, 1); ctx.translate(W / 2, cy); ctx.scale(k, k); ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = POP.cream; font(ctx, 400, size, bigF('pop')); const f = cFit(ctx, s); ctx.scale(f, f); ctx.fillText(cLab(s), 0, 0); ctx.restore();
    sticker(ctx, chapSub(s.key), W / 2 + m * 0.16, cy + size * 0.42, m * 0.042, midF(F.sans), 800, POP.dark, POP.cream, -0.1, backOut((lt - 0.45) / 0.5));
    popTicker(R, ctx, g, bg, [cMon(s), S.opt.sub, cYear(s)]);
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), g = gtime(s, lt), it = s.item, [n] = ordOf(R, s), d = dOf(it), bg = popBg(s.month), word = MON[s.month] || 'CLASS', cy = H * 0.465, kb = kOf(s, lt);
    ctx.fillStyle = bg; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = POP.cream; font(ctx, 400, 100, F.cond); const size = Math.min(H * (T ? 0.34 : 0.62), ((W * 0.96) / Math.max(1, ctx.measureText(word).width)) * 100);
    font(ctx, 400, size, F.cond); ctx.fillText(word, W / 2 + lerp(m * 0.03, -m * 0.03, clamp(lt / s.dur, 0, 1)), cy + size * 0.04);
    popChips(R, ctx, g, (s.month || 1) * 13 + 5, 6);
    const [w, h] = boxOf(it, W * (T ? 0.8 : 0.54), H * (T ? 0.5 : 0.64)), k = lerp(0.8, 1, backOut(lt / 0.6)), rad = m * 0.03;
    ctx.save(); ctx.globalAlpha = clamp(lt / 0.2, 0, 1); ctx.translate(W / 2, cy); ctx.rotate(((kb.r || 0) * 0.45 * Math.PI) / 180); ctx.scale(k, k);
    ctx.fillStyle = 'rgba(43,27,23,.24)'; rr(ctx, -w / 2 + m * 0.012, -h / 2 + m * 0.016, w, h, rad); ctx.fill();
    ctx.save(); rr(ctx, -w / 2, -h / 2, w, h, rad); ctx.clip(); photo(ctx, s, lt, src, -w / 2, -h / 2, w, h); ctx.restore(); ctx.restore();
    sticker(ctx, d ? mdOf(d) : nLab('No. ' + n), W / 2 - w / 2 + m * 0.09, cy + h / 2 - m * 0.005, m * 0.036, F.sans, 800, POP.dark, POP.cream, -0.09, backOut((lt - 0.35) / 0.5));
    popTicker(R, ctx, g, bg, [`${s.month || ''}월`, S.opt.sub, S.opt.title]);
    if (stampOn()) stamp(R, ctx, it, W / 2 + w / 2 - m * 0.02, cy + h / 2 - m * 0.03);
  },
};

/* ---------- 흩날리는 사진 ---------- */
const MO = { bg: '#1B1B1D', panel: '#FFFFFF', ink: '#111113', gray: '#8A8A90', blue: '#2F6BFF' };
function moPanel(R, ctx) { const { W, H, m } = dims(R), p = m * 0.035; ctx.fillStyle = MO.bg; ctx.fillRect(0, 0, W, H); ctx.fillStyle = MO.panel; rr(ctx, p, p, W - 2 * p, H - 2 * p, m * 0.04); ctx.fill(); return p; }
function moCard(ctx, src, cx, cy, w, h, rot, a) { if (!src || a <= 0) return; ctx.save(); ctx.globalAlpha *= a; ctx.translate(cx, cy); ctx.rotate(rot); rr(ctx, -w / 2, -h / 2, w, h, Math.min(w, h) * 0.09); ctx.clip(); cover(ctx, src, -w / 2, -h / 2, w, h); ctx.restore(); }
// 떠다니는 작은 카드들. slots: 자리([x, y], 화면 비율), k: 가운데에서 퍼져 나온 정도, a: 진하기
function moFloat(R, ctx, items, t, seed, slots, k, a, big) {
  const { W, H, m } = dims(R), r = rng(seed + 9);
  items.forEach((it, i) => {
    const src = srcOf(it), sl = slots[i % slots.length], sz = m * (big ? 0.13 + r() * 0.09 : 0.085 + r() * 0.06), sp = 0.35 + r() * 0.4, ph = r() * TAU, tilt = (r() - 0.5) * 0.9, ar = clamp((it && it.aspect) || 1.3, 0.75, 1.5);
    if (!src) return;
    for (let j = 2; j >= 0; j--) {
      const tt = t - j * 0.07, x = lerp(W / 2, sl[0] * W, k) + Math.sin(tt * sp + ph) * m * 0.05, y = lerp(H / 2, sl[1] * H, k) + Math.cos(tt * sp * 0.8 + ph * 1.7) * m * 0.04;
      moCard(ctx, src, x, y, sz * ar, sz, tilt + Math.sin(tt * sp * 0.9 + ph) * 0.45, a * (j ? 0.16 : 1) * clamp(k * 2, 0, 1));
    }
  });
}
const MO_SLOTS = [[0.2, 0.52], [0.5, 0.46], [0.8, 0.5], [0.33, 0.74], [0.66, 0.72], [0.12, 0.8], [0.88, 0.78], [0.5, 0.8], [0.06, 0.4], [0.94, 0.36], [0.4, 0.58], [0.62, 0.56]];
const MO_EDGE = [[0.09, 0.36], [0.91, 0.3], [0.08, 0.8], [0.92, 0.78], [0.3, 0.93], [0.72, 0.08]];
const motion = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), g = gtime(s, lt), p = moPanel(R, ctx), [a, b] = halves(S.opt.title), x0 = p + m * 0.055, y0 = p + m * 0.115;
    moFloat(R, ctx, firsts(R, 12), g, 5, MO_SLOTS, easeOut((lt - 0.15) / 1.3), 1, true);
    ctx.textBaseline = 'middle'; ctx.fillStyle = MO.ink;
    ctx.textAlign = 'left'; const fa = fitFont(ctx, a, bigF('motion'), 600, m * 0.1 * own(1.25), W * (T ? 0.84 : 0.43)); rise(ctx, a, x0, y0, fa, easeOut((lt - 0.2) / 0.8));
    if (b) { ctx.textAlign = 'right'; const fb = fitFont(ctx, b, bigF('motion'), 600, m * 0.1 * own(1.25), W * (T ? 0.84 : 0.43)); rise(ctx, b, W - x0, T ? y0 + fa * 1.2 : y0, fb, easeOut((lt - 0.4) / 0.8)); }
    ctx.save(); ctx.globalAlpha = easeOut((lt - 1) / 0.8); ctx.textAlign = 'center'; ctx.fillStyle = MO.gray; fitFont(ctx, S.opt.sub, F.sans, 500, m * 0.027, W * 0.8); ctx.fillText(S.opt.sub, W / 2, H - p - m * 0.055); ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), p = moPanel(R, ctx), x0 = p + m * 0.055, y0 = p + m * 0.16, size = m * 0.22, sub = `(${chapSub(s.key)})`;
    const its = (s.items || []).slice(0, 8), n = its.length, cx = W / 2, cy = H * (T ? 0.64 : 0.66), rx = (T ? W * 0.32 : m * 0.5) * (n < 2 ? 0.12 : n < 3 ? 0.55 : 1), ry = m * 0.11, e = easeOut(lt / 1.2);
    its.map((it, i) => { const ang = (i / n) * TAU + lt * 0.4 + 0.6; return { it, ang, z: Math.sin(ang) }; }).sort((u, v) => u.z - v.z).forEach(({ it, ang, z }) => {
      const sc = (0.72 + 0.3 * (z * 0.5 + 0.5)) * e, hh = m * (n < 3 ? 0.34 : 0.22) * sc, ar = clamp(it.aspect || 1.3, 0.75, 1.5);
      moCard(ctx, srcOf(it), cx + Math.cos(ang) * rx * e, cy + z * ry, hh * ar, hh, Math.cos(ang) * 0.16, clamp(e * 1.4, 0, 1) * (0.55 + 0.45 * (z * 0.5 + 0.5)));
    });
    ctx.textBaseline = 'middle'; ctx.fillStyle = MO.ink; ctx.textAlign = 'left'; font(ctx, 700, size, bigF('motion')); cRise(ctx, s, x0, y0, size, easeOut(lt / 0.8));
    ctx.fillStyle = MO.gray; const fs = fitFont(ctx, sub, midF(F.sans), 500, m * 0.05, W * (T ? 0.84 : 0.5));
    if (T) rise(ctx, sub, x0, y0 + size * 0.85, fs, easeOut((lt - 0.4) / 0.7)); else { ctx.textAlign = 'right'; rise(ctx, sub, W - x0, y0, fs, easeOut((lt - 0.4) / 0.7)); }
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), g = gtime(s, lt), it = s.item, [n] = ordOf(R, s), d = dOf(it), p = moPanel(R, ctx), x0 = p + m * 0.055, y0 = p + m * 0.085, dir = n % 2 ? 1 : -1;
    const segs = (R.plan && R.plan.segs) || [], near = segs.filter((x) => x.item && x.item !== it && Math.abs(x.i - s.i) <= 6).map((x) => x.item).slice(0, 6);
    moFloat(R, ctx, near, g, n, MO_EDGE, 1, 0.5);
    const [w, h] = boxOf(it, W * (T ? 0.78 : 0.54), H * (T ? 0.52 : 0.62)), cx = W / 2, cy = H * (T ? 0.53 : 0.555), kb = kOf(s, lt), rad = Math.min(w, h) * 0.05;
    const at = (k) => [cx + lerp(W * 0.2 * dir, 0, k), cy + lerp(m * 0.05, 0, k), lerp(0.3 * dir, ((kb.r || 0) * 0.25 * Math.PI) / 180, k), lerp(0.78, 1, k)];
    const k = easeOut(lt / 0.8);
    if (k < 0.995 && src) for (let j = 3; j >= 1; j--) { const q = at(easeOut((lt - j * 0.06) / 0.8)); ctx.save(); ctx.globalAlpha = 0.14 * clamp(lt / 0.2, 0, 1); ctx.translate(q[0], q[1]); ctx.rotate(q[2]); ctx.scale(q[3], q[3]); rr(ctx, -w / 2, -h / 2, w, h, rad); ctx.clip(); cover(ctx, src, -w / 2, -h / 2, w, h); ctx.restore(); }
    const q = at(k); ctx.save(); ctx.globalAlpha = clamp(lt / 0.2, 0, 1); ctx.translate(q[0], q[1]); ctx.rotate(q[2]); ctx.scale(q[3], q[3]);
    ctx.save(); ctx.shadowColor = 'rgba(17,17,19,.2)'; ctx.shadowBlur = m * 0.05; ctx.shadowOffsetY = m * 0.022; ctx.fillStyle = '#fff'; rr(ctx, -w / 2, -h / 2, w, h, rad); ctx.fill(); ctx.restore();
    rr(ctx, -w / 2, -h / 2, w, h, rad); ctx.clip(); photo(ctx, s, lt, src, -w / 2, -h / 2, w, h); ctx.restore();
    ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; ctx.fillStyle = MO.ink; font(ctx, 700, m * 0.05 * own(1.2), bigF('motion')); rise(ctx, d ? mdOf(d) : mLab(s), x0, y0, m * 0.05 * own(1.2), easeOut((lt - 0.25) / 0.7));
    ctx.textAlign = 'right'; ctx.fillStyle = MO.gray; font(ctx, 500, m * 0.034, F.sans); rise(ctx, nLab(`(${pad3(n)})`), W - x0, y0, m * 0.034, easeOut((lt - 0.4) / 0.7));
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.02, cy + h / 2 - m * 0.03);
  },
};

/* ---------- 한 줄 드로잉 ---------- */
const LINE = { bg: '#5B6692', ink: '#FFFFFF', acc: '#FFD66B' };
// 점들을 이은 선을 처음부터 k 만큼만 그린다. 펜 끝에 점을 찍는다.
function trace(ctx, pts, k, lw, col = '#fff') {
  if (k <= 0 || pts.length < 2) return; const L = [0]; for (let i = 1; i < pts.length; i++) L.push(L[i - 1] + Math.hypot(pts[i][0] - pts[i - 1][0], pts[i][1] - pts[i - 1][1]));
  const goal = L[L.length - 1] * clamp(k, 0, 1); let tip = pts[0];
  ctx.save(); ctx.strokeStyle = col; ctx.lineWidth = lw; ctx.lineCap = 'round'; ctx.lineJoin = 'round'; ctx.beginPath(); ctx.moveTo(pts[0][0], pts[0][1]);
  for (let i = 1; i < pts.length; i++) {
    if (L[i] <= goal) { ctx.lineTo(pts[i][0], pts[i][1]); tip = pts[i]; continue; }
    const u = (goal - L[i - 1]) / (L[i] - L[i - 1] || 1); tip = [lerp(pts[i - 1][0], pts[i][0], u), lerp(pts[i - 1][1], pts[i][1], u)]; ctx.lineTo(tip[0], tip[1]); break;
  }
  ctx.stroke(); if (k < 1) { ctx.fillStyle = col; ctx.beginPath(); ctx.arc(tip[0], tip[1], lw * 1.9, 0, TAU); ctx.fill(); } ctx.restore();
}
// 한 번에 그리는 그림(단위 좌표: x 오른쪽, y 위쪽, 바닥선이 y=0). 바닥선에서 올라갔다가 바닥선으로 돌아온다.
const loop = (cx, cy, r, a0, turns, n = 40) => Array.from({ length: n + 1 }, (_, i) => { const a = a0 + (i / n) * TAU * turns; return [cx + Math.cos(a) * r, cy + Math.sin(a) * r]; });
const DOODLE = {
  // 학교와 나무(오프닝)
  school: () => [[-0.4, 0], [-0.4, 0.3], [-0.14, 0.3], [-0.14, 0.44], [0, 0.56], [0, 0.82], [0.14, 0.76], [0, 0.69], [0, 0.56], [0.14, 0.44], [0.14, 0.3], [0.4, 0.3], [0.4, 0], [0.62, 0], [0.62, 0.15], ...loop(0.62, 0.26, 0.11, -Math.PI / 2, 1), [0.62, 0]],
  // 꽃(봄): 줄기를 타고 올라가 꽃잎 다섯 장을 돌고 내려온다
  spring: () => { const st = Array.from({ length: 13 }, (_, i) => [0.03 * Math.sin((i / 12) * Math.PI), 0.35 * (i / 12)]), fl = Array.from({ length: 81 }, (_, i) => { const a = -Math.PI / 2 + (i / 80) * TAU, r = 0.2 * (0.62 + 0.38 * Math.cos(5 * (a + Math.PI / 2))); return [Math.cos(a) * r, 0.55 + Math.sin(a) * r]; }); return [...st, ...fl, ...st.slice().reverse()]; },
  // 해와 물결(여름)
  summer: () => { const wave = (x0, x1, n) => Array.from({ length: 33 }, (_, i) => [lerp(x0, x1, i / 32), 0.03 * Math.sin((i / 32) * TAU * n)]); return [...wave(-0.5, -0.12, 2), ...loop(0.02, 0.21, 0.21, -Math.PI / 2, 1, 60), ...wave(0.16, 0.54, 2)]; },
  // 나뭇잎(가을)
  autumn: () => { const q = (a, c, b, n = 24) => Array.from({ length: n + 1 }, (_, i) => { const t = i / n, u = 1 - t; return [u * u * a[0] + 2 * u * t * c[0] + t * t * b[0], u * u * a[1] + 2 * u * t * c[1] + t * t * b[1]]; }); const b = [0.02, 0.14], t = [0.2, 0.62]; return [[0, 0], b, ...q(b, [-0.2, 0.42], t), ...q(t, [0.34, 0.3], b), ...q(b, [0.1, 0.3], [0.15, 0.48], 10), ...q([0.15, 0.48], [0.1, 0.3], b, 10), [0, 0]]; },
  // 눈 덮인 산(겨울)
  winter: () => [[-0.44, 0], [-0.24, 0.3], [-0.19, 0.24], [-0.14, 0.3], [-0.04, 0.52], [0.02, 0.42], [0.07, 0.48], [0.12, 0.4], [0.2, 0.24], [0.26, 0.3], [0.44, 0]],
};
function doodle(kind, W, yb, cx, u) { const p = (DOODLE[kind] || DOODLE.school)().map(([x, y]) => [cx + x * u, yb - y * u]); return [[0, yb], ...p, [W, yb]]; }
// 사진을 넘어가는 문 모양 길(모서리는 둥글게)
function gate(W, yb, x0, x1, y0, rad) {
  const arc = (cx, cy, a0, a1) => Array.from({ length: 9 }, (_, i) => { const a = lerp(a0, a1, i / 8); return [cx + Math.cos(a) * rad, cy + Math.sin(a) * rad]; });
  return [[0, yb], [x0 - rad, yb], ...arc(x0 - rad, yb - rad, Math.PI / 2, 0), ...arc(x0 + rad, y0 + rad, Math.PI, Math.PI * 1.5), ...arc(x1 - rad, y0 + rad, Math.PI * 1.5, TAU), ...arc(x1 + rad, yb - rad, Math.PI, Math.PI / 2), [W, yb]];
}
const line = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), [a, b] = halves(S.opt.title), x0 = W * 0.06, y0 = H * (T ? 0.12 : 0.17);
    ctx.fillStyle = LINE.bg; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = LINE.ink; font(ctx, 500, 100, bigF('line'));
    const fs = Math.min(m * 0.1 * own(1.35), ((W * (T ? 0.86 : 0.46)) / Math.max(1, ctx.measureText(a).width, ctx.measureText(b || '').width)) * 100); font(ctx, 500, fs, bigF('line'));
    rise(ctx, a, x0, y0, fs, easeOut((lt - 0.2) / 0.8)); rise(ctx, b, x0, y0 + fs * 1.22, fs, easeOut((lt - 0.35) / 0.8));
    ctx.save(); ctx.globalAlpha = 0.92 * easeOut((lt - 0.8) / 0.8); const ss = fitFont(ctx, S.opt.sub, F.sans, 400, m * 0.036, W * (T ? 0.86 : 0.37)); ctx.fillText(S.opt.sub, T ? x0 : W * 0.57, T ? y0 + fs * 2.75 : y0);
    font(ctx, 400, m * 0.024, F.sans); ctx.globalAlpha *= 0.8; ctx.fillText(yearSpan(R), T ? x0 : W * 0.57, (T ? y0 + fs * 2.75 : y0) + ss * 1.5); ctx.restore();
    trace(ctx, doodle('school', W, H * (T ? 0.8 : 0.82), W * (T ? 0.46 : 0.58), m * (T ? 0.6 : 0.56)), smooth((lt - 0.3) / 3.2), Math.max(1.5, m * 0.0045));
  },
  chapter(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), x0 = W * 0.06, y0 = H * (T ? 0.14 : 0.22), size = m * 0.2 * own(1.15), sub = chapSub(s.key);
    ctx.fillStyle = LINE.bg; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = LINE.ink; font(ctx, 600, size, bigF('line')); cRise(ctx, s, x0, y0, size, easeOut(lt / 0.8));
    const fs = fitFont(ctx, sub, midF(F.sans), 400, m * 0.045, W * (T ? 0.86 : 0.37)); ctx.save(); ctx.globalAlpha = 0.94; rise(ctx, sub, T ? x0 : W * 0.57, T ? y0 + size * 0.9 : y0 - size * 0.18, fs, easeOut((lt - 0.35) / 0.7));
    font(ctx, 500, m * 0.021, F.sans); ctx.globalAlpha = 0.75 * easeOut((lt - 0.7) / 0.6); spaced(ctx, cMon(s), T ? x0 : W * 0.57, (T ? y0 + size * 0.9 : y0 - size * 0.18) + fs * 1.4, m * 0.007); ctx.restore();
    trace(ctx, doodle(seasonOf(s.month) || 'school', W, H * 0.82, W * (T ? 0.5 : 0.6), m * (T ? 0.66 : 0.62)), smooth((lt - 0.1) / 1.5), Math.max(1.5, m * 0.0045));
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), it = s.item, [n] = ordOf(R, s), d = dOf(it), x0t = W * 0.06, y0t = H * (T ? 0.085 : 0.1);
    ctx.fillStyle = LINE.bg; ctx.fillRect(0, 0, W, H);
    const [w, h] = boxOf(it, W * (T ? 0.78 : 0.52), H * (T ? 0.5 : 0.6)), cx = W / 2, yb = H * (T ? 0.76 : 0.84), pad = m * 0.03, y1 = yb - pad, x = cx - w / 2, y = y1 - h, k = smooth(lt / 1.5), a = clamp((k - 0.2) / 0.45, 0, 1);
    ctx.save(); ctx.globalAlpha = a; ctx.translate(0, (1 - easeOut(a)) * m * 0.02); photo(ctx, s, lt, src, x, y, w, h); ctx.restore();
    trace(ctx, gate(W, yb, x - pad, x + w + pad, y - pad, m * 0.03), k, Math.max(1.5, m * 0.0045));
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = LINE.ink; font(ctx, 500, m * 0.05 * own(1.3), bigF('line')); rise(ctx, d ? mdOf(d) : mLab(s), x0t, y0t, m * 0.05 * own(1.3), easeOut((lt - 0.2) / 0.7));
    ctx.save(); ctx.globalAlpha = 0.85 * easeOut((lt - 0.5) / 0.6); ctx.textAlign = 'right'; font(ctx, 400, m * 0.03, F.sans); ctx.fillText(nLab('No. ' + n), W - x0t, y0t); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, x + w - m * 0.02, y + h - m * 0.025);
  },
};

/* ---------- 따뜻한 오후 ---------- */
const CASA = { camel: '#9A7850', deep: '#7B5D3D', cream: '#F7E9CC', dark: '#2E2118' };
function casaBg(R, ctx, x = 0, y = 0, w = R.W, h = R.H) { const g = ctx.createLinearGradient(0, 0, 0, R.H); g.addColorStop(0, '#A7855C'); g.addColorStop(1, '#8B6A45'); ctx.fillStyle = g; ctx.fillRect(x, y, w, h); }
const casa = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), [a, b] = halves(S.opt.title), hero = firsts(R, 1)[0], P = T ? { x: W * 0.07, y: H * 0.33, w: W * 0.86, h: H * 0.6 } : { x: W * 0.5, y: H * 0.09, w: W * 0.455, h: H * 0.82 };
    casaBg(R, ctx);
    const k = easeOut((lt - 0.2) / 1.5), src = hero && bigSrc(R, hero);
    ctx.save(); ctx.beginPath(); ctx.rect(P.x + (P.w * (1 - k)) / 2, P.y, P.w * k, P.h); ctx.clip();
    if (src) cover(ctx, src, P.x, P.y, P.w, P.h, 1.04 + 0.06 * smooth(lt / s.dur)); else { ctx.fillStyle = CASA.deep; ctx.fillRect(P.x, P.y, P.w, P.h); }
    const g = ctx.createLinearGradient(0, P.y + P.h * 0.5, 0, P.y + P.h); g.addColorStop(0, 'rgba(46,33,24,0)'); g.addColorStop(1, 'rgba(46,33,24,.55)'); ctx.fillStyle = g; ctx.fillRect(P.x, P.y, P.w, P.h); ctx.restore();
    ctx.fillStyle = CASA.cream; ctx.textBaseline = 'middle'; const xl = W * (T ? 0.07 : 0.055), xr = W * (T ? 0.9 : 0.945);
    ctx.textAlign = 'left'; const fa = fitFont(ctx, a, bigF('casa'), 700, m * 0.19, W * (T ? 0.86 : 0.42)); rise(ctx, a, xl, T ? H * 0.13 : H * 0.21, fa, easeOut((lt - 0.4) / 0.9));
    if (b) { ctx.textAlign = 'right'; const fb = fitFont(ctx, b, bigF('casa'), 700, m * 0.19, W * (T ? 0.8 : 0.5)); rise(ctx, b, xr, T ? H * 0.86 : H * 0.79, fb, easeOut((lt - 0.8) / 0.9)); }
    ctx.save(); ctx.globalAlpha = easeOut((lt - 1.1) / 0.8); ctx.textAlign = 'left'; const sy = T ? H * 0.13 + fa * 0.85 : H * 0.74; fitFont(ctx, S.opt.sub, F.sans, 500, m * 0.03, W * (T ? 0.86 : 0.4)); ctx.fillText(S.opt.sub, xl, sy);
    const ys = yearSpan(R); if (ys) { font(ctx, 600, m * 0.02, F.sans); const pw = ctx.measureText(ys).width + m * 0.04, ph = m * 0.045; ctx.strokeStyle = CASA.cream; ctx.lineWidth = px1(R, 1.5); rr(ctx, xl, sy + m * 0.04, pw, ph, m * 0.008); ctx.stroke(); ctx.fillText(ys, xl + m * 0.02, sy + m * 0.04 + ph * 0.54); }
    ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), it = (s.items || [])[0], size = m * 0.3, sub = chapSub(s.key), xl = W * 0.055;
    casaBg(R, ctx);
    const full = T ? W * 0.62 : m * 0.62, sw = lerp(m * 0.03, full, easeOut((lt - 0.15) / 1.4)), sh = H * (T ? 0.46 : 0.66), cx = W * (T ? 0.5 : 0.63), cy = H * (T ? 0.56 : 0.5), src = it && bigSrc(R, it);
    ctx.save(); ctx.beginPath(); ctx.rect(cx - sw / 2, cy - sh / 2, sw, sh); ctx.clip(); if (src) cover(ctx, src, cx - full / 2, cy - sh / 2, full, sh, 1.03); else { ctx.fillStyle = CASA.deep; ctx.fillRect(cx - full / 2, cy - sh / 2, full, sh); } ctx.restore();
    ctx.fillStyle = CASA.cream; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; font(ctx, 700, size, bigF('casa')); cRise(ctx, s, xl, T ? H * 0.16 : H * 0.25, size, easeOut(lt / 0.9));
    ctx.textAlign = 'right'; const fs = fitFont(ctx, sub, midF(F.batang), 700, m * 0.06, W * (T ? 0.86 : 0.5)); rise(ctx, sub, W * 0.945, T ? H * 0.89 : H * 0.87, fs, easeOut((lt - 0.5) / 0.8));
    ctx.save(); ctx.globalAlpha = 0.85 * easeOut((lt - 0.7) / 0.6); font(ctx, 600, m * 0.021, F.sans); spaced(ctx, cMon(s), xl, T ? H * 0.16 + size * 0.68 : H * 0.87, m * 0.007); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), it = s.item, [n] = ordOf(R, s), d = dOf(it), flip = n % 2 === 0, k = easeOut(lt / 0.9);
    const B = T ? { x: 0, y: 0, w: W, h: H * 0.2 } : { x: flip ? W * 0.7 : 0, y: 0, w: W * 0.3, h: H }, A = T ? { x: 0, y: B.h, w: W, h: H - B.h } : { x: flip ? 0 : B.w, y: 0, w: W - B.w, h: H };
    ctx.fillStyle = CASA.deep; ctx.fillRect(A.x, A.y, A.w, A.h);
    ctx.save(); ctx.beginPath(); if (T) ctx.rect(A.x, A.y, A.w, A.h * k); else ctx.rect(flip ? A.x + A.w * (1 - k) : A.x, A.y, A.w * k, A.h); ctx.clip();
    const ar = A.w / A.h; if (it.aspect >= ar * 0.85 && it.aspect <= ar * 1.6) photo(ctx, s, lt, src, A.x, A.y, A.w, A.h); else { const [w, h] = boxOf(it, A.w * 0.86, A.h * 0.86, 0.5, 1.6); photo(ctx, s, lt, src, A.x + (A.w - w) / 2, A.y + (A.h - h) / 2, w, h); }
    ctx.restore(); casaBg(R, ctx, B.x, B.y, B.w, B.h);
    const big = d ? String(d.getDate()) : nLab(pad2(n)), no = nLab('No. ' + pad3(n)), lab = d ? `${d.getMonth() + 1}월 ${WD[d.getDay()]}` : '', size = m * (T ? 0.17 : 0.24); ctx.fillStyle = CASA.cream; ctx.textBaseline = 'middle';
    if (T) {
      ctx.textAlign = 'left'; font(ctx, 700, size, bigF('casa')); rise(ctx, big, W * 0.07, B.h * 0.54, size, easeOut((lt - 0.2) / 0.8));
      ctx.textAlign = 'right'; font(ctx, 700, m * 0.045, midF(F.batang)); rise(ctx, lab, W * 0.93, B.h * 0.46, m * 0.045, easeOut((lt - 0.4) / 0.7));
      ctx.save(); ctx.globalAlpha = 0.85 * easeOut((lt - 0.6) / 0.6); font(ctx, 600, m * 0.021, F.sans); spaced(ctx, MON[s.month] || '', W * 0.93, B.h * 0.7, m * 0.007, 'right'); ctx.restore();
    } else {
      const cx = B.x + B.w / 2; ctx.textAlign = 'center';
      ctx.save(); ctx.globalAlpha = 0.85 * easeOut((lt - 0.5) / 0.6); font(ctx, 600, m * 0.021, F.sans); spaced(ctx, MON[s.month] || '', cx, H * 0.13, m * 0.007, 'center'); if (no) { ctx.fillRect(cx - m * 0.02, H * 0.86, m * 0.04, px1(R)); font(ctx, 500, m * 0.02, F.sans); ctx.fillText(no, cx, H * 0.9); } ctx.restore();
      font(ctx, 700, size, bigF('casa')); rise(ctx, big, cx, H * 0.46, size, easeOut((lt - 0.2) / 0.8));
      font(ctx, 700, m * 0.04, midF(F.batang)); rise(ctx, lab, cx, H * 0.46 + size * 0.72, m * 0.04, easeOut((lt - 0.45) / 0.7));
    }
    if (stampOn()) stamp(R, ctx, it, A.x + A.w - m * 0.03, A.y + A.h - m * 0.04);
  },
};

/* ---------- 로드 무비 ---------- */
const ROAD = { cream: '#F6E7C6', ink: '#2A2030' };
const ROAD_SEASON = {
  spring: { sky: '#F6C9A8', sun: '#FCEBD0', far: '#E99070', ground: '#D4603F' },
  summer: { sky: '#A9DAD3', sun: '#FDF3D7', far: '#58A7A4', ground: '#1F7A7D' },
  autumn: { sky: '#F2BC6E', sun: '#FCEFD2', far: '#D98243', ground: '#B5532A' },
  winter: { sky: '#B5BFE0', sun: '#F7F1E6', far: '#6A76A8', ground: '#39446F' },
};
function roadDusk(R, ctx) { const g = ctx.createLinearGradient(0, 0, 0, R.H); g.addColorStop(0, '#2B2140'); g.addColorStop(0.6, '#8A3F4C'); g.addColorStop(1, '#D9703F'); ctx.fillStyle = g; ctx.fillRect(0, 0, R.W, R.H); }
const road = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), hero = firsts(R, 1)[0], src = hero && bigSrc(R, hero), cy = H * 0.47;
    if (src) cover(ctx, src, 0, 0, W, H, 1.04 + 0.08 * smooth(lt / s.dur)); else roadDusk(R, ctx);
    const g = ctx.createLinearGradient(0, 0, 0, H); g.addColorStop(0, 'rgba(52,28,70,.58)'); g.addColorStop(0.55, 'rgba(190,84,52,.34)'); g.addColorStop(1, 'rgba(24,12,10,.74)'); ctx.fillStyle = g; ctx.fillRect(0, 0, W, H);
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = ROAD.cream;
    const k = easeOut((lt - 0.3) / 1.2), fs = fitFont(ctx, S.opt.title, bigF('road'), 400, m * 0.2, W * (T ? 0.88 : 0.62)), tw = ctx.measureText(S.opt.title).width, z = lerp(1.12, 1, k);
    ctx.save(); ctx.globalAlpha = clamp(k * 1.5, 0, 1); ctx.translate(W / 2, cy); ctx.scale(z, z); ctx.shadowColor = 'rgba(20,8,4,.4)'; ctx.shadowBlur = m * 0.03; ctx.shadowOffsetY = m * 0.008; ctx.fillText(S.opt.title, 0, 0); ctx.restore();
    const ye = yearEnds(R); if (ye && tw < W * 0.72) { const k2 = easeOut((lt - 0.9) / 0.9); ctx.save(); ctx.globalAlpha = k2; font(ctx, 400, m * 0.036, F.cond); ctx.textAlign = 'right'; ctx.fillText(ye[0], W / 2 - tw / 2 - m * 0.035 * (2 - k2), cy); ctx.textAlign = 'left'; ctx.fillText(ye[1], W / 2 + tw / 2 + m * 0.035 * (2 - k2), cy); ctx.restore(); }
    ctx.save(); ctx.globalAlpha = 0.9 * easeOut((lt - 1) / 0.8); font(ctx, 400, m * 0.024, F.cond); spaced(ctx, 'ENDING CREDITS', W / 2, cy - fs * 0.78, m * 0.012, 'center'); ctx.restore();
    const ss = fitFont(ctx, S.opt.sub, midF(F.batang), 700, m * 0.052, W * 0.8); rise(ctx, S.opt.sub, W / 2, cy + fs * 0.8, ss, easeOut((lt - 1.1) / 0.8));
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), C = ROAD_SEASON[seasonOf(s.month)] || ROAD_SEASON.spring, hz = H * 0.66, r = m * 0.26, ty = hz * 0.4, size = m * 0.3, sub = chapSub(s.key);
    ctx.fillStyle = C.sky; ctx.fillRect(0, 0, W, H);
    ctx.fillStyle = C.sun; ctx.beginPath(); ctx.arc(W / 2, lerp(hz + r * 0.3, hz - r * 0.3, easeOut(lt / 2)), r, 0, TAU); ctx.fill();
    ctx.fillStyle = C.far; ctx.beginPath(); ctx.moveTo(0, hz + 2); for (let i = 0; i <= 48; i++) { const u = i / 48; ctx.lineTo(u * W, hz - m * (0.035 + 0.03 * Math.sin(u * 7 + s.month) + 0.018 * Math.sin(u * 17 + s.month * 2))); } ctx.lineTo(W, hz + 2); ctx.closePath(); ctx.fill();
    ctx.fillStyle = C.ground; ctx.fillRect(0, hz, W, H - hz);
    ctx.fillStyle = ROAD.ink; ctx.beginPath(); ctx.moveTo(W / 2 - m * 0.012, hz); ctx.lineTo(W / 2 + m * 0.012, hz); ctx.lineTo(W / 2 + m * 0.36, H); ctx.lineTo(W / 2 - m * 0.36, H); ctx.closePath(); ctx.fill();
    ctx.fillStyle = ROAD.cream; for (let i = 0; i < 7; i++) { const u = (i / 7 + lt * 0.22) % 1, u2 = u * u, w = lerp(1, m * 0.02, u2), len = (H - hz) * 0.13 * (0.15 + u2); ctx.fillRect(W / 2 - w / 2, lerp(hz, H, u2), w, len); }
    ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; ctx.fillStyle = C.ground; font(ctx, 400, size, bigF('road')); cRise(ctx, s, W / 2, ty, size, easeOut(lt / 0.8));
    ctx.fillStyle = ROAD.ink; const fs = fitFont(ctx, sub, midF(F.batang), 700, m * 0.055, W * 0.8); rise(ctx, sub, W / 2, ty + size * 0.72, fs, easeOut((lt - 0.4) / 0.7));
    ctx.save(); ctx.globalAlpha = 0.75 * easeOut((lt - 0.6) / 0.6); font(ctx, 400, m * 0.024, F.cond); spaced(ctx, cMon(s), W / 2, ty - size * 0.68, m * 0.012, 'center'); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, m } = dims(R), it = s.item, [n] = ordOf(R, s), d = dOf(it), x0 = W * 0.055, by = H * 0.875;
    bleed(R, ctx, s, lt, src, 0, 0, W, H);
    const g = ctx.createLinearGradient(0, H * 0.58, 0, H); g.addColorStop(0, 'rgba(18,9,6,0)'); g.addColorStop(1, 'rgba(18,9,6,.72)'); ctx.fillStyle = g; ctx.fillRect(0, H * 0.58, W, H * 0.42);
    ctx.fillStyle = ROAD.cream; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; font(ctx, 400, m * 0.085, bigF('road')); if (!capOn(R, s)) rise(ctx, d ? mdOf(d) : mLab(s), x0, by, m * 0.085, easeOut((lt - 0.25) / 0.8));
    ctx.save(); ctx.globalAlpha = 0.88 * easeOut((lt - 0.55) / 0.6); font(ctx, 400, m * 0.024, F.cond); spaced(ctx, nLab('NO. ' + pad3(n)), x0 + m * 0.004, by - m * 0.08, m * 0.008);
    if (d) { font(ctx, 400, m * 0.036, F.cond); ctx.textAlign = 'right'; const yt = String(d.getFullYear()), yw = ctx.measureText(yt).width; ctx.fillText(yt, W - x0, by + m * 0.008); ctx.fillRect(W - x0 - yw - m * 0.12, by + m * 0.006, m * 0.1, px1(R)); }
    ctx.restore();
    if (stampOn()) stamp(R, ctx, it, W * 0.955, H * 0.1);
  },
};

/* ---------- 심야 상영 ---------- */
const NIGHT = { bg: '#130E0B', ink: '#F2E4CD', dim: '#BFAE94', amber: '#E2A85C' }, SKEW = -0.19;
function nightBg(R, ctx, g) {
  const { W, H } = R, cx = W * (0.68 + 0.05 * Math.sin(g * 0.21)), cy = H * (0.5 + 0.06 * Math.cos(g * 0.17)), q = ctx.createRadialGradient(cx, cy, 0, cx, cy, Math.max(W, H) * 0.78);
  ctx.fillStyle = NIGHT.bg; ctx.fillRect(0, 0, W, H); q.addColorStop(0, 'rgba(216,140,58,.32)'); q.addColorStop(0.5, 'rgba(150,80,30,.12)'); q.addColorStop(1, 'rgba(0,0,0,0)'); ctx.fillStyle = q; ctx.fillRect(0, 0, W, H);
}
// 불빛을 받는 둥근 사진 칸. draw(x, y, w, h) 가 그림을 그린다.
function nightPic(R, ctx, x, y, w, h, rad, a, draw) {
  const m = Math.min(R.W, R.H); if (a <= 0) return;
  ctx.save(); ctx.globalAlpha = a; ctx.save(); ctx.shadowColor = 'rgba(226,150,70,.55)'; ctx.shadowBlur = m * 0.085; ctx.fillStyle = '#1b120c'; rr(ctx, x, y, w, h, rad); ctx.fill(); ctx.restore();
  ctx.save(); rr(ctx, x, y, w, h, rad); ctx.clip(); draw(x, y, w, h); ctx.restore();
  ctx.strokeStyle = 'rgba(255,214,160,.55)'; ctx.lineWidth = px1(R, 1.6); rr(ctx, x, y, w, h, rad); ctx.stroke(); ctx.restore();
}
const night = {
  intro(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), g = gtime(s, lt), hero = firsts(R, 1)[0], src = hero && bigSrc(R, hero), lines = halves(S.opt.title).filter(Boolean), x0 = W * 0.07;
    nightBg(R, ctx, g);
    const cw = T ? W * 0.6 : m * 0.44, ch = T ? W * 0.9 : m * 0.76, cx = T ? W * 0.5 : W * 0.72, cy = T ? H * 0.6 : H * 0.5, k = easeOut((lt - 0.2) / 1.4);
    nightPic(R, ctx, cx - cw / 2, cy - ch / 2 + (1 - k) * m * 0.03, cw, ch, cw / 2, k, (x, y, w, h) => { if (src) cover(ctx, src, x, y, w, h, 1.04 + 0.06 * smooth(lt / s.dur)); else { ctx.fillStyle = '#2a1c12'; ctx.fillRect(x, y, w, h); } });
    ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = NIGHT.ink; font(ctx, 400, 100, bigF('night'));
    const fs = Math.min(m * 0.125, ((W * (T ? 0.84 : 0.42)) / Math.max(1, ...lines.map((t) => ctx.measureText(t).width))) * 100), y0 = T ? H * 0.13 : H * 0.5 - (fs * 1.3 * (lines.length - 1)) / 2 - m * 0.03; font(ctx, 400, fs, bigF('night'));
    lines.forEach((t, i) => rise(ctx, t, x0 + m * 0.012, y0 + i * fs * 1.3, fs, easeOut((lt - 0.4 - i * 0.18) / 0.9), SKEW));
    ctx.save(); ctx.globalAlpha = easeOut((lt - 1.1) / 0.8); ctx.fillStyle = NIGHT.dim; fitFont(ctx, S.opt.sub, F.sans, 400, m * 0.03, W * (T ? 0.84 : 0.4)); ctx.fillText(S.opt.sub, x0, y0 + (lines.length - 1) * fs * 1.3 + fs * 1.0);
    ctx.fillStyle = NIGHT.ink; ctx.globalAlpha *= 0.85; ctx.textAlign = 'center'; font(ctx, 'italic 400', m * 0.032, F.it); ctx.fillText('Ending Credits', W / 2, H * (T ? 0.045 : 0.075));
    const fy = fyOf(R); if (fy) { ctx.textAlign = 'left'; font(ctx, 'italic 400', m * 0.1, F.it); ctx.fillText(String(fy), x0, H * (T ? 0.955 : 0.87)); }
    ctx.restore();
  },
  chapter(R, ctx, s, lt) {
    const { W, H, T, m } = dims(R), g = gtime(s, lt), cx = W / 2, cy = H * 0.455, r = m * (T ? 0.38 : 0.34), num = s.year ? String(s.year) : String(s.month), unit = s.year ? '' : '월', sub = chapSub(s.key), k = easeOut(lt / 0.9); let size = m * 0.4;
    nightBg(R, ctx, g);
    ctx.strokeStyle = 'rgba(226,168,92,.22)'; ctx.lineWidth = px1(R, 1.5); ctx.beginPath(); ctx.arc(cx, cy, r, 0, TAU); ctx.stroke();
    const a1 = -Math.PI / 2 + TAU * 0.8 * easeOut(lt / 2.4); ctx.strokeStyle = NIGHT.amber; ctx.lineWidth = px1(R, 2.2); ctx.beginPath(); ctx.arc(cx, cy, r, -Math.PI / 2, a1); ctx.stroke();
    ctx.fillStyle = NIGHT.amber; ctx.beginPath(); ctx.arc(cx + Math.cos(a1) * r, cy + Math.sin(a1) * r, px1(R, 6), 0, TAU); ctx.fill();
    ctx.fillStyle = NIGHT.ink; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; font(ctx, 'italic 400', size, F.it); if (s.year) { size *= Math.min(1, (ctx.measureText('12').width + m * 0.135) / ctx.measureText(num).width); font(ctx, 'italic 400', size, F.it); }
    const nw = ctx.measureText(num).width; font(ctx, 400, m * 0.1, bigF('night')); const ww = unit ? ctx.measureText(unit).width + m * 0.02 : 0, x = cx - (nw + ww) / 2;
    font(ctx, 'italic 400', size, F.it); rise(ctx, num, x, cy, size, k); font(ctx, 400, m * 0.1, bigF('night')); rise(ctx, unit, x + nw + m * 0.035, cy + size * 0.2, m * 0.1, easeOut((lt - 0.25) / 0.8), SKEW);
    ctx.textAlign = 'center'; const fs = fitFont(ctx, sub, midF(F.batang), 400, m * 0.05, W * 0.8); ctx.save(); ctx.globalAlpha = 0.92; rise(ctx, sub, cx, cy + r + m * 0.085, fs, easeOut((lt - 0.5) / 0.8), SKEW); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), g = gtime(s, lt), it = s.item, [n] = ordOf(R, s), d = dOf(it), x0 = W * 0.07, k = easeOut(lt / 0.9);
    nightBg(R, ctx, g);
    const [w, h] = T ? boxOf(it, W * 0.84, H * 0.54) : boxOf(it, W * 0.56, H * 0.74), cx = T ? W / 2 : W * 0.945 - w / 2, cy = T ? H * 0.38 : H * 0.5, z = lerp(1.04, 1, k);
    ctx.save(); ctx.translate(cx, cy); ctx.scale(z, z); nightPic(R, ctx, -w / 2, -h / 2, w, h, m * 0.022, clamp(k * 1.4, 0, 1), (x, y, pw, ph) => photo(ctx, s, lt, src, x, y, pw, ph)); ctx.restore();
    const ty = T ? H * 0.74 : H * 0.4; ctx.textAlign = 'left'; ctx.textBaseline = 'middle'; ctx.fillStyle = NIGHT.ink;
    if (d) {
      font(ctx, 400, m * 0.062, bigF('night')); rise(ctx, mdOf(d), x0 + m * 0.01, ty, m * 0.062, easeOut((lt - 0.3) / 0.8), SKEW);
      ctx.save(); ctx.globalAlpha = easeOut((lt - 0.6) / 0.6); ctx.fillStyle = NIGHT.dim; font(ctx, 400, m * 0.026, F.sans); ctx.fillText(WD[d.getDay()], x0, ty + m * 0.068); ctx.restore();
    }
    const clock = d && (d.getHours() || d.getMinutes()) ? `${pad2(d.getHours())}:${pad2(d.getMinutes())}` : nLab('No.' + n);
    ctx.save(); ctx.globalAlpha = easeOut((lt - 0.5) / 0.8); font(ctx, 'italic 400', m * 0.12, F.it); ctx.fillText(clock, x0, T ? H * 0.88 : H * 0.84); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, cx + w / 2 - m * 0.02, cy + h / 2 - m * 0.03);
  },
};

/* ---------- 흑백 사진관 ---------- */
const MONO = { bg: '#E4E4E1', block: '#0D0D0D', ink: '#FFFFFF' };
const monoBlock = (R) => { const { W, H, T } = dims(R), x = W * (T ? 0.07 : 0.17), y = H * (T ? 0.16 : 0.12); return [x, y, W - 2 * x, H - 2 * y]; };
const mono = {
  intro(R, ctx, s, lt) {
    const { W, H, m } = dims(R), [bx, by, bw, bh] = monoBlock(R), hero = firsts(R, 1)[0], k = easeOut(lt / 0.9), z = lerp(0.96, 1, k);
    ctx.drawImage(R.tex('mono'), 0, 0);
    ctx.save(); ctx.globalAlpha = clamp(k * 1.5, 0, 1); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.fillStyle = MONO.block; ctx.fillRect(-bw / 2, -bh / 2, bw, bh); ctx.restore();
    ctx.fillStyle = MONO.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; const ty = by + bh * 0.3, fs = fitFont(ctx, S.opt.title, bigF('mono'), 400, m * 0.2, bw * 0.88); rise(ctx, S.opt.title, W / 2, ty, fs, easeOut((lt - 0.4) / 0.9));
    ctx.save(); ctx.globalAlpha = 0.9 * easeOut((lt - 0.9) / 0.7); const my = ty + fs * 0.62 + m * 0.035; font(ctx, 500, m * 0.019, F.sans);
    ctx.textAlign = 'left'; ctx.fillText(S.opt.sub, W / 2 - bw * 0.44, my); ctx.textAlign = 'right'; ctx.fillText(yearSpan(R), W / 2 + bw * 0.44, my); ctx.restore();
    if (hero) {
      const pw = m * 0.2, ph = m * 0.25, px = W / 2 - pw / 2, py = by + bh - ph - m * 0.07, k2 = easeOut((lt - 0.9) / 0.9), t = bigSrc(R, hero);
      ctx.save(); ctx.globalAlpha = k2; ctx.translate(0, (1 - k2) * m * 0.02); if (t) cover(ctx, t, px, py, pw, ph); ctx.strokeStyle = MONO.ink; ctx.lineWidth = px1(R, 2); ctx.strokeRect(px, py, pw, ph);
      font(ctx, 400, m * 0.02, F.cond); ctx.textAlign = 'center'; spaced(ctx, 'ENDING CREDITS', W / 2, py + ph + m * 0.035, m * 0.009, 'center'); ctx.restore();
    }
  },
  chapter(R, ctx, s, lt) {
    const { W, H, m } = dims(R), [bx, by, bw, bh] = monoBlock(R), size = m * 0.42, sub = chapSub(s.key);
    ctx.drawImage(R.tex('mono'), 0, 0); ctx.fillStyle = MONO.block; ctx.fillRect(bx, by, bw, bh);
    ctx.fillStyle = MONO.ink; ctx.textAlign = 'center'; ctx.textBaseline = 'middle'; font(ctx, 400, size, bigF('mono')); cRise(ctx, s, W / 2, H * 0.48, size, easeOut(lt / 0.8));
    ctx.save(); ctx.globalAlpha = 0.9 * easeOut((lt - 0.5) / 0.6); font(ctx, 400, m * 0.022, F.cond); spaced(ctx, cMon(s), bx + bw * 0.05, by + m * 0.055, m * 0.009); spaced(ctx, cYear(s), bx + bw * 0.95, by + m * 0.055, m * 0.009, 'right');
    fitFont(ctx, sub, midF(F.sans), 500, m * 0.034, bw * 0.86); ctx.fillText(sub, W / 2, by + bh - m * 0.075); ctx.restore();
  },
  frame(R, ctx, s, lt, src) {
    const { W, H, T, m } = dims(R), it = s.item, [n, total] = ordOf(R, s), d = dOf(it), k = easeOut(lt / 0.8), z = lerp(0.97, 1, k);
    const [w, h] = boxOf(it, W * (T ? 0.8 : 0.6), H * (T ? 0.5 : 0.64)), pad = m * 0.028, foot = m * 0.105, bw = w + 2 * pad, bh = h + pad + foot;
    ctx.drawImage(R.tex('mono'), 0, 0);
    ctx.save(); ctx.globalAlpha = clamp(k * 1.6, 0, 1); ctx.translate(W / 2, H / 2); ctx.scale(z, z); ctx.translate(-bw / 2, -bh / 2); ctx.fillStyle = MONO.block; ctx.fillRect(0, 0, bw, bh);
    ctx.save(); ctx.beginPath(); ctx.rect(pad, pad, w, h); ctx.clip(); photo(ctx, s, lt, src, pad, pad, w, h); ctx.restore();
    ctx.fillStyle = MONO.ink; ctx.textBaseline = 'middle'; ctx.textAlign = 'left'; font(ctx, 400, m * 0.046, bigF('mono')); rise(ctx, d ? mdOf(d) : mLab(s), pad, pad + h + foot * 0.52, m * 0.046, easeOut((lt - 0.3) / 0.7));
    ctx.globalAlpha *= 0.8; ctx.textAlign = 'right'; font(ctx, 400, m * 0.022, F.cond); spaced(ctx, nLab(`${pad3(n)} / ${pad3(total)}`), bw - pad, pad + h + foot * 0.52, m * 0.006, 'right'); ctx.restore();
    if (stampOn()) stamp(R, ctx, it, W / 2 + w / 2 - m * 0.02, H / 2 - bh / 2 + pad + h - m * 0.03);
  },
};

/* ---------- 모음 ---------- */
const ALL = { mag, gallery, pop, motion, line, casa, road, night, mono };
export const INTRO2 = Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.intro]));
export const CHAPTER2 = Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.chapter]));
export const FRAME2 = Object.fromEntries(Object.entries(ALL).map(([k, v]) => [k, v.frame]));

// 렌더러마다 한 번만 그려 두는 배경(renderer.tex)
export const TEX = {
  // 회색 바탕에 고운 알갱이
  mono(x, W, H, s, r) {
    x.fillStyle = MONO.bg; x.fillRect(0, 0, W, H); grain(x, W, H, s, r, 22000, 'rgba(0,0,0,.07)', 'rgba(255,255,255,.4)');

  },
};

/* ---------- 엔딩(배경, 글씨 색, 글씨 쓰는 법) ---------- */
// write(R, ctx, 글, x, y, 색, 씨앗, 보이는 정도). 씨앗 31은 이름 위 제목(S.opt.cast), 40~는 이름, 91은 인사, 92는 보내는 사람이다(themes.js ending).
export const END = {
  mag: { bg: (R, ctx) => { ctx.fillStyle = MAG.paper; ctx.fillRect(0, 0, R.W, R.H); const mx = R.W * 0.045; ctx.fillStyle = MAG.ink; ctx.fillRect(mx, R.H * 0.06, R.W - 2 * mx, px1(R)); ctx.fillRect(mx, R.H * 0.94, R.W - 2 * mx, px1(R)); }, ink: MAG.ink, acc: MAG.red, write: plainWrite },
  gallery: { bg: (R, ctx) => { galWall(R, ctx); galLight(R, ctx, R.W / 2, R.H * 0.47, R.W * 0.46, R.H * 0.4); }, ink: GAL.ink, acc: GAL.red, write: plainWrite },
  pop: { bg: (R, ctx, s, lt) => { ctx.fillStyle = POP.bgs[0]; ctx.fillRect(0, 0, R.W, R.H); popChips(R, ctx, gtime(s, lt), 3, 10, 0.9); }, ink: POP.dark, acc: '#A8321B', write: plainWrite },
  motion: { bg: (R, ctx) => { moPanel(R, ctx); }, ink: MO.ink, acc: MO.blue, write: plainWrite },
  line: { bg: (R, ctx) => { ctx.fillStyle = LINE.bg; ctx.fillRect(0, 0, R.W, R.H); ctx.fillStyle = 'rgba(255,255,255,.55)'; ctx.fillRect(0, R.H * 0.93, R.W, px1(R, 2.4)); }, ink: LINE.ink, acc: LINE.acc, write: plainWrite },
  casa: { bg: (R, ctx) => casaBg(R, ctx), ink: CASA.cream, acc: '#FFDFA8', write: plainWrite },
  road: { bg: (R, ctx) => roadDusk(R, ctx), ink: ROAD.cream, acc: '#FFC978', write: plainWrite },
  night: {
    bg: (R, ctx, s, lt) => nightBg(R, ctx, gtime(s, lt)), ink: NIGHT.ink, acc: NIGHT.amber,
    write(R, ctx, text, x, y, col, seed, k) { if (!text || k <= 0) return; ctx.save(); ctx.globalAlpha *= k; ctx.shadowColor = 'rgba(226,150,70,.5)'; ctx.shadowBlur = R.H * 0.016; ctx.fillStyle = col; ctx.fillText(text, x, y); ctx.restore(); },
  },
  mono: { bg: (R, ctx) => { const { W, H } = R, x = W * 0.05, y = H * 0.05; ctx.drawImage(R.tex('mono'), 0, 0); ctx.fillStyle = MONO.block; ctx.fillRect(x, y, W - 2 * x, H - 2 * y); }, ink: MONO.ink, acc: '#BEBEBE', write: plainWrite },
};
