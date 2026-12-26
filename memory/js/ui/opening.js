// 오프닝: 앱을 열면 나오는 스크롤 장면(PRD FC-5, 2026-12-12 개편). 예전의 8초 시작 소개를 대신한다.
// - 손가락이나 휠로 내리는 만큼만 움직인다. 가만히 두면 아무것도 움직이지 않는다(장식으로 도는 움직임 없음).
// - 장면 넷: 0 겹쳐 있는 사진 12장 → 1 흩어진 사진과 학교 물건 → 2 달마다(계절마다) 정리 → 3 필름 릴 둘레로 모여 영상 한 편.
//   조각마다 장면 네 곳의 자리(가로, 세로, 크기, 기울기, 투명도)를 두고, 스크롤 진행률(0~1)로 그 사이를 잇는다.
// - 끝까지 내리거나 [테마 고르러 가기]를 누르면 화면이 위로 올라가며 앱(1단계 테마)이 나온다. [건너뛰기]와 Esc 는 바로 넘어간다.
// - 보여 줄지는 js/splash-gate.js 가 문서 머리에서 정한다(html.splash-on). 이 파일은 그때와 왼쪽 위 로고(#splashReplay)를 누를 때만 장면을 만든다.
// - 키는 앱 단축키로 넘기지 않는다. 화살표·Space·PageDown 은 장면을 내리고 올린다. Tab 은 단추 사이를 옮겨 가고, 앱 쪽으로 나가면 건너뛴다.
// - [다음부터 안 보기]는 선택값 S.opt.splash 에 저장한다(저장소 열쇠는 그대로 하나, PRD 8.6).
// - 움직임은 transform 과 opacity 만 쓴다. 움직임 줄이기 설정이면 장면 사이를 잇지 않고 장면 네 곳만 바로 보여 준다.
// - 가만히 두어도 조각들은 제자리에서 둥둥 떠 있다(translate·rotate 만). 움직임 줄이기에서는 떠 있지 않는다.
// - 그림: assets/art/ 의 폴라로이드 12장, 물건, 필름 띠, 색종이(사용자가 만든 그림, LICENSES.md). 6초 안에 받지 못하면 오프닝 없이 시작한다.
import { icon } from './icons.js';
import { S, saveOpt } from '../state.js';
import { toast, reducedMotion, inApp } from '../util.js';

const DIR = 'assets/art/';
const WAIT = 6000; // 그림을 기다리는 한도
const STOPS = [0, 0.3, 0.6, 0.88]; // 장면 넷이 놓인 진행률
const END = 0.995; // 여기까지 내리면 앱으로 넘어간다
const SCREENS = 3.4; // 스크롤 길이(화면 높이의 몇 배)
const EASE = 'cubic-bezier(0.16, 1, 0.3, 1)';

// 폴라로이드 12장: [달, 손글씨, 가로로 긴 사진이면 1]. 3월부터 2월까지.
const POLS = [
  ['3월', '새 학기 첫날'], ['4월', '우리 교실', 1], ['5월', '운동회'], ['6월', '소풍 가는 날'], ['7월', '미술 시간', 1], ['8월', '여름 운동장'],
  ['9월', '은행나무 길'], ['10월', '학예회', 1], ['11월', '도서관'], ['12월', '첫눈 온 날'], ['1월', '겨울 창가', 1], ['2월', '졸업식'],
];
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];
const ROT = [-9, 6, -4, 11, -7, 3, 8, -12, 5, -3, 9, -6]; // 겹쳐 있을 때의 기울기
const SLOT = [5, 1, 8, 3, 10, 7, 0, 11, 4, 9, 2, 6]; // 흩어질 때 달마다 가는 자리(달 순서와 섞여 있어야 정리되는 모습이 보인다)
const JX = [3, -4, 2, -2, 5, -3, 4, -5, 1, -1, 3, -2];
const JY = [-2, 3, -4, 2, -1, 4, -3, 1, 3, -2, 2, -4];
const SC = [1.12, 0.94, 1.04, 0.88, 1.16, 0.96, 1.08, 0.9, 1, 1.14, 0.9, 1.02];
// 색종이 조각: [파일 번호, 가로, 세로, 폭, 기울기] (자리는 무대 칸의 %)
const CONF = [
  [2, -44, -44, 11, 20], [1, -20, -47, 5, 0], [4, 12, -45, 8, -14], [9, 43, -40, 12, 30], [3, 47, -8, 3.5, 0], [6, -47, -10, 8, 18], [16, -45, 22, 5, -12],
  [12, 45, 20, 10, -24], [7, 22, 47, 3.5, 0], [22, -22, 46, 10, 12], [18, 0, -30, 5, 16], [17, 46, 46, 8, -30], [15, -4, 49, 11, 8], [11, 30, -26, 3.5, 0],
];
// 장면 글. 첫 장면은 이름, 나머지는 줄 단위로 올라오는 문장.
const COPY = [
  { big: ['엔딩', '크레딧'], sub: '우리 반 1년을 영상 한 편으로' },
  { say: ['1년 동안 찍은', '사진과 영상을', '한꺼번에 넣으면'] },
  { say: ['찍은 날짜를 읽어', '달마다 착착', '정리해요'] },
  { say: ['음악에 맞춘', '엔딩 크레딧', '한 편이 돼요'], go: true },
];

// 오프닝에 나오는 글씨체와 글자(css/opening.css)
const FONTS = [
  ['900 60px Paperlogy', COPY.flatMap((c) => c.big || c.say).join('')],
  ['400 30px Jua', COPY[0].sub + POLS.map((p) => p[0]).join('')],
  ['700 20px Gaegu', POLS.map((p) => p[1]).join('')],
  ['400 22px "Black Han Sans"', '0123456789'],
  ['700 16px "Pretendard Variable"', '아래로 내려 보세요 다음부터 안 보기 건너뛰기 테마 고르러 가기 사진은 이 기기 밖으로 나가지 않아요. 사진을 꺼내는 중 %'],
];

const el = (tag, cls, html) => { const e = document.createElement(tag); if (cls) e.className = cls; if (html != null) e.innerHTML = html; return e; };
const clamp01 = (v) => Math.min(1, Math.max(0, v));
const ramp = (p, a, b) => clamp01((p - a) / (b - a));
const HIDE = (x, y) => [x, y, 0.4, 0, 0];

// 조각 하나: 겉(.op-l)은 스크롤에 따라 자리를 옮기고, 가운데(.op-fl)는 가만히 있어도 둥둥 떠 있고(12-12 사용자 요청),
// 속(.op-in)은 처음 나타날 때 한 번 튀어 오른다. 떠 있는 폭·기울기·빠르기·시작은 조각마다 다르다(늘 같은 값이 나오는 셈).
let pieceN = 0;
function piece(cls, file, k) {
  const wrap = el('div', 'op-l ' + cls), fl = el('div', 'op-fl'), inner = el('div', 'op-in'), img = new Image();
  const n = ++pieceN, rnd = (a) => { const v = Math.sin(n * 12.9898 + a * 78.233) * 43758.5453; return v - Math.floor(v); };
  const amp = cls.startsWith('op-film') ? 0.4 : cls.startsWith('op-conf') ? 1.5 : 1, sign = (a) => (rnd(a) < 0.5 ? -1 : 1);
  fl.style.setProperty('--fx', ((2 + rnd(1) * 5) * amp * sign(2)).toFixed(1) + 'px');
  fl.style.setProperty('--fy', ((5 + rnd(3) * 6) * amp).toFixed(1) + 'px');
  fl.style.setProperty('--fr', ((1.2 + rnd(4) * 2.3) * amp * sign(5)).toFixed(2) + 'deg');
  fl.style.setProperty('--fd', (2.6 + rnd(6) * 1.8).toFixed(2) + 's');
  fl.style.setProperty('--fdl', (-rnd(7) * 6).toFixed(2) + 's');
  img.alt = '';
  img.decoding = 'async';
  img.draggable = false;
  img.src = `${DIR}${file}.webp`;
  inner.style.setProperty('--k', k);
  inner.append(img);
  fl.append(inner);
  wrap.append(fl);
  return { el: wrap, inner, img, st: null, w: 0 };
}

function build() {
  pieceN = 0;
  const layers = [], imgs = [];
  const add = (L, def) => { L.def = def; layers.push(L); imgs.push(L.img); return L; };
  // 필름 띠(맨 뒤)
  add(piece('op-film', 'film-tomato', 0), { w: 150, st: () => [[-200, 12, 1, -14, 0], [0, 8, 1, -14, 1], [170, 0, 1, -14, 1], [170, 0, 1, -14, 0]] });
  add(piece('op-film', 'film-sky', 0), { w: 170, st: (port) => [[190, -10, 1, 9, 0], [190, -10, 1, 9, 0], [190, -10, 1, 9, 1], [port ? 0 : 30, 3, 1, -7, 1]] });
  // 폴라로이드 12장
  POLS.forEach(([mon, cap, wide], i) => {
    const L = piece('op-pol' + (wide ? ' wide' : ''), 'pol-' + String(i + 1).padStart(2, '0'), i);
    L.inner.append(el('span', 'op-cap', cap));
    const tag = el('span', 'op-tag', mon);
    tag.style.setProperty('--season', `var(--${SEASONS[Math.floor(i / 3)]})`);
    L.inner.append(tag);
    L.el.style.zIndex = 20 - i;
    add(L, { w: wide ? 38 : 30, pol: i });
  });
  // 학교 물건: 흩어진 장면에서 가장자리로 날아든다
  const obj = (file, w, st, k = 13) => add(piece('op-obj', file, k), { w, st: () => st });
  add(piece('op-obj', 'obj-camera', 12), { w: 30, st: (port) => [[27, port ? 17 : 27, 1.15, 8, 1], [-34, 45, 1.25, -12, 1], [-80, 80, 1, -24, 0], [-80, 80, 1, -24, 0]] });
  obj('prop-backpack', 24, [HIDE(80, -40), [37, -44, 1, 12, 1], [90, -70, 1, 24, 0], [90, -70, 1, 24, 0]]);
  obj('prop-plane', 24, [HIDE(-90, -60), [-35, -46, 1, -8, 1], [-100, -90, 1, -20, 0], [-100, -90, 1, -20, 0]]);
  obj('prop-ball', 18, [HIDE(70, 80), [40, 42, 1, 20, 1], [80, 90, 1, 120, 0], [80, 90, 1, 120, 0]]);
  obj('prop-pencil', 17, [HIDE(0, 90), [7, 11, 1, 24, 1], [10, 100, 1, 60, 0], [10, 100, 1, 60, 0]]);
  obj('prop-bell', 15, [HIDE(-80, 10), [-42, -2, 1, -14, 1], [-100, 0, 1, -30, 0], [-100, 0, 1, -30, 0]]);
  // 계절 물건: 정리된 장면에서 계절 줄(세로 화면)이나 계절 칸(가로 화면) 옆에 선다
  SEASONS.forEach((s, i) => add(piece('op-obj', 'season-' + s, 13), { w: 17, season: i }));
  // 마지막 장면: 필름 릴과 단계 물건 넷, 색종이
  obj('obj-reel', 36, [HIDE(0, 4), HIDE(0, 4), [0, 4, 0.4, -120, 0], [0, 4, 1, 0, 1]]);
  obj('obj-cap', 24, [HIDE(-80, -80), HIDE(-80, -80), HIDE(-80, -80), [-35, -40, 1, -8, 1]]);
  obj('obj-headphones', 20, [HIDE(80, -80), HIDE(80, -80), HIDE(80, -80), [36, -40, 1, 10, 1]]);
  obj('obj-clapper', 22, [HIDE(-80, 80), HIDE(-80, 80), HIDE(-80, 80), [-36, 41, 1, -10, 1]]);
  obj('obj-bouquet', 20, [HIDE(80, 80), HIDE(80, 80), HIDE(80, 80), [37, 40, 1, 8, 1]]);
  CONF.forEach(([n, x, y, w, r]) => add(piece('op-conf', 'conf-' + String(n).padStart(2, '0'), 13), { w, st: () => [HIDE(0, 0), HIDE(0, 0), [x * 0.4, y * 0.4, 0.3, r - 90, 0], [x, y, 1, r, 1]] }));
  return { layers, imgs };
}

// 화면 크기에 맞춰 조각마다 장면 네 곳의 자리를 픽셀로 정한다.
function layout(me) {
  const W = me.stage.clientWidth, H = me.stage.clientHeight, port = H > W * 1.05;
  // 그림이 노는 칸: 세로 화면은 글 아래, 가로 화면은 글 오른쪽
  const F = port ? { x: W * 0.5, y: H * 0.635, w: W, h: H * 0.6 } : { x: W * 0.69, y: H * 0.5, w: W * 0.58, h: H * 0.86 };
  const u = Math.min(F.w, F.h) / 100;
  me.stage.classList.toggle('port', port);
  const cols = port ? 3 : 4, rows = 12 / cols; // 흩어질 때
  const G = port ? { x0: -50, x1: 30, y0: -48, y1: 48 } : { x0: -48, x1: 48, y0: -30, y1: 50 }; // 정리될 때의 표
  const gcols = port ? 3 : 4, grows = port ? 4 : 3;
  const gw = (G.x1 - G.x0) / gcols, gh = (G.y1 - G.y0) / grows;
  for (const L of me.layers) {
    const d = L.def, w = d.w * u, ratio = L.img.naturalWidth ? L.img.naturalHeight / L.img.naturalWidth : 1;
    let st;
    if (d.pol != null) {
      const i = d.pol, k = SLOT[i], h = w * ratio;
      const gc = port ? i % 3 : Math.floor(i / 3), gr = port ? Math.floor(i / 3) : i % 3; // 세로 화면은 줄이 계절, 가로 화면은 칸이 계절
      const gs = Math.min((gw * F.w / 100) * 0.86 / w, (gh * F.h / 100) * 0.84 / h);
      const ang = (i / 12) * Math.PI * 2 - Math.PI / 2, ring = 27 * u; // 마지막 장면: 릴 둘레에 둥글게
      st = [
        [JX[i] * 0.6, (port ? -15 : -4) + JY[i] * 0.6, 1.3, ROT[i], 1],
        [((k % cols + 0.5) / cols - 0.5) * 84 + JX[k], ((Math.floor(k / cols) + 0.5) / rows - 0.5) * 86 + JY[k], SC[k], ROT[k] * 1.6, 1],
        [G.x0 + (gc + 0.5) * gw, G.y0 + (gr + 0.5) * gh, gs, ROT[i] * 0.22, 1],
        [(Math.cos(ang) * ring) / F.w * 100, 4 + (Math.sin(ang) * ring) / F.h * 100, 0.5, ROT[i] * 0.9, 1],
      ];
      L.inner.style.setProperty('--fs', (w * 0.098).toFixed(1) + 'px');
      L.inner.style.setProperty('--ft', Math.max(12 / gs, w * 0.15).toFixed(1) + 'px'); // 달 이름표는 정리된 장면에서 12px 아래로 내려가지 않게
    } else if (d.season != null) {
      const i = d.season, at = port ? [41, G.y0 + (i + 0.5) * gh] : [G.x0 + (i + 0.5) * gw, -41];
      const tilt = i % 2 ? 8 : -8;
      st = [HIDE(0, 0), HIDE(0, 0), [at[0], at[1], 1, tilt, 1], [0, 4, 0.3, tilt * 6, 0]];
    } else st = d.st(port);
    L.st = st.map(([x, y, s, r, o]) => [F.x + (x / 100) * F.w, F.y + (y / 100) * F.h, s, r, o]);
    L.el.style.width = w.toFixed(1) + 'px';
  }
  me.track.style.height = Math.round(H * (1 + SCREENS)) + 'px';
}

// 진행률 p(0~1)의 모습을 그린다.
function draw(me, p) {
  let k = 0;
  while (k < STOPS.length - 2 && p > STOPS[k + 1]) k++;
  let t = clamp01((p - STOPS[k]) / (STOPS[k + 1] - STOPS[k]));
  t = clamp01((t - 0.08) / 0.84); // 장면마다 잠깐 머문다
  t = t * t * (3 - 2 * t);
  for (const L of me.layers) {
    const a = L.st[k], b = L.st[k + 1];
    const x = a[0] + (b[0] - a[0]) * t, y = a[1] + (b[1] - a[1]) * t, s = a[2] + (b[2] - a[2]) * t, r = a[3] + (b[3] - a[3]) * t, o = a[4] + (b[4] - a[4]) * t;
    L.el.style.transform = `translate3d(${x.toFixed(1)}px, ${y.toFixed(1)}px, 0) translate(-50%, -50%) rotate(${r.toFixed(2)}deg) scale(${s.toFixed(3)})`;
    L.el.style.opacity = o.toFixed(3);
  }
  me.root.dataset.p = p.toFixed(3);
  me.bg1.style.opacity = ramp(p, 0.4, 0.54).toFixed(3);
  me.bg2.style.opacity = ramp(p, 0.68, 0.82).toFixed(3);
  me.stage.style.setProperty('--tag', (ramp(p, 0.5, 0.58) * (1 - ramp(p, 0.66, 0.74))).toFixed(3));
  me.stage.style.setProperty('--cap', (1 - ramp(p, 0.44, 0.54)).toFixed(3));
  // 달마다 줄 선 장면에서는 떠 있는 폭을 줄여 줄이 흐트러져 보이지 않게 한다
  me.stage.style.setProperty('--fl', (1 - 0.6 * ramp(p, 0.46, 0.56) * (1 - ramp(p, 0.66, 0.76))).toFixed(3));
}

// 장면 글과 안내를 진행률에 맞춘다(글은 장면이 바뀔 때 한 번 줄 단위로 올라온다).
function say(me, p) {
  const scene = p < 0.13 ? 0 : p < 0.44 ? 1 : p < 0.73 ? 2 : 3;
  if (scene !== me.scene) {
    me.scene = scene;
    me.blocks.forEach((b, i) => { b.classList.toggle('on', i === scene); b.classList.toggle('past', i < scene); });
    me.go.disabled = scene !== 3;
    me.root.dataset.scene = scene;
  }
  me.stage.classList.toggle('moved', p > 0.04);
}

// 0~100 숫자를 자리마다 세로 띠로 굴린다.
function counter() {
  const box = el('span', 'op-num'), cols = [];
  for (let i = 0; i < 3; i++) {
    const c = el('span', 'op-dg', '<i>0<br>1<br>2<br>3<br>4<br>5<br>6<br>7<br>8<br>9</i>');
    cols.push(c);
    box.append(c);
  }
  box.set = (n) => {
    const s = String(Math.round(n)).padStart(3, ' ');
    cols.forEach((c, i) => { c.classList.toggle('off', s[i] === ' '); c.firstChild.style.transform = `translateY(${-(+s[i] || 0) * 10}%)`; });
    box.dataset.n = Math.round(n);
  };
  box.set(0);
  return box;
}

const MODS = new Set(['Shift', 'Control', 'Alt', 'Meta', 'CapsLock', 'NumLock', 'ScrollLock', 'Fn', 'OS', 'Process', 'HangulMode', 'HanjaMode']);
let cur = null; // 지금 보여 주는 오프닝

// how: 'go' 는 끝까지 본 때(화면이 위로 올라간다), 'skip' 은 건너뛴 때(바로 사라진다)
function end(how) {
  const me = cur;
  if (!me || me.ending) return;
  me.ending = true;
  if (reducedMotion()) { finish(); return; }
  me.out = how === 'go'
    ? me.root.animate([{ transform: 'translateY(0)' }, { transform: 'translateY(-100%)' }], { duration: 520, easing: EASE, fill: 'forwards' })
    : me.root.animate([{ opacity: 1 }, { opacity: 0 }], { duration: 220, easing: 'ease-out', fill: 'forwards' });
  me.out.finished.then(finish, finish);
}

function finish() {
  const me = cur;
  if (!me) return;
  cur = null;
  cancelAnimationFrame(me.raf);
  document.documentElement.classList.remove('splash-on', 'splash-run');
  removeEventListener('keydown', me.onKey, true);
  removeEventListener('resize', me.onSize);
  document.removeEventListener('focusin', me.onFocus);
  document.removeEventListener('visibilitychange', me.onVis);
  if (me.out) me.out.cancel();
  me.root.replaceChildren();
  delete me.root.dataset.scene;
  delete me.root.dataset.p;
}

async function ready(me, imgs, num) {
  let n = 0;
  const all = imgs.map((i) => i.decode().catch(() => {}).then(() => { if (cur === me) num.set((++n / imgs.length) * 100); }));
  // 글씨체도 다 받은 뒤에 시작한다(다른 글씨체로 나왔다가 바뀌지 않게, 12-15). 글꼴 파일은 앱 안에 있다(css/fonts.css)
  if (document.fonts) for (const [font, text] of FONTS) all.push(document.fonts.load(font, text).catch(() => {}));
  await Promise.race([Promise.all(all), new Promise((ok) => setTimeout(ok, WAIT))]);
  return imgs.every((i) => i.complete && i.naturalWidth > 0);
}

// 오프닝을 보여 준다. 처음 열 때(splash-gate.js 가 정함)와 로고를 누를 때.
export async function playSplash() {
  const html = document.documentElement, root = document.getElementById('splash');
  if (cur) return;
  if (!root) { html.classList.remove('splash-on'); return; }
  const me = (cur = { root, ending: false, scene: -1, p: 0, to: 0, raf: 0 });
  html.classList.add('splash-on');

  const scroll = el('div', 'op-scroll wait'), track = el('div', 'op-track'), stage = el('div', 'op-stage');
  scroll.tabIndex = -1;
  const bg1 = el('i', 'op-bg b1'), bg2 = el('i', 'op-bg b2'), art = el('div', 'op-art');
  art.setAttribute('aria-hidden', 'true');
  const { layers, imgs } = build();
  art.append(...layers.map((L) => L.el));

  const copy = el('div', 'op-copy');
  const line = (t, i, cls) => `<span class="op-line ${cls}"><span style="--i:${i}">${t}</span></span>`;
  const go = el('button', 'btn primary op-go', `테마 고르러 가기${icon('arrow-right', { size: 20 })}`);
  Object.assign(go, { type: 'button', id: 'splashGo', disabled: true });
  const blocks = COPY.map((c) => {
    const b = el('div', 'op-block');
    if (c.big) b.innerHTML = `<p class="op-big">${c.big.map((t, i) => line(t, i, '')).join(' ')}</p><p class="op-sub">${line(c.sub, 2, '')}</p>`;
    else b.innerHTML = `<p class="op-say">${c.say.map((t, i) => line(t, i, '')).join('')}</p>`;
    if (c.go) b.append(go, el('p', 'op-note', `${icon('lock', { size: 16 })}사진은 이 기기 밖으로 나가지 않아요.`));
    return b;
  });
  copy.append(...blocks);

  const hint = el('p', 'op-hint'), num = counter();
  hint.append(el('span', 'op-load', '사진을 꺼내는 중 '), num, el('span', 'op-load', '%'));
  // 아래쪽 단추: [다음부터 안 보기](끈 뒤 로고로 다시 볼 때는 [다음부터 보기]), [건너뛰기]
  const auto = S.opt.splash !== false;
  const bar = el('div', 'op-foot');
  const off = el('button', 'op-btn', auto ? '다음부터 안 보기' : '다음부터 보기');
  const skip = el('button', 'op-btn', `건너뛰기${icon('arrow-right', { size: 16 })}`);
  Object.assign(off, { type: 'button', id: 'splashOff' });
  Object.assign(skip, { type: 'button', id: 'splashSkip' });
  off.addEventListener('click', () => {
    S.opt.splash = !auto;
    saveOpt();
    end('skip');
    toast(auto ? '왼쪽 위 로고를 누르면 소개를 다시 볼 수 있어요.' : '다음부터 앱을 열 때 소개를 보여 줘요.');
  });
  skip.addEventListener('click', () => end('skip'));
  go.addEventListener('click', () => end('go'));
  bar.append(off, skip);
  stage.append(bg1, bg2, art, copy, hint);
  track.append(stage);
  scroll.append(track);
  root.replaceChildren(scroll, bar);
  Object.assign(me, { scroll, track, stage, bg1, bg2, layers, blocks, go, hint });

  // 스크롤 진행률을 따라간다. 움직임 줄이기면 장면 네 곳만 보여 준다.
  const tick = () => {
    me.raf = 0;
    if (reducedMotion()) me.p = STOPS.reduce((a, b) => (Math.abs(b - me.to) < Math.abs(a - me.to) ? b : a));
    else {
      me.p += (me.to - me.p) * 0.2;
      if (Math.abs(me.to - me.p) < 0.0006) me.p = me.to;
      else me.raf = requestAnimationFrame(tick);
    }
    draw(me, me.p);
  };
  me.onScroll = () => {
    const max = scroll.scrollHeight - scroll.clientHeight;
    me.to = max > 0 ? clamp01(scroll.scrollTop / max) : 0;
    say(me, me.to);
    if (!me.raf) me.raf = requestAnimationFrame(tick);
    if (me.to >= END && html.classList.contains('splash-run')) end('go');
  };
  me.onSize = () => { const p = me.to; layout(me); scroll.scrollTop = p * (scroll.scrollHeight - scroll.clientHeight); me.p = p; draw(me, p); };
  me.onKey = (e) => {
    if (MODS.has(e.key) || e.isComposing) return;
    e.stopImmediatePropagation();
    if (e.key === 'Tab') return;
    if (root.contains(document.activeElement) && document.activeElement.tagName === 'BUTTON' && (e.key === 'Enter' || e.key === ' ')) return;
    if (e.ctrlKey || e.metaKey || e.altKey || /^F\d{1,2}$/.test(e.key)) return;
    e.preventDefault();
    if (e.key === 'Escape') { end('skip'); return; }
    const H = scroll.clientHeight, by = { ArrowDown: 0.5, ' ': 0.9, PageDown: 0.9, Enter: 0.9, ArrowUp: -0.5, PageUp: -0.9 }[e.key];
    const smooth = reducedMotion() ? 'auto' : 'smooth';
    if (by) scroll.scrollBy({ top: by * H, behavior: smooth });
    else if (e.key === 'End') scroll.scrollTo({ top: scroll.scrollHeight, behavior: smooth });
    else if (e.key === 'Home') scroll.scrollTo({ top: 0, behavior: smooth });
  };
  me.onFocus = (e) => { if (!root.contains(e.target) && root.contains(e.relatedTarget)) end('skip'); };
  me.onVis = () => { if (document.hidden && !html.classList.contains('splash-run')) finish(); };
  addEventListener('keydown', me.onKey, true);
  addEventListener('resize', me.onSize);
  document.addEventListener('focusin', me.onFocus);
  document.addEventListener('visibilitychange', me.onVis);
  scroll.addEventListener('scroll', me.onScroll, { passive: true });
  layout(me);
  draw(me, 0);
  say(me, 0);

  const ok = await ready(me, imgs, num);
  if (cur !== me || me.ending) return;
  if (!ok || document.hidden) { finish(); return; }
  layout(me); // 그림 크기를 알았으니 다시 잰다
  draw(me, 0);
  hint.innerHTML = `${icon('arrow-down', { size: 20 })}<span>아래로 내려 보세요</span>`;
  scroll.classList.remove('wait');
  html.classList.add('splash-run');
  scroll.focus({ preventScroll: true });
}

document.documentElement.classList.add('splash-js');
// 앱 안의 브라우저(네이버·카카오톡 등)에서는 크롬으로 옮기는 팝업(inapp.js)만 보여 준다. 오프닝은 옮겨 간 곳에서 나온다.
if (inApp()) document.documentElement.classList.remove('splash-on');
else if (document.documentElement.classList.contains('splash-on')) playSplash();
const replay = document.getElementById('splashReplay');
if (replay) replay.addEventListener('click', () => playSplash());
