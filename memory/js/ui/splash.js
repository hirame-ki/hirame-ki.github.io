// 시작 소개: 앱을 열면 약 8초 동안 엔딩 크레딧이 하는 일을 보여 준다(PRD FC-5).
// 12-11 사용자 요청: "어떤 웹앱인지 특징을 알 수 있는 오프닝으로 약 8초 가량".
// - 장면: 1 사진·영상을 넣으면 / 2 찍은 날짜를 읽어 달마다 정리 / 3 테마와 음악 박자 / 4 영상 만들기와 MP4 저장 / 5 로고.
// - 보여 줄지는 js/splash-gate.js 가 문서 머리에서 정한다(html.splash-on). 이 파일은 그때와 왼쪽 위 로고(#splashReplay)를 누를 때만 장면을 만든다.
// - 아무 곳이나 누르거나 키를 누르면 건너뛴다. 그 키는 앱 단축키로 넘기지 않는다(F5, Ctrl 조합 같은 브라우저 키는 막지 않는다).
//   Tab 은 아래쪽 단추 둘 사이를 옮겨 가고, 단추에서 앱 쪽으로 나가면 그때 건너뛴다.
// - [다음부터 안 보기]는 선택값 S.opt.splash 에 저장한다(저장소 열쇠는 그대로 하나, PRD 8.6).
// - 움직임은 transform 과 opacity 만 쓴다(흐림 없음: 태블릿 크롬 멈춤 방지, DESIGN.md).
//   요소마다 0~8초 시간표 하나(element.animate 한 번)로 만들어 모두 같은 시각에 시작하고, 멈추거나 되감기 쉽다.
// - 그림: assets/splash/ 의 달 사진 12장(CC0, LICENSES.md)과 앱이 직접 그린 테마 화면 8장.
//   1.5초 안에 다 받지 못하면 빈 사진이 보이지 않게 소개 없이 시작한다.
import { icon } from './icons.js';
import { S, saveOpt } from '../state.js';
import { toast, rng } from '../util.js';

const T = 8000; // 마지막 장면(로고)이 끝나는 시각
const FADE = 400; // 다 보고 앱으로 넘어갈 때
const SKIP_FADE = 220; // 건너뛸 때
const WAIT = 1500; // 그림과 글꼴을 기다리는 한도
const HOLD = 400; // 움직이기 전에 첫 장면을 멈춰 두는 시간
const DIR = 'assets/splash/';
const EASE_OUT = 'cubic-bezier(0.2, 0.7, 0.2, 1)';
const BACK = 'cubic-bezier(0.3, 1.45, 0.5, 1)';

// 달 사진: [파일, 찍은 날, 영상이면 1]
const MONTHS = [
  ['m03', '3월 4일'], ['m04', '4월 3일'], ['m05', '5월 23일', 1], ['m06', '6월 17일'], ['m07', '7월 16일'], ['m08', '8월 2일', 1],
  ['m09', '9월 18일'], ['m10', '10월 24일'], ['m11', '11월 5일'], ['m12', '12월 19일'], ['m01', '1월 1일'], ['m02', '2월 12일'],
];
// 흩어진 더미의 자리(줄 순서)마다 놓이는 달, 그리고 떨어지는 차례(자리 번호). 달 순서와 섞여 있어야 정리되는 모습이 보인다.
const PILE = [6, 1, 10, 3, 8, 0, 11, 5, 2, 9, 4, 7];
const DROP = [5, 0, 10, 3, 7, 1, 11, 8, 2, 6, 9, 4];
// 테마 화면: 박자마다 하나씩 바뀐다
const THEMES = [['t-polaroid', '폴라로이드 앨범'], ['t-film', '따뜻한 필름'], ['t-chalk', '칠판·분필'], ['t-sky', '맑은 하늘'], ['t-pop', '팝 색종이'], ['t-news', '학급 신문']];
const BEAT = 260;
const BEATS = THEMES.map((_, k) => 3550 + k * BEAT);
const OPEN_AT = BEATS[BEATS.length - 1] + BEAT; // 만든 영상의 오프닝
const END_AT = OPEN_AT + 2 * BEAT; // 만든 영상의 엔딩
// 장면 글: [아이콘, 글, 나타나는 시각, 사라지기 시작하는 시각]
const CAPS = [
  ['upload', '사진과 영상을 한꺼번에 넣으면', 100, 1650],
  ['calendar', '찍은 날짜를 읽어 달마다 착착', 1850, 3100],
  ['music', '테마 10가지, 음악 박자에 맞춰', 3300, 5000],
  ['film', '우리 반 1년 영상이 뚝딱!', 5150, 6250],
];
const CONF = ['var(--red)', 'var(--green)', 'var(--gold)', '#7FB0D8'];

// 가로 판(1920×1080)과 세로 판(1080×1920). 판 전체를 화면에 맞춰 줄이거나 늘린다.
function layoutOf(portrait) {
  return portrait ? {
    p: true, W: 1080, H: 1920, cx: 540, cap: 300,
    card: { w: 300, pad: 14, ph: 204, strip: 56, font: 32 },
    pile: { cols: 3, x: 540, y: 1060, dx: 310, dy: 280 },
    grid: { cols: 3, y: 640, dx: 330, dy: 320, s: 0.92, mon: 160 },
    drop: { w: 1000, h: 1200, y: 1060 },
    screen: { w: 1000, h: 562, y: 820 },
    wave: { y: 1170, w: 1000, n: 34, h: 76 },
    chips: { y: 1335, w: 980 },
    mp4: 1335,
    logo: { mark: 740, size: 200, name: 950, tag: 1070, badge: 1165 },
  } : {
    p: false, W: 1920, H: 1080, cx: 960, cap: 112,
    card: { w: 250, pad: 12, ph: 170, strip: 48, font: 24 },
    pile: { cols: 4, x: 960, y: 610, dx: 300, dy: 250 },
    grid: { cols: 6, y: 440, dx: 285, dy: 330, s: 0.9, mon: 140 },
    drop: { w: 1280, h: 780, y: 610 },
    screen: { w: 1040, h: 585, y: 500 },
    wave: { y: 850, w: 1040, n: 40, h: 64 },
    chips: { y: 945, w: 1700 },
    mp4: 945,
    logo: { mark: 370, size: 170, name: 545, tag: 652, badge: 738 },
  };
}

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const tf = (f) => `translate(${f.x || 0}px, ${f.y || 0}px) rotate(${f.r || 0}deg) scale(${f.sx ?? f.s ?? 1}, ${f.sy ?? f.s ?? 1})`;

// 장면 판을 만든다. 움직이는 것은 모두 '점(.sp-a)'이고 내용(.sp-c)은 그 점을 가운데로 놓인다.
function build(L, list) {
  const board = el('div', 'sp-board' + (L.p ? ' p' : ''));
  board.setAttribute('aria-hidden', 'true');
  board.style.width = L.W + 'px';
  board.style.height = L.H + 'px';
  const r = rng(20261211), j = (a) => (r() * 2 - 1) * a, imgs = [];
  // 시간표 [[ms, 상태, 다음 칸까지의 easing], ...] 를 0~T 한 줄 애니메이션으로. 상태는 x, y, r, s(sx, sy), o.
  const track = (node, frames) => {
    const kf = frames.map(([t, f, easing]) => ({ offset: Math.min(1, Math.max(0, t / T)), transform: tf(f), opacity: f.o ?? 1, easing: easing || 'linear' }));
    if (kf[0].offset > 0) kf.unshift({ ...kf[0], offset: 0, easing: 'linear' });
    if (kf[kf.length - 1].offset < 1) kf.push({ ...kf[kf.length - 1], offset: 1, easing: 'linear' });
    const a = node.animate(kf, { duration: T, fill: 'both' });
    a.pause();
    list.push(a);
  };
  const anchor = (cls, content) => {
    const a = el('div', 'sp-a ' + cls), c = el('div', 'sp-c');
    if (typeof content === 'string') c.innerHTML = content; else if (content) c.append(content);
    a.append(c);
    board.append(a);
    return a;
  };
  const img = (src, cls, w, h) => {
    const i = el('img', cls);
    Object.assign(i, { src, alt: '', decoding: 'async', draggable: false, width: w, height: h });
    imgs.push(i);
    return i;
  };
  const at = (x, y, f = {}) => ({ x, y, ...f });

  // 눈송이
  for (let k = 0; k < 10; k++) {
    const a = anchor('sp-snow', icon('snowflake', { size: 32 }));
    const x0 = r() * L.W, y0 = r() * L.H * 0.9 - 120, v = 50 + r() * 60, s = 0.7 + r() * 0.9, r0 = j(40);
    track(a, [[0, at(x0, y0, { r: r0, s })], [T, at(x0 + j(80), y0 + (v * T) / 1000, { r: r0 + j(160), s })]]);
  }

  // 1 넣는 자리
  const drop = anchor('sp-drop', icon('upload', { size: 32 }));
  Object.assign(drop.firstChild.style, { width: L.drop.w + 'px', height: L.drop.h + 'px' });
  track(drop, [[0, at(L.cx, L.drop.y, { s: 0.97, o: 0 }), EASE_OUT], [260, at(L.cx, L.drop.y)], [1250, at(L.cx, L.drop.y), 'ease-in'], [1600, at(L.cx, L.drop.y, { o: 0 })]]);

  // 장면 글
  for (const [ic, text, tin, tout] of CAPS) {
    const a = anchor('sp-cap', `<span class="sp-cap-i">${icon(ic, { size: 32 })}</span><span class="sp-cap-t">${text}</span>`);
    track(a, [[tin, at(L.cx, L.cap + 14, { o: 0 }), EASE_OUT], [tin + 300, at(L.cx, L.cap)], [tout, at(L.cx, L.cap), 'ease-in'], [tout + 180, at(L.cx, L.cap - 10, { o: 0 })]]);
  }

  // 1~3 달 사진: 위에서 떨어져 더미가 되고, 달 순서로 줄을 선 뒤, 화면 속으로 빨려 든다
  const C = L.card, ch = C.pad + C.ph + C.strip, rows = 12 / L.pile.cols;
  const slots = PILE.map((m, i) => {
    const col = i % L.pile.cols, row = Math.floor(i / L.pile.cols);
    return { m, x: L.pile.x + (col - (L.pile.cols - 1) / 2) * L.pile.dx + j(36), y: L.pile.y + (row - (rows - 1) / 2) * L.pile.dy + j(22), rot: j(11) };
  });
  const gridAt = (m) => ({ x: L.cx + ((m % L.grid.cols) - (L.grid.cols - 1) / 2) * L.grid.dx, y: L.grid.y + Math.floor(m / L.grid.cols) * L.grid.dy });
  DROP.forEach((i, k) => {
    const sl = slots[i], [file, date, vid] = MONTHS[sl.m], g = gridAt(sl.m);
    const card = el('div', 'sp-card' + (vid ? ' vid' : ''));
    card.style.width = C.w + 'px';
    card.style.padding = `${C.pad}px ${C.pad}px 0`;
    const ph = img(DIR + file + '.webp', 'sp-ph', 300, 225);
    Object.assign(ph.style, { width: C.w - 2 * C.pad + 'px', height: C.ph + 'px' });
    card.append(ph);
    if (vid) {
      const ring = el('span', 'sp-ring');
      Object.assign(ring.style, { left: C.pad + 'px', top: C.pad + 'px', width: C.w - 2 * C.pad + 'px', height: C.ph + 'px' });
      const play = el('span', 'sp-play', icon('video', { size: 32 }));
      Object.assign(play.style, { left: C.w / 2 + 'px', top: C.pad + C.ph / 2 + 'px' });
      card.append(ring, play);
    }
    const d = el('span', 'sp-date', date);
    Object.assign(d.style, { height: C.strip + 'px', lineHeight: C.strip + 'px', fontSize: C.font + 'px' });
    card.append(d);
    const a = anchor('sp-card-a', card);
    a.dataset.m = sl.m;
    const t0 = 100 + k * 65, hit = t0 + 520, fx = sl.x + j(60), fr = sl.rot * 3 + j(12);
    const t1 = 1800 + sl.m * 22, t2 = 3100 + sl.m * 12;
    track(a, [
      [t0, at(fx, -ch / 2 - 40, { r: fr }), 'cubic-bezier(0.5, 0, 0.75, 0.6)'],
      [hit, at(sl.x, sl.y, { r: sl.rot }), EASE_OUT],
      [hit + 90, at(sl.x, sl.y - 12, { r: sl.rot }), 'ease-in'],
      [hit + 200, at(sl.x, sl.y, { r: sl.rot })],
      [t1, at(sl.x, sl.y, { r: sl.rot }), 'cubic-bezier(0.45, 0, 0.2, 1)'],
      [t1 + 560, at(g.x, g.y, { s: L.grid.s })],
      [t2, at(g.x, g.y, { s: L.grid.s }), 'cubic-bezier(0.55, 0, 0.8, 0.3)'],
      [t2 + 330, at(L.cx, L.screen.y, { s: 0.2, o: 0 })],
    ]);
  });
  // 2 달 이름
  for (let m = 0; m < 12; m++) {
    const g = gridAt(m), y = g.y - L.grid.mon, t = 2250 + m * 35;
    const a = anchor('sp-mon', MONTHS[m][1].split(' ')[0]);
    track(a, [[t, at(g.x, y + 14, { s: 0.6, o: 0 }), BACK], [t + 280, at(g.x, y)], [3100, at(g.x, y), 'ease-in'], [3300, at(g.x, y, { o: 0 })]]);
  }

  // 3~4 미리보기 화면: 박자마다 테마가 바뀌고, 다 만들면 오프닝과 엔딩
  const scr = el('div', 'sp-screen');
  Object.assign(scr.style, { width: L.screen.w + 'px', height: L.screen.h + 'px' });
  const shots = [...THEMES.map(([f]) => f), 'v-open', 'v-end'].map((f) => { const i = img(DIR + f + '.webp', 'sp-shot', 960, 540); scr.append(i); return i; });
  const sa = anchor('sp-scr', scr), sy = L.screen.y;
  const sf = [[3300, at(L.cx, sy, { s: 0.88, o: 0 }), BACK], [3620, at(L.cx, sy)]];
  for (const b of [...BEATS.slice(1), OPEN_AT, END_AT]) sf.push([b, at(L.cx, sy), EASE_OUT], [b + 90, at(L.cx, sy, { s: 1.018 }), 'ease-in-out'], [b + 260, at(L.cx, sy)]);
  sf.push([6250, at(L.cx, sy), 'ease-in'], [6480, at(L.cx, sy, { s: 0.94, o: 0 })]);
  track(sa, sf);
  // 다음 화면이 다 덮으면 앞 화면은 감춘다(겹쳐 그리는 양을 줄임)
  const shotAt = (k) => (k < THEMES.length ? BEATS[k] : k === THEMES.length ? OPEN_AT : END_AT);
  shots.forEach((s, k) => {
    const f = k ? [[shotAt(k) - 1, { o: 0 }, EASE_OUT], [shotAt(k) + 90, {}]] : [[0, {}]];
    if (k < shots.length - 1) f.push([shotAt(k + 1) + 90, {}], [shotAt(k + 1) + 91, { o: 0 }]);
    track(s, f);
  });

  // 3 음악 막대: 박자마다 튀어 오른다
  const W = L.wave, area = W.w - 80, slot = area / W.n;
  const bars = el('div', 'sp-bars');
  Object.assign(bars.style, { width: area + 'px', height: W.h + 'px' });
  const wc = el('div', 'sp-wave-in', `<span class="sp-wave-i">${icon('music', { size: 32 })}</span>`);
  wc.append(bars);
  const wa = anchor('sp-wave', wc);
  track(wa, [[3350, at(L.cx, W.y + 10, { o: 0 }), EASE_OUT], [3600, at(L.cx, W.y)], [5100, at(L.cx, W.y), 'ease-in'], [5300, at(L.cx, W.y, { o: 0 })]]);
  for (let i = 0; i < W.n; i++) {
    const b = el('span', 'sp-bar');
    Object.assign(b.style, { width: slot * 0.5 + 'px', height: W.h + 'px', borderRadius: slot * 0.25 + 'px' });
    bars.append(b);
    const h = 0.3 + 0.7 * Math.abs(Math.sin(i * 0.55 + r() * 1.2)), f = [[BEATS[0], { sy: 0.16 }, 'ease-out']];
    for (const t of BEATS) {
      const hk = Math.min(1, h * (0.75 + 0.35 * r())), low = Math.max(0.16, hk * 0.34);
      f.push([t + 50, { sy: hk }, 'cubic-bezier(0.2, 0.6, 0.3, 1)'], [t + 240, { sy: low }], [t + BEAT, { sy: low }, 'ease-out']);
    }
    track(b, f);
  }
  // 4 만들기 진행 막대
  const prog = el('div', 'sp-prog-t'), fill = el('div', 'sp-prog-in');
  prog.style.width = W.w + 'px';
  prog.append(fill);
  const pa = anchor('sp-prog', prog);
  track(pa, [[5150, at(L.cx, W.y, { o: 0 }), EASE_OUT], [5320, at(L.cx, W.y)], [6250, at(L.cx, W.y), 'ease-in'], [6480, at(L.cx, W.y, { o: 0 })]]);
  track(fill, [[5300, { sx: 0 }, 'cubic-bezier(0.45, 0.05, 0.3, 1)'], [5850, { sx: 1 }]]);

  // 3 테마 이름 칩: 지금 화면의 테마가 빨갛게 켜진다
  const chips = el('div', 'sp-chips-in');
  chips.style.width = L.chips.w + 'px';
  const ons = THEMES.map(([, name]) => {
    const c = el('span', 'sp-chip', `<span class="sp-chip-t">${name}</span>`), on = el('span', 'sp-chip-on', name);
    c.append(on);
    chips.append(c);
    return on;
  });
  const ca = anchor('sp-chips', chips);
  track(ca, [[3400, at(L.cx, L.chips.y + 12, { o: 0 }), EASE_OUT], [3650, at(L.cx, L.chips.y)], [5050, at(L.cx, L.chips.y), 'ease-in'], [5250, at(L.cx, L.chips.y - 8, { o: 0 })]]);
  ons.forEach((on, k) => {
    const f = [[BEATS[k], { o: 0 }, EASE_OUT], [BEATS[k] + 80, {}]];
    if (k < THEMES.length - 1) f.push([BEATS[k + 1], {}, EASE_OUT], [BEATS[k + 1] + 80, { o: 0 }]);
    track(on, f);
  });

  // 4 색종이와 MP4 저장
  const pt = (x, y, f) => at(L.cx + x, L.mp4 + y, f);
  for (let k = 0; k < 18; k++) {
    const a = anchor('sp-conf' + (k % 3 === 0 ? ' round' : ''), '');
    a.firstChild.style.background = CONF[k % CONF.length];
    const ang = ((-90 + j(78)) * Math.PI) / 180, d = (L.p ? 160 : 200) + r() * (L.p ? 220 : 260), dx = Math.cos(ang) * d, dy = Math.sin(ang) * d, rot = j(540);
    track(a, [[5880, pt(0, 0, { s: 0.4, o: 0 })], [5900, pt(dx * 0.04, dy * 0.04, { r: rot * 0.04 }), 'cubic-bezier(0.15, 0.7, 0.3, 1)'], [6400, pt(dx, dy, { r: rot * 0.6 }), 'ease-in'], [6950, pt(dx * 1.12, dy + 150, { r: rot, o: 0 })]]);
  }
  const ma = anchor('sp-mp4', `${icon('download', { size: 32 })}<span>MP4로 저장</span>`);
  track(ma, [[5850, pt(0, 0, { s: 0.6, o: 0 }), BACK], [6080, pt(0, 0)], [6250, pt(0, 0), 'ease-in'], [6480, pt(0, 0, { s: 0.94, o: 0 })]]);

  // 5 로고
  const G = L.logo;
  const mark = img('assets/favicon.svg', 'sp-mark-i', G.size, G.size);
  const mka = anchor('sp-mark', mark);
  track(mka, [[6350, at(L.cx, G.mark, { r: -14, s: 0.5, o: 0 }), BACK], [6720, at(L.cx, G.mark)]]);
  const nm = anchor('sp-name', '엔딩 크레딧');
  track(nm, [[6450, at(L.cx, G.name + 26, { o: 0 }), EASE_OUT], [6800, at(L.cx, G.name)]]);
  const tg = anchor('sp-tag', '사진으로 만드는 우리 반 1년 추억 영상');
  track(tg, [[6600, at(L.cx, G.tag + 18, { o: 0 }), EASE_OUT], [6950, at(L.cx, G.tag)]]);
  const bd = anchor('sp-badge', `${icon('lock', { size: 32 })}<span>내 PC에서만 처리</span>`);
  track(bd, [[6750, at(L.cx, G.badge, { s: 0.85, o: 0 }), BACK], [7050, at(L.cx, G.badge)]]);
  (L.p ? [[-380, -70], [370, -90], [340, 60]] : [[-360, -60], [350, -78], [330, 48]]).forEach(([dx, dy], k) => {
    const a = anchor('sp-spark', icon('sparkle', { size: 32 })), t = 6800 + k * 90;
    track(a, [[t, at(L.cx + dx, G.name + dy, { s: 0, o: 0 }), BACK], [t + 240, at(L.cx + dx, G.name + dy, { s: 1.2 })], [t + 400, at(L.cx + dx, G.name + dy)]]);
  });
  return { board, imgs };
}

async function ready(imgs) {
  const all = imgs.map((i) => i.decode().catch(() => {}));
  if (document.fonts) all.push(document.fonts.load('800 60px "Pretendard Variable"', '엔딩크레딧사진영상달마다테마음악저장').catch(() => {}));
  await Promise.race([Promise.all(all), new Promise((ok) => setTimeout(ok, WAIT))]);
  return imgs.every((i) => i.complete && i.naturalWidth > 0);
}

const MODS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock', 'Fn', 'OS', 'Process', 'HangulMode', 'HanjaMode']);
let cur = null; // 지금 보여 주는 소개

function end(fast) {
  const me = cur;
  if (!me || me.ending) return;
  me.ending = true;
  me.out = me.root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: fast ? SKIP_FADE : FADE, easing: 'ease-out', fill: 'forwards' });
  me.out.finished.then(finish, finish);
}

function finish() {
  const me = cur;
  if (!me) return;
  cur = null;
  document.documentElement.classList.remove('splash-on', 'splash-run');
  removeEventListener('keydown', me.onKey, true);
  removeEventListener('resize', me.fit);
  document.removeEventListener('focusin', me.onFocus);
  document.removeEventListener('visibilitychange', me.onVis);
  me.root.removeEventListener('click', me.onClick);
  for (const a of me.anims) a.cancel();
  if (me.out) me.out.cancel();
  me.root.replaceChildren();
}

// 소개를 보여 준다. 처음 열 때(splash-gate.js 가 정함)와 로고를 누를 때.
export async function playSplash() {
  const html = document.documentElement, root = document.getElementById('splash');
  if (cur) return;
  if (!root) { html.classList.remove('splash-on'); return; }
  const L = layoutOf(innerHeight > innerWidth * 1.1);
  const me = (cur = { root, anims: [], ending: false });
  html.classList.add('splash-on');
  const { board, imgs } = build(L, me.anims);

  // 아래쪽 단추: [다음부터 안 보기](끈 뒤 로고로 다시 볼 때는 [다음부터 보기]), [건너뛰기]
  const auto = S.opt.splash !== false;
  const bar = el('div', 'sp-foot');
  const off = el('button', 'sp-btn', auto ? '다음부터 안 보기' : '다음부터 보기');
  const skip = el('button', 'sp-btn', `건너뛰기${icon('arrow-right', { size: 16 })}`);
  Object.assign(off, { type: 'button', id: 'splashOff' });
  Object.assign(skip, { type: 'button', id: 'splashSkip' });
  off.addEventListener('click', () => {
    S.opt.splash = !auto;
    saveOpt();
    end(true);
    toast(auto ? '왼쪽 위 로고를 누르면 소개를 다시 볼 수 있어요.' : '다음부터 앱을 열 때 소개를 보여 줘요.');
  });
  skip.addEventListener('click', () => end(true));
  bar.append(off, skip);
  root.replaceChildren(board, bar);

  me.fit = () => { const s = Math.min(innerWidth / L.W, innerHeight / L.H); board.style.transform = `translate(-50%, -50%) scale(${s})`; };
  me.onKey = (e) => {
    if (MODS.has(e.key) || e.isComposing) return;
    e.stopImmediatePropagation();
    if (e.key === 'Tab') return;
    if (bar.contains(document.activeElement) && (e.key === 'Enter' || e.key === ' ')) return;
    if (!(e.ctrlKey || e.metaKey || e.altKey || /^F\d{1,2}$/.test(e.key))) e.preventDefault();
    end(true);
  };
  me.onFocus = (e) => { if (!root.contains(e.target) && root.contains(e.relatedTarget)) end(true); };
  me.onVis = () => { if (document.hidden) finish(); };
  me.onClick = (e) => { if (!e.target.closest('.sp-btn')) end(true); };
  me.fit();
  addEventListener('keydown', me.onKey, true);
  addEventListener('resize', me.fit);
  document.addEventListener('focusin', me.onFocus);
  document.addEventListener('visibilitychange', me.onVis);
  root.addEventListener('click', me.onClick);

  const clock = board.animate([], { duration: T });
  clock.pause();
  me.anims.push(clock);
  clock.finished.then(() => { if (cur === me) end(false); }, () => {});

  const ok = await ready(imgs);
  if (cur !== me || me.ending) return;
  if (!ok || document.hidden) { finish(); return; }
  // 움직임 약 130개를 한꺼번에 시작하는 첫 순간은 화면이 0.1~0.35초 멈춘다(12-11 이 PC 실측, 앱 없이 재도 같음).
  // 그 순간은 첫 장면(눈송이만 있는 바탕)을 멈춘 채 보내고 HOLD 뒤부터 움직인다.
  html.classList.add('splash-run');
  const t0 = document.timeline.currentTime + HOLD;
  for (const a of me.anims) a.startTime = t0;
}

document.documentElement.classList.add('splash-js');
if (document.documentElement.classList.contains('splash-on')) playSplash();
const replay = document.getElementById('splashReplay');
if (replay) replay.addEventListener('click', () => playSplash());
