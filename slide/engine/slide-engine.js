/*! Slide Engine v1.3.0 | 수업 슬라이드 엔진 | MIT */
(function () {
'use strict';
if (window.SlideEngine) return;
var VERSION = '1.3.0', D = document, W = window;
var SRC = (D.currentScript && D.currentScript.src) || '';
var CDN = {
  katexCss: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.css',
  katexJs: 'https://cdn.jsdelivr.net/npm/katex@0.16.11/dist/katex.min.js',
  qr: 'https://cdn.jsdelivr.net/npm/qrcode-generator@1.4.4/qrcode.min.js',
  gf: 'https://fonts.googleapis.com/css2?display=swap&family=',
  /* 내 컴퓨터에 저장한 파일(file://)에서는 유튜브가 바로 재생되지 않아(오류 153) 이 작은 중계 페이지를 거친다 */
  yt: 'https://hirame-ki.github.io/slide/yt.html'
};
var FONTS = { rounded: 'Gowun+Dodum', cute: 'Jua', serif: 'Noto+Serif+KR:wght@700;900', heavy: 'Black+Han+Sans', ja: 'Noto+Sans+JP:wght@400;700', zh: 'Noto+Sans+SC:wght@400;700' };
/* 고치기 막대에서 고르는 글씨체: [이름, font-family, 구글 폰트 이름(없으면 엔진 기본 글꼴)] */
var FACES = [
  ['고딕', '"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif', ''],
  ['명조', '"Noto Serif KR","Nanum Myeongjo",Batang,serif', 'Noto+Serif+KR:wght@400;700;900'],
  ['바탕', '"Gowun Batang",Batang,serif', 'Gowun+Batang:wght@400;700'],
  ['둥근 고딕', '"Gowun Dodum","Malgun Gothic",sans-serif', 'Gowun+Dodum'],
  ['동글동글', 'Jua,"Malgun Gothic",sans-serif', 'Jua'],
  ['포스터', '"Do Hyeon","Malgun Gothic",sans-serif', 'Do+Hyeon'],
  ['굵은 제목', '"Black Han Sans","Malgun Gothic",sans-serif', 'Black+Han+Sans'],
  ['통통', '"Bagel Fat One","Malgun Gothic",sans-serif', 'Bagel+Fat+One'],
  ['손글씨', 'Gaegu,"Malgun Gothic",cursive', 'Gaegu:wght@400;700'],
  ['펜글씨', '"Nanum Pen Script","Malgun Gothic",cursive', 'Nanum+Pen+Script'],
  ['붓글씨', '"Nanum Brush Script","Malgun Gothic",cursive', 'Nanum+Brush+Script']
];
var WEIGHTS = [['가늘게', 300], ['보통', 500], ['굵게', 700], ['아주 굵게', 900]];
var VMAX = 16 * 1024 * 1024; /* 이보다 작은 영상은 저장할 때 파일 안에 담는다 */

/* 아이콘: "닫힌 도형|선" (24×24, 엔진 자체 제작) */
var C9 = 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18z';
var IC = {
  book: 'M12 6.5C10 5 7 4.5 3.5 4.5v13c3.5 0 6.5.5 8.5 2 2-1.5 5-2 8.5-2v-13C17 4.5 14 5 12 6.5z|M12 6.5v13',
  pencil: 'M4 20l1.2-4.8L16.5 3.9a1.9 1.9 0 0 1 2.7 0l.9.9a1.9 1.9 0 0 1 0 2.7L8.8 18.8 4 20z|M14.5 6l3.5 3.5',
  bulb: 'M12 3a6 6 0 0 0-3.8 10.6c.6.6.8 1.3.8 2.4h6c0-1.1.2-1.8.8-2.4A6 6 0 0 0 12 3z|M9.5 19h5M10.5 21.5h3',
  question: C9 + '|M9.6 9.4a2.5 2.5 0 1 1 3.6 2.3c-.8.5-1.2 1-1.2 1.9M12 16.8v.2',
  check: '|M5 12.5l4.5 4.5L19 7.5',
  x: '|M6 6l12 12M18 6L6 18',
  clock: C9 + '|M12 7.5V12l3 2',
  users: 'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7z|M2.5 20c0-3.3 2.9-6 6.5-6s6.5 2.7 6.5 6M15.5 4.3a3.5 3.5 0 0 1 0 6.4M17.5 14.4c2.3.9 4 3 4 5.6',
  user: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8z|M4 21c0-3.9 3.6-7 8-7s8 3.1 8 7',
  chat: 'M4 5h16v11.5H10L5.5 20v-3.5H4z|M8 9.5h8M8 12.5h5',
  globe: C9 + '|M3 12h18M12 3c2.4 2.5 3.6 5.5 3.6 9s-1.2 6.5-3.6 9c-2.4-2.5-3.6-5.5-3.6-9S9.6 5.5 12 3z',
  map: 'M9 4L3 6.5V20l6-2.5 6 2.5 6-2.5V4l-6 2.5L9 4z|M9 4v13.5M15 6.5V20',
  calendar: 'M4 5.5h16v15H4z|M4 10h16M8 3.5v4M16 3.5v4',
  star: 'M12 3l2.7 5.6 6.1.8-4.5 4.3 1.1 6.1L12 16.9l-5.4 2.9 1.1-6.1L3.2 9.4l6.1-.8z|',
  heart: 'M12 20s-7.5-4.6-7.5-10.2A4.3 4.3 0 0 1 12 7.2a4.3 4.3 0 0 1 7.5 2.6C19.5 15.4 12 20 12 20z|',
  flag: 'M5.5 4.5h12l-2.5 4 2.5 4h-12z|M5.5 21V4',
  target: C9 + '|M12 7.5a4.5 4.5 0 1 0 0 9 4.5 4.5 0 0 0 0-9zM12 11.9v.2',
  chart: '|M4 4v16h16M8.5 16v-4.5M12.5 16V8M16.5 16v-6.5',
  search: 'M11 4.5a6.5 6.5 0 1 0 0 13 6.5 6.5 0 0 0 0-13z|M16 16l4.5 4.5',
  camera: 'M3.5 8H7l1.5-2.5h7L17 8h3.5v11.5h-17z|M12 10.5a3 3 0 1 0 0 6 3 3 0 0 0 0-6z',
  music: 'M6.5 15.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5zM16.5 13.5a2.5 2.5 0 1 0 0 5 2.5 2.5 0 0 0 0-5z|M9 18V5.5l10-2V16',
  film: 'M3.5 4.5h17v15h-17z|M7.5 4.5v15M16.5 4.5v15M3.5 9.5h4M3.5 14.5h4M16.5 9.5h4M16.5 14.5h4',
  home: 'M5.5 10v10h13V10L12 4.5z|M3.5 11.5L12 4.5l8.5 7M10 20v-5.5h4V20',
  leaf: 'M5 19C5 10.5 10.5 5 20 5c0 9-5 14-13 14z|M5 19c2.5-4 5.5-6.5 9.5-8.5',
  sun: 'M12 8a4 4 0 1 0 0 8 4 4 0 0 0 0-8z|M12 2v2.5M12 19.5V22M2 12h2.5M19.5 12H22M4.9 4.9l1.8 1.8M17.3 17.3l1.8 1.8M4.9 19.1l1.8-1.8M17.3 6.7l1.8-1.8',
  cloud: 'M7 18.5a4.5 4.5 0 0 1-.6-9 6 6 0 0 1 11.5 1.3 3.9 3.9 0 0 1-.4 7.7z|',
  water: 'M12 3s6.5 6.6 6.5 11.2a6.5 6.5 0 0 1-13 0C5.5 9.6 12 3 12 3z|M9 14.5a3 3 0 0 0 3 3',
  fire: 'M12 3c.5 3.5 5.5 5.5 5.5 10.5a5.5 5.5 0 0 1-11 0c0-2 .8-3.5 2-4.5.2 1.5.8 2.3 1.8 2.6C9.8 8.5 10.5 5.5 12 3z|',
  school: 'M2.5 9L12 4.5 21.5 9 12 13.5z|M6.5 11.5V16c1.5 1.3 3.4 2 5.5 2s4-.7 5.5-2v-4.5M21.5 9v5.5',
  trophy: 'M8 4h8v5.5a4 4 0 0 1-8 0z|M8 5.5H4.5c0 3 1.2 4.5 3.5 5M16 5.5h3.5c0 3-1.2 4.5-3.5 5M12 13.5V17M8.5 20.5h7M9.5 17h5v3.5h-5z',
  puzzle: 'M4 8.5h4.2a2.3 2.3 0 1 1 3.6 0H16v4.2a2.3 2.3 0 1 0 0 3.6V20.5H4z|',
  key: 'M8 11.5a4 4 0 1 0 0 8 4 4 0 0 0 0-8z|M11 12.5l9-9M16.5 7L19 9.5M13.5 10l2 2',
  link: '|M10 14a4 4 0 0 0 5.7 0l3-3a4 4 0 0 0-5.7-5.7l-1 1M14 10a4 4 0 0 0-5.7 0l-3 3a4 4 0 0 0 5.7 5.7l1-1',
  list: '|M9 6h11M9 12h11M9 18h11M4.5 6h.1M4.5 12h.1M4.5 18h.1',
  'arrow-right': '|M4 12h16M13 5l7 7-7 7',
  quote: 'M4.5 17.5V14c0-3.5 1.5-6 4.5-7.5V9c-1.2.8-1.8 2-1.8 3.5h2.3v5zM13.5 17.5V14c0-3.5 1.5-6 4.5-7.5V9c-1.2.8-1.8 2-1.8 3.5h2.3v5z|',
  info: C9 + '|M12 11v5.5M12 7.4v.2',
  alert: 'M12 4l9.5 16h-19z|M12 10v4.5M12 17.2v.2',
  gift: 'M3.5 8.5h17v4h-17zM5 12.5h14v8H5z|M12 8.5v12M12 8.5C10.5 5.5 7 5 7 7s2 1.5 5 1.5zM12 8.5C13.5 5.5 17 5 17 7s-2 1.5-5 1.5z',
  scale: 'M2.5 13.5L5 7.5l2.5 6a2.5 2.5 0 0 1-5 0zM16.5 13.5l2.5-6 2.5 6a2.5 2.5 0 0 1-5 0z|M12 4.5V20M7.5 20h9M5 7.5h14',
  image: 'M4 5.5h16v13H4z|M4 15.5l4.5-4.5 4 4 2.5-2.5 5 5M15 9.2v.2',
  grid: 'M4.5 4.5h6v6h-6zM13.5 4.5h6v6h-6zM4.5 13.5h6v6h-6zM13.5 13.5h6v6h-6z|',
  expand: '|M4.5 9.5v-5h5M19.5 9.5v-5h-5M4.5 14.5v5h5M19.5 14.5v5h-5',
  left: '|M14.5 5.5L8 12l6.5 6.5',
  right: '|M9.5 5.5L16 12l-6.5 6.5',
  note: 'M5 4.5h14v15H5z|M8.5 9h7M8.5 12.5h7M8.5 16h4',
  type: '|M5 7.5V5h14v2.5M12 5v14M9 19h6',
  screen: 'M3.5 5h17v11h-17z|M8.5 20h7M12 16v4',
  undo: '|M8.5 5l-4 4 4 4M5 9h9a5.5 5.5 0 0 1 0 11h-3',
  redo: '|M15.5 5l4 4-4 4M19 9h-9a5.5 5.5 0 0 0 0 11h3',
  trash: '|M4.5 7h15M9.5 7V4.5h5V7M6.5 7l.8 12.5h9.4L17.5 7M10.3 10.8v5.2M13.7 10.8v5.2',
  play: 'M8.5 5.5v13l10.5-6.5z|'
};
function svg(name) {
  var p = (IC[name] || IC.info).split('|');
  return '<svg viewBox="0 0 24 24" aria-hidden="true" data-se>' + (p[0] ? '<path class="f" d="' + p[0] + '"/><path pathLength="1" d="' + p[0] + '"/>' : '') + (p[1] ? '<path pathLength="1" d="' + p[1] + '"/>' : '') + '</svg>';
}

/* 도우미 */
function $(s, r) { return (r || D).querySelector(s); }
function $$(s, r) { return Array.prototype.slice.call((r || D).querySelectorAll(s)); }
function h(tag, a) {
  var e = D.createElement(tag), i, n, v, k;
  e.setAttribute('data-se', '');
  for (n in a || {}) {
    v = a[n];
    if (v == null || v === false) continue;
    if (n === 'class') e.className = v;
    else if (n === 'text') e.textContent = v;
    else if (n === 'html') e.innerHTML = v;
    else if (n.slice(0, 2) === 'on') e.addEventListener(n.slice(2), v);
    else e.setAttribute(n, v === true ? '' : v);
  }
  for (i = 2; i < arguments.length; i++) {
    k = arguments[i];
    (Array.isArray(k) ? k : [k]).forEach(function (c) { if (c != null) e.append(c); });
  }
  return e;
}
function setA(e, n, v) {
  if (!e.hasAttribute(n)) e.setAttribute('data-se-a', ((e.getAttribute('data-se-a') || '') + ' ' + n).trim());
  e.setAttribute(n, v);
}
function esc(s) { return String(s).replace(/[&<>"]/g, function (c) { return { '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]; }); }
function load(src, css) {
  return new Promise(function (ok, no) {
    var e = css ? h('link', { rel: 'stylesheet', href: src }) : h('script', { src: src });
    e.onload = ok; e.onerror = no; D.head.append(e);
  });
}
function store(k, v) {
  if (W.location.protocol === 'about:') return null;
  try { if (v === undefined) return W.sessionStorage.getItem(k); W.sessionStorage.setItem(k, v); } catch (e) { return null; }
}
function btn(label, fn, cls) { return h('button', { type: 'button', class: 'se-btn ' + (cls || ''), text: label, onclick: fn }); }
function uibtn(label, fn, cls) { return h('button', { type: 'button', class: 'se-ui-btn ' + (cls || ''), text: label, onclick: fn }); }

function start() {
  var deck = $('main.deck') || $('.deck');
  if (!deck) return;
  var html = D.documentElement;
  var slides = $$('section.slide', deck).filter(function (s) { return !s.classList.contains('handout'); });
  var N = slides.length;
  if (!N) return;
  var mq = W.matchMedia ? W.matchMedia('(prefers-reduced-motion: reduce)') : { matches: false };
  /* 기기의 애니메이션 효과가 꺼져 있으면 멈춘 채로 보여 주되, M을 누르면 움직인다 (이 브라우저에 기억한다) */
  var force = false;
  try { force = mq.matches && W.localStorage.getItem('se:motion') === '1'; } catch (e) {}
  if (force) deck.classList.add('se-mf');
  function reduce() { return (mq.matches && !force) || deck.getAttribute('data-motion') === 'none'; }
  var fa = deck.getAttribute('data-features');
  var F = {};
  (fa == null ? 'stagger draw pen spotlight zoom edit overview help presenter progress' : fa).split(/\s+/).forEach(function (f) { if (f) { F[f] = 1; deck.classList.add('se-f-' + f); } });
  function has(f) { return !!F[f]; }
  var W0 = deck.getAttribute('data-ratio') === '4:3' ? 1440 : 1920;
  var K = { slow: 1.4, fast: 0.7 }[deck.getAttribute('data-speed')] || 1;
  var cur = -1, trT = 0, top = null, editing = false, dirty = false;
  var pen = { on: false, color: '', w: 6 };
  var ui = {};
  /* 테마 팩: data-theme이 있으면 테마 CSS가 색·글꼴·장식·모션을 정한다 */
  var theme = deck.getAttribute('data-theme');
  var T = { title: '', tr: '', pt: '', cel: false };
  function tv(n) { return W.getComputedStyle(deck).getPropertyValue(n).trim().replace(/^["']|["']$/g, ''); }
  if (theme) { deck.removeAttribute('data-deco'); deck.classList.add('se-themed'); }
  if (deck.getAttribute('data-motion') !== 'none') deck.classList.add('se-m');

  /* ── 화면 맞춤 ── */
  function fit() {
    var r = deck.getBoundingClientRect();
    var top = editing && ui.editbar ? ui.editbar.offsetHeight + 28 : 0; /* 고치는 중에는 막대 아래로 장을 내린다 */
    var s = Math.min(r.width / W0, (r.height - top) / 1080) || 1;
    deck.style.setProperty('--se-scale', s.toFixed(5));
    deck.style.setProperty('--se-top', (top / 2) + 'px');
  }
  /* 내용이 적은 장: 글과 상자를 함께 키워 빈자리를 줄인다. 제목만큼 커지거나 작은 제목의 줄이 바뀌면 키우지 않는다. 카드는 제목 높이도 맞춘다 */
  var ROOMY = '.goals,.agenda,.points,.cards,.cols,.steps,.timeline,.activity,.stats,.quiz,table,blockquote,pre.code,.picker,.chart:not([data-type="column"],[data-type="line"],[data-type="combo"],[data-type="pie"])';
  function roomy(s) {
    var bs = Array.prototype.filter.call(s.children, function (c) { return c.matches(ROOMY); }), b = bs[0];
    splitFit(s); vocabFit(s); bigFit(s);
    bs.forEach(function (x) { ['--se-grow', '--se-pz', '--se-hs', '--se-hh', '--se-ph', '--se-num', '--se-oh'].forEach(function (p) { x.style.removeProperty(p); }); });
    if (!b) return;
    var num = function (v) { return parseFloat(v) || 0; };
    /* 아주 큰 글자(xl): 칸의 소제목은 테마가 px로 정해 두어 설명 글만 커진다. 소제목의 글자도 키워 설명 글보다 크게 둔다 */
    if (deck.getAttribute('data-size') === 'xl') bs.forEach(function (x) {
      var a = !x.classList.contains('bilingual') && $('h3', x), p = a && $('p,ul,ol', x), h, f;
      if (!p) return;
      h = num(W.getComputedStyle(a).fontSize); f = Math.round(Math.min(h * 1.5, num(W.getComputedStyle(p).fontSize) * 1.14));
      if (f > h) x.style.setProperty('--se-hs', f + 'px');
    });
    var cs = W.getComputedStyle(b), w = b.offsetWidth, hr = b.offsetHeight, g = 1, best = 1;
    /* 테마가 칸에 최소 높이를 주거나 남는 자리를 채우게 했으면, 내용만의 높이로 잰다 */
    var quiz = b.classList.contains('quiz'), fill = num(cs.flexGrow) > 0 || /px|%/.test(cs.flexBasis);
    var nat = function () { if (quiz) return b.offsetHeight; b.classList.add('se-ms'); var x = b.offsetHeight; b.classList.remove('se-ms'); return x; }, h = nat();
    var all = $$('h3,li,p,td,th,.q,.label,.se-bl', b), hs = $$('.card>h3', b), ps = $$('.card>p:last-child', b), hd = $('h2', s);
    var sum = function (a) { return a.reduce(function (n, e) { return n + e.offsetHeight; }, 0); }, top = function (a) { return a.reduce(function (n, e) { return Math.max(n, e.offsetHeight); }, 0); };
    var room = hr + (s.classList.contains('layout-exit') ? s.clientHeight - num(W.getComputedStyle(s).paddingBottom) - b.offsetTop - hr - 110 : num(cs.marginTop) + num(cs.marginBottom));
    var big = all.reduce(function (n, e) { return Math.max(n, num(W.getComputedStyle(e).fontSize)); }, 1), cap = (hd && hd.parentNode === s ? num(W.getComputedStyle(hd).fontSize) : 64) * 0.86 / big;
    var quote = s.classList.contains('layout-quote'), over = b.scrollWidth - b.clientWidth, wrapOk = h < room * 0.5, max = quote ? 1.6 : quiz ? 1.3 : 1.45;
    if (quote) { room = s.clientHeight * 0.74; cap = 96 / big; }
    /* 확인 문제: 정답을 누른 뒤의 높이(해설까지)를 재서 그 자리를 남기고, 나머지를 질문과 보기가 쓴다. 제목보다 질문이 커도 된다 */
    var free = quiz && bs.length === 1 && s.classList.contains('layout-exit') ? s.clientHeight - num(W.getComputedStyle(s).paddingBottom) - b.offsetTop : 0;
    var doneH = function () { var x, p = b.__peek && !b.classList.contains('is-done'); if (p) b.__peek(true); x = b.offsetHeight; if (p) b.__peek(false); return x; };
    var fits = function (k) { return free ? b.offsetHeight * k <= free * 0.8 && doneH() * k <= free : nat() * k <= room * (wrapOk ? 0.66 : 0.74) && (fill || b.offsetHeight * k <= room * 0.96); };
    if (quiz) cap = max;
    if (bs.length === 1 && w && h < (free ? free * 0.8 : room * 0.68)) {
      var t0 = sum(all), t1 = sum(hs = $$('h3,.q', b)), side = b.matches('.cards,.cols,.steps,.timeline');   /* 나란한 칸은 가장 긴 칸의 높이가 그대로면 된다 */
      if (free) b.style.flex = 'none';   /* 확인 문제는 남는 폭을 채우는 칸이라, 재는 동안만 폭을 정할 수 있게 한다 */
      for (g = max; g > 1.01 && best === 1; g = +(g - 0.05).toFixed(2)) {
        if (g > cap) continue;
        b.style.width = (w / g) + 'px';
        if (fits(g) && (wrapOk || free ? sum(hs) <= t1 + 4 : sum(all) <= t0 + 4 || (side && sum(hs) <= t1 + 4 && nat() <= h + 2)) && b.scrollWidth - b.clientWidth <= over + 2) best = g;
      }
      b.style.width = (w / best) + 'px';
    }
    /* 칸 안의 작은 설명 글: 자리가 남으면 이것만 조금 더 키운다. 칸의 제목보다는 작게, 자리가 넉넉하지 않으면 줄 수가 늘지 않는 만큼만 */
    var pt = bs.length === 1 && !b.classList.contains('bilingual') ? $$('.card>p,.col>p,.col>ul,.col>ol,.steps>li>p,.timeline>li>p', s) : [], h3 = $('h3', b);
    if (pt.length && h3) {
      var lines = function () { return pt.reduce(function (n, e) { return n + Math.round(e.offsetHeight / (num(W.getComputedStyle(e).lineHeight) || 1e4)); }, 0); }, l0 = lines(), x;
      g = Math.min(1.25, num(W.getComputedStyle(h3).fontSize) * 0.9 / pt.reduce(function (n, e) { return Math.max(n, num(W.getComputedStyle(e).fontSize)); }, 1));
      for (g = Math.floor(g * 20) / 20; g > 1.04; g = +(g - 0.05).toFixed(2)) {
        b.style.setProperty('--se-pz', g); x = nat() * best;
        if ((x <= room * 0.62 || (x <= room * 0.86 && lines() <= l0)) && (fill || b.offsetHeight * best <= room * 0.96) && b.scrollWidth - b.clientWidth <= over + 2) break;
      }
      if (g <= 1.04) b.style.removeProperty('--se-pz');
    }
    hs = $$('.card>h3', b);
    if (hs.length > 1) { b.style.setProperty('--se-hh', top(hs) + 'px'); if (ps.length > 1) b.style.setProperty('--se-ph', top(ps) + 'px'); }
    var os = free ? $$('.opts>li,.se-ox', b) : [], left = free ? Math.min(free * 0.8 - b.offsetHeight * best, free - doneH() * best) / best : 0;
    if (os.length && left > 8) b.style.setProperty('--se-oh', Math.floor(Math.min(os.length > 1 ? 28 : 90, left / os.length)) + 'px');   /* 그래도 남으면 보기 칸을 높인다 */
    b.style.removeProperty('width'); b.style.removeProperty('flex');
    for (; best > 1; best = +(best - 0.1).toFixed(2)) { b.style.setProperty('--se-grow', best); if (s.scrollHeight <= s.clientHeight + 2) break; b.style.removeProperty('--se-pz'); }
    if (best <= 1) b.style.removeProperty('--se-grow');
    if (s.scrollHeight > s.clientHeight + 2) b.style.removeProperty('--se-pz');
    if (b.classList.contains('stats')) numFit(b);
  }
  /* 사진 옆 글: 글이 적으면 글 덩어리를 키운다. 제목이 이미 커서 덩어리가 덜 큰 디자인은 글만 더 키운다(합쳐서 1.4배까지, 제목보다는 뚜렷이 작게) */
  function splitFit(s) {
    var t = s.classList.contains('layout-split') && Array.prototype.filter.call(s.children, function (c) { return c.classList.contains('text'); })[0], w, g, hd, l0, over, p, z;
    if (!t) return;
    t.style.removeProperty('--se-grow'); t.style.removeProperty('--se-pz');
    w = t.offsetWidth; hd = $('h2', t); l0 = hd ? hd.offsetHeight : 0; over = t.scrollWidth - t.clientWidth;
    t.classList.add('se-ms');
    var line = hd ? parseFloat(W.getComputedStyle(hd).lineHeight) || l0 : 0, cap = hd ? 86 / parseFloat(W.getComputedStyle(hd).fontSize) : 1.3;
    for (g = 1.4; g > 1.01; g = +(g - 0.05).toFixed(2)) {
      if (g > cap) continue;
      t.style.width = (w / g) + 'px';
      if (t.offsetHeight * g <= s.clientHeight * 0.6 && (!hd || hd.offsetHeight <= Math.max(l0, line * 2) + 4) && t.scrollWidth - t.clientWidth <= over + 2) break;
    }
    if (g <= 1.01) { g = 1; t.style.width = w + 'px'; }
    p = hd && Array.prototype.filter.call(t.children, function (c) { return c.matches('p,ul,ol'); })[0];
    if (p) {
      var pf = parseFloat(W.getComputedStyle(p).fontSize), hf = parseFloat(W.getComputedStyle(hd).fontSize), lim = Math.max(hf * 0.62, Math.min(hf * 0.8, 46 / g));
      for (z = Math.floor(28 / g) / 20; z > 1.04; z = +(z - 0.05).toFixed(2)) {
        if (pf * z > lim) continue;
        t.style.setProperty('--se-pz', z);
        if (t.offsetHeight * g <= s.clientHeight * 0.6 && t.scrollWidth - t.clientWidth <= over + 2) break;
      }
      if (z <= 1.04) t.style.removeProperty('--se-pz');
    }
    t.style.removeProperty('width'); t.classList.remove('se-ms');
    if (g > 1) t.style.setProperty('--se-grow', g);
  }
  /* 낱말 장: 낱말이 적으면 낱말마다 같은 비율로 키운다 */
  function vocabFit(s) {
    var v = s.classList.contains('layout-vocab') ? $$('.vocab', s).filter(function (e) { return e.parentNode === s; }) : [], g, a, z;
    if (!v.length) return;
    v.forEach(function (e) { e.style.removeProperty('--se-grow'); });
    a = v[0]; z = v[v.length - 1];
    var span = function () { var r = a.getBoundingClientRect(), q = z.getBoundingClientRect(), k = s.getBoundingClientRect().height / s.offsetHeight || 1; return (q.bottom - r.top) / k; };
    var room = s.clientHeight - parseFloat(W.getComputedStyle(s).paddingBottom) - (a.getBoundingClientRect().top - s.getBoundingClientRect().top) / (s.getBoundingClientRect().height / s.offsetHeight || 1);
    if (W.getComputedStyle(s).justifyContent === 'center') { var hd = $('h2', s); room = s.clientHeight - parseFloat(W.getComputedStyle(s).paddingTop) - parseFloat(W.getComputedStyle(s).paddingBottom) - (hd && hd.parentNode === s ? hd.offsetHeight + parseFloat(W.getComputedStyle(hd).marginBottom) : 0); }
    for (g = 1.35; g > 1.01; g = +(g - 0.05).toFixed(2)) {
      v.forEach(function (e) { e.style.setProperty('--se-grow', g); });
      if (span() <= room * 0.9 && s.scrollHeight <= s.clientHeight + 2 && v.every(function (e) { return e.scrollWidth <= e.clientWidth + 2; })) return;
    }
    v.forEach(function (e) { e.style.removeProperty('--se-grow'); });
  }
  /* ── 제목의 줄 나누기: 한국어는 꾸미는 말이나 이어지는 말 뒤에서 줄이 바뀌면 읽다가 끊긴다. 줄 길이의 균형과 뜻 단위를 함께 본다 ── */
  var AFTER = [   /* [앞말의 끝, 뒷말의 처음, 어색한 정도] 위에서부터 처음 맞는 것 */
    [/^(수|줄|리|것|적|데|바|뻔|척|듯)[은는이가을를도]?$/, /^(있|없|같|알|모르|몰|하|한|할)/, 0.9],
    [/고$/, /^(싶|있|없|나서|나면|나니|말았|한다|하는|했)/, 0.9],
    [/지$/, /^(않|못|말|마)/, 0.9],
    [/[아어여해려워져겨켜쳐춰내가나와봐서]$/, /^(있[는다고어으던을습나]|보[자면고는세았아기니렴며여]|봅|볼|본다|봐|봤|주[는고면세었어자기며]|줍|준다|줄|줘|줬|버[리린릴렸려]|놓|두[는고었어자기]|둔다|내[는고면었어자]|낸다|낼|가[는고면며]|간다|갈|오[는고면]|온다|올까|왔|지[는고면]|진다|질까|졌)/, 0.9],
    [/게$/, /^(되|된|될|됩|됐|돼|하[는고면며자세여]|한다|할까|합니|했|만드|만든|만들)/, 0.9],
    [/[이가]$/, /^(되|된|될|됩|됐|돼|아니|아닌|아닐)/, 0.9],
    [/./, /^(수|줄|리|것|거|적|데|바|뻔|척|듯|만큼|대로|뿐|때|때문|뒤|후|전|중|번째?|개|명|가지|곳|점|쪽|만)(은|는|이|가|을|를|에|에는|에서|도|만|의|까지|부터|마다|으로|로|처럼|이다|일까|인가|입니다|인가요|일까요|예요|이에요)?[?.!,]*$/, 0.8],
    [/^(한|두|세|네|몇|첫|이|그|저|각|매|온|새|헌|맨|옛|여러|모든|어떤|무슨|어느|다른|아무|약|총|제?\d[\d,.]*)$/, /./, 0.8],
    [/^(가장|더|덜|매우|아주|너무|꼭|잘|못|안|다시|또|늘|자주|제일)$/, /./, 0.45],
    [/^(왜|언제|어떻게|어디서|얼마나)$/, /./, 0.15],
    [/^(가로|세로|도로|피로|통로|경로|회로|진로|서로|새로|바로|따로|스스로|지도|온도|속도|정도|각도|제도|태도|바다|어머니|할머니|주머니|광고|사고|창고|순서|질서|독서|종이|아이|나이|차이|놀이|어린이|같이|많이|깊이|높이|길이|국가|작가|평가|물가|학교|결과|효과|사과|마을|가을|노을|겨울)$/, /./, 0.35],
    [/(하|되|있|없|않|싶|려|만드|바꾸|이루|흐르|움직이|느끼|나타나|생기|지키|이기|모르|시키|만나|나누|[어아려와러]지|바라보|주|나가|오르|내리|[아어라려와러]가|[나어아]오|일어나)는$|^(가|오|보|사|쓰|자|부|크|뛰|서|타|뜨|녹|돌|끓|받|먹|읽|찾|담|남|아|듣|묻|걷|돕|짓|웃|울|살|믿|잃|잊|얻|잇|짚|쉬|키우|배우|비추|숨쉬)는$/, /./, 0.4],
    [/(많|적|작|좋|높|낮|넓|좁|깊|얕|짧|굵|얇|같|밝|맑|붉|검|굳|젊|늙|옳|싫|얻|받|읽|먹|찾|담|숨|죽|잡|앉|놓|넣|믿|잊|잃|않|묶|섞|겪|남|닮|낡|곧|굽|싶)은$/, /./, 0.4],
    [/의$/, /./, 0.5],
    [/[와과]$|^(그리고|또는|및)$/, /./, 0.3],
    [/(면|면서|며|고|지만|[는은인]데도?|[아어여해]도|도록|려고|거나|든지|수록|다가|듯이|므로|니까|더니|으니|[아어여해라]서|때|때마다|동안|이후|이전|때문에|대신|위해|통해|따라|대해)$/, /./, -0.1],
    [/[은는]$/, /./, -0.05],
    [/(에|에서|에게|으로|로|부터|까지|보다|처럼|마다|만큼|대로|조차|밖에|라도|한테|께)$/, /./, 0.12],
    [/[을를]$/, /./, 0.18],
    [/[도만]$/, /./, 0.15],
    [/[이가]$/, /./, 0.28],
    [/(다|요|까|죠|자|네)$/, /./, 0.1]
  ];
  function seam(a, b) {
    var t = a.replace(/[’”'"」』>)\]]+$/, ''), i, r;
    b = b.replace(/^[‘“'"「『<(\[]+/, '');
    if (/[.?!…。]$/.test(t)) return -0.3;
    if (/[,，:;·]$/.test(t)) return /(면|고|서|데|만|도|니|며|때),$/.test(t) ? -0.3 : -0.1;
    if (/^(a|an|the|of|to|in|on|at|for|my|your|our|is|are|and|or|with|by|from)$/i.test(t)) return 0.4;
    for (i = 0; i < AFTER.length; i++) { r = AFTER[i]; if (r[0].test(t) && r[1].test(b)) return r[2]; }
    if (!/[가-힣]$/.test(t)) return 0.15;
    i = (t.charCodeAt(t.length - 1) - 44032) % 28;   /* ㄴ·ㄹ 받침으로 끝나면 대개 꾸미는 말이다 (특정한, 달라질) */
    return i === 4 || i === 8 ? 0.5 : 0.35;
  }
  /* 낱말 자리(l, r)를 L줄로 나누는 가장 좋은 방법: 줄 길이가 고르고, 어색한 자리에서 끊지 않게 */
  function cutBest(g, L, lim) {
    var n = g.w.length, best = null;
    (function go(i, k, cuts, ws, c) {
      var j, w, m;
      if (k === 1) {
        w = g.r[n - 1] - g.l[i]; if (w > lim) return;
        ws = ws.concat(w); m = Math.max.apply(null, ws);
        c = ws.reduce(function (t, x) { return t + Math.pow(1 - x / m, 2); }, c);
        if (!best || c < best.c) best = { c: c, cuts: cuts, m: m };
        return;
      }
      for (j = i; j <= n - k; j++) { w = g.r[j] - g.l[i]; if (w > lim) break; go(j + 1, k - 1, cuts.concat(j), ws.concat(w), c + seam(g.w[j], g.w[j + 1]) + (g.x[j] || 0)); }
    })(0, L, [], [], 0);
    return best;
  }
  /* 제목의 낱말들: 글, 시작한 자리(n, a), 끝난 자리(m, b) */
  function wordsOf(e) {
    var tw = D.createTreeWalker(e, NodeFilter.SHOW_TEXT), ws = [], cur = null, n, m, re;
    while ((n = tw.nextNode())) {
      if (n.parentNode.closest('rt,rp')) continue;
      for (re = /[ \t\r\n]+|[^ \t\r\n]+/g; (m = re.exec(n.nodeValue));) {
        if (/^[ \t\r\n]/.test(m[0])) { cur = null; continue; }
        if (!cur) ws.push(cur = { t: '', n: n, a: m.index });
        cur.t += m[0]; cur.m = n; cur.b = m.index + m[0].length;
      }
    }
    return ws;
  }
  function wordBox(w, all) { var r = D.createRange(); r.setStart(w.n, w.a); r.setEnd(w.m, w.b); return all ? r.getBoundingClientRect() : r.getClientRects()[0] || r.getBoundingClientRect(); }
  /* 한 줄로 펴서 낱말마다 자리를 잰다. 단위는 그 글 상자 안의 px */
  function spread(e, ws) {
    var was = e.getAttribute('style'), bs, k, x0, open = 0;
    e.style.cssText += ';white-space:nowrap!important';
    bs = ws.map(function (w) { return wordBox(w, true); }); k = e.offsetWidth / (e.getBoundingClientRect().width || 1); x0 = bs[0].left;
    if (was) e.setAttribute('style', was); else e.removeAttribute('style');
    return {
      w: ws.map(function (w) { return w.t; }), l: bs.map(function (r) { return (r.left - x0) * k; }), r: bs.map(function (r) { return (r.right - x0) * k; }),
      x: ws.map(function (w, i) {   /* 짧은 강조 안과 따옴표 안에서는 되도록 나누지 않는다 */
        var p = ws[i + 1] && w.m.parentNode.closest('.se-nw');
        open = Math.max(0, open + (w.t.match(/[‘“「『《(]|^['"]/g) || []).length - (w.t.match(/[’”」』》)]|.['"]/g) || []).length);
        return (p && p.contains(ws[i + 1].n) ? 2 : 0) + (open > 0 ? 0.4 : 0);
      })
    };
  }
  /* 고른 낱말 앞에 줄바꿈을 넣는다 (강조나 글자 효과로 감싼 낱말이면 감싼 것의 앞에). 저장할 때는 빠진다 */
  function cutAt(e, ws, cuts) {
    cuts.slice().reverse().forEach(function (j) {
      var w = ws[j + 1], n = w.a ? w.n.splitText(w.a) : w.n, br = h('br');
      br.setAttribute('data-se', 'br');
      while (n.parentNode !== e && n.parentNode.firstChild === n) n = n.parentNode;
      n.before(br);
    });
  }
  function uncut(r) {
    $$('br[data-se="br"]', r).forEach(function (b) { var p = b.parentNode; b.remove(); p.normalize(); });
    $$('[style*="--se-tsz"]', r).forEach(function (e) { e.style.removeProperty('--se-tsz'); });
  }
  function cutOk(e) { return !e.closest('.quiz,.se-ui') && !$('br,.blank,.ico,img,svg', e); }
  /* 두 줄이 넘는 제목·질문·문장: 줄 수는 그대로 두고 나누는 자리만 바꾼다. 표지·구역·질문은 글자를 조금(14%까지) 줄이면 훨씬 자연스러울 때 줄인다 */
  function phrase(e) {
    if (!cutOk(e)) return;
    var ws = wordsOf(e), cs, y, L = 1, now = [], g, b, c, lim, h0, w0;
    if (ws.length < 3 || ws.length > 30 || !e.clientWidth) return;
    ws.forEach(function (w, i) { var r = wordBox(w); if (i && r.top > y.top + y.height / 2) { L++; now.push(i - 1); } y = r; });
    if (L < 2 || L > 4) return;
    cs = W.getComputedStyle(e);
    lim = (e.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight)) * 0.985; g = spread(e, ws); h0 = e.offsetHeight; w0 = Math.max(e.scrollWidth, e.clientWidth);
    now.concat(ws.length - 1).reduce(function (i, j) { lim = Math.max(lim, g.r[j] - g.l[i]); return j + 1; }, 0);   /* 지금 줄은 들어가 있으니 그 폭까지는 된다 */
    b = cutBest(g, L, lim); c = e.matches('.layout-cover h1,.layout-section h2,.layout-question .q') && cutBest(g, L, lim / 0.86);
    if (c && c.m > lim && (!b || c.c < b.c - 0.15)) { b = c; e.style.setProperty('--se-tsz', Math.floor(parseFloat(cs.fontSize) * lim / c.m) + 'px'); }
    else if (!b || b.cuts.join() === now.join()) return;
    cutAt(e, ws, b.cuts);
    if (e.offsetHeight > h0 + 2 || e.scrollWidth > w0 + 2) { uncut(e); e.style.removeProperty('--se-tsz'); }
  }
  /* 한 문장 장: 한 줄에 드는 짧은 문장은 화면 폭의 3분의 2까지 키운다(1.5배까지). 한 줄이 그만큼 길면 두 줄로 나누어 키운다(1.3배까지) */
  function bigFit(s) {
    var e = s.classList.contains('layout-statement') && $('.big', s), num = parseFloat, cs, was, w, h1, lh, px, max, z, k, ws, b;
    if (!e) return;
    s.style.removeProperty('--se-grow');
    cs = W.getComputedStyle(e); lh = num(cs.lineHeight) || 1e4; px = num(cs.paddingLeft) + num(cs.paddingRight); was = e.getAttribute('style');
    e.style.cssText += ';width:max-content!important;max-width:none!important;flex:none;align-self:flex-start!important';
    w = e.offsetWidth; h1 = e.offsetHeight;
    if (was) e.setAttribute('style', was); else e.removeAttribute('style');
    max = s.clientWidth * 0.66; z = Math.min($('br[data-se]', e) ? 1.3 : 1.5, Math.floor(max / w * 20) / 20);
    if (z < 1.2 && !editing && cutOk(e) && (ws = wordsOf(e)).length > 2 && (b = cutBest(spread(e, ws), 2, 1e4))) {
      k = Math.min(1.3, Math.floor(max / (b.m + px) * 20) / 20);
      if (k > 1.09 && k > z + 0.14) {
        cutAt(e, ws, b.cuts);
        for (; k > 1.04; k = +(k - 0.05).toFixed(2)) { s.style.setProperty('--se-grow', k); if (Math.round((e.offsetHeight - h1) / lh) < 2) break; }
        if (k > 1.04) z = k; else uncut(e);
      }
    }
    for (; z > 1.04; z = +(z - 0.05).toFixed(2)) {
      s.style.setProperty('--se-grow', z);
      if (s.scrollHeight <= s.clientHeight + 2) return;
    }
    s.style.removeProperty('--se-grow');
  }
  /* 큰 숫자가 제 칸보다 길면(30,000원처럼) 그 장의 숫자를 같은 비율로 함께 줄인다 */
  function numFit(b) {
    var r = 1;
    $$('.stat', b).forEach(function (st) {
      var e = st.firstElementChild, cs = W.getComputedStyle(st), room = st.clientWidth - parseFloat(cs.paddingLeft) - parseFloat(cs.paddingRight), w, fin, now;
      if (!e || e.classList.contains('label') || room < 20) return;
      if (e.hasAttribute('data-to')) finOf(e);
      w = e.style.width; fin = e.__fin; now = e.textContent;
      if (fin != null && now !== fin) e.textContent = fin;   /* 올라가는 중이면 다 올라간 값으로 잰다 */
      e.style.width = 'max-content'; r = Math.max(r, e.offsetWidth / room); e.style.width = w;
      if (fin != null && now !== fin) e.textContent = now;
    });
    if (r > 1) b.style.setProperty('--se-num', (Math.floor(98 / r) / 100).toFixed(2));
  }
  /* 가로 막대: 가장 긴 값 글자의 자리를 먼저 빼고 남은 폭을 값의 비율대로 쓴다. 안 그러면 가장 긴 막대만 눌려 짧아진다 */
  function barFit(c) {
    var w = $$('.se-bv', c).reduce(function (n, v) { return Math.max(n, v.offsetWidth); }, 0);
    if (w) c.style.setProperty('--se-bvw', (w + 21) + 'px');
  }
  /* 벤 다이어그램: 글이 적으면 세 칸을 같은 배율로 키운다 (줄이 더 꺾이지 않고 원 안에 남는 데까지) */
  function vennFit(v) {
    var ks = Array.prototype.filter.call(v.children, function (k) { return !k.hasAttribute('data-se'); }), H = v.clientHeight, g;
    v.style.removeProperty('--se-vg');
    var h0 = ks.map(function (k) { return k.offsetHeight; });
    for (g = 1.4; g > 1.01 && H; g = +(g - 0.05).toFixed(2)) {
      v.style.setProperty('--se-vg', g);
      if (ks.every(function (k, i) { return k.offsetHeight <= h0[i] + 2 && k.offsetHeight * g <= H * 0.6 && k.scrollWidth <= k.clientWidth + 1; })) return;
    }
    v.style.removeProperty('--se-vg');
  }
  /* 재는 동안만 움직임을 다 끝난 모습으로 돌려 둔다. 아래에서 올라오는 중인 요소까지 재면 장 전체가 작아진다 */
  function still(fn) {
    var held = [];
    try {
      (deck.getAnimations ? deck.getAnimations({ subtree: true }) : []).forEach(function (a) {
        var t = a.effect && a.effect.getComputedTiming(), now = a.currentTime;
        if (!t || now == null) return;
        held.push([a, now]);
        a.currentTime = isFinite(t.endTime) ? t.endTime : t.delay;
      });
    } catch (e) {}
    try { fn(); } finally { held.forEach(function (x) { try { x[0].currentTime = x[1]; } catch (e) {} }); }
  }
  function fitAll(list) { still(function () { fitEach(list || slides); }); }   /* list: 달라진 장만 */
  function fitEach(list) {
    var low = deck.getAttribute('data-size') === 'xl' ? 0.7 : 0.8;   /* 아주 큰 글자는 조금 더 줄여도 잘 읽힌다 */
    list.forEach(function (s) {
      if (!editing) uncut(s);
      if (s.classList.contains('layout-fullbleed')) return;
      s.style.removeProperty('--se-fit');
      $$('.chart', s).forEach(barFit);
      $$('.venn', s).forEach(vennFit);
      roomy(s);
      var f = 1, qz = $$('.quiz', s).filter(function (q) { return q.__peek && !q.classList.contains('is-done'); });
      qz.forEach(function (q) { q.__peek(true); });   /* 해설이 나온 모습이 들어가는 크기로 */
      while (f > low && s.scrollHeight > s.clientHeight + 2) { f = +(f - 0.05).toFixed(2); s.style.setProperty('--se-fit', f); }
      qz.forEach(function (q) { q.__peek(false); });
    });
    if (!editing) list.forEach(function (s) { $$('h1,h2,.big,.q,blockquote p', s).forEach(phrase); });
  }

  /* ── 준비 ── */
  function split(elm, cls, byWord) {
    var n = 0, tw = D.createTreeWalker(elm, NodeFilter.SHOW_TEXT), nodes = [];
    while (tw.nextNode()) nodes.push(tw.currentNode);
    function one(text) {
      var sp = h('span', { class: cls, text: text });
      sp.setAttribute('data-se', 'wrap');
      sp.style.setProperty('--se-c', n++);
      return sp;
    }
    nodes.forEach(function (t) {
      if (!t.nodeValue.trim() || t.parentNode.closest('rt,[data-se]')) return;
      var f = D.createDocumentFragment();
      t.nodeValue.split(/(\s+)/).forEach(function (p) {
        if (!p) return;
        if (/^\s+$/.test(p)) { f.append(p); return; }
        if (byWord) { f.append(one(p)); return; }
        var w = f; /* 글자마다 나눌 때: 낱말 안에서는 줄이 바뀌지 않게 묶는다 (띄어쓰기가 없는 긴 글은 그대로) */
        if (p.length < 13) { w = h('span', { class: 'se-nb' }); w.setAttribute('data-se', 'wrap'); f.append(w); }
        Array.from(p).forEach(function (c) { w.append(one(c)); });
      });
      t.replaceWith(f);
    });
    return n;
  }
  var EXPAND = '.cards,.cols,.steps,.timeline,.goals,.agenda,.points,.refs,.stats,.map,.venn,.chart,.activity,.gallery,.text,.overlay';
  function units(s) {
    var out = [];
    (function walk(p, depth) {
      Array.prototype.forEach.call(p.children, function (c) {
        if (c.hasAttribute('data-se') || c.classList.contains('notes') || c.classList.contains('step')) return;
        if (depth < 2 && c.matches(EXPAND)) walk(c, depth + 1); else out.push(c);
      });
    })(s, 0);
    return out;
  }
  var FT = 'page', STAGES = [], TYPED = false, LIVELY = false, gfDone = {};
  function gfont(name) {
    if (!name || gfDone[name] || !/^[A-Za-z0-9+:;@,.]+$/.test(name)) return;
    gfDone[name] = 1;
    D.head.append(h('link', { rel: 'stylesheet', href: CDN.gf + name }));
  }
  /* 제목 글꼴이 정말 불러와졌는지 본다. 글자 사이를 좁힌 테마가 많아서, 못 불러왔을 때(오프라인·차단) 그대로 쓰면 띄어쓰기가 사라진다.
     .se-hf가 붙기 전에는 CSS가 글자 사이를 보통으로 둔다. */
  function headFont() {
    if (deck.classList.contains('se-hf')) return;
    var list = tv('--se-head').split(',').map(function (n) { return n.replace(/["']/g, '').trim(); })
      .filter(function (n, i) { return n && i < 3 && (!i || !/^Pretendard/.test(n)); });
    if (!list.length || !D.fonts || !D.fonts.load) { deck.classList.add('se-hf'); return; }
    Promise.all(list.map(function (n) { return D.fonts.load('700 40px "' + n + '"', '가나다').catch(function () { return []; }); })).then(function (r) {
      if (r.some(function (l) { return l.length; }) && !deck.classList.contains('se-hf')) { deck.classList.add('se-hf'); fit(); fitAll(); }
    });
  }
  /* 제목 등장 효과: 표지·섹션·한 문장·질문은 큰 글에, 인용은 인용문에, 나머지 장은 제목에 넣는다 */
  function titleFx(s) {
    if (!T.title || (deck.getAttribute('data-motion') === 'none' && tv('--t-words') !== '1')) return;   /* --t-words: 낱말마다 색이 다른 테마는 멈춘 화면에서도 나눈다 */
    var hero = s.matches('.layout-cover,.layout-section,.layout-statement,.layout-question'), quote = !hero && s.matches('.layout-quote');
    var e = hero ? $('h1,h2,.big,.q', s) : quote ? $('blockquote p', s) : $('h2', s), c;
    if (!e || e.classList.contains('words') || e.closest('.step,.quiz,[data-se]') || $('.se-tw', e)) return;
    c = split(e, 'se-tw', quote || T.title !== 'chars');
    if (quote || c > 14) e.style.setProperty('--se-tfx-gap', Math.min(.07, 1.2 / Math.max(c, 1)).toFixed(3) + 's');
    e.classList.add('se-fx');
  }
  /* 고치는 동안에는 나눈 글자를 도로 합친다 */
  function titleJoin() {
    $$('.se-fx', deck).forEach(function (e) { $$('.se-tw,.se-nb', e).forEach(unwrap); e.normalize(); });
  }
  /* 한 장을 준비한다 (처음 열 때, 그리고 고치기에서 장을 넣거나 되돌릴 때) */
  function slideInit(s) {
    s.__st = null;
    /* 제목·한 문장·질문에서 강조한 짧은 말은 줄 끝에서 갈라지지 않게 한다 */
    $$('h1 mark,h2 mark,.big mark,.q mark', s).forEach(function (m) { var n = m.textContent.trim().length, all = m.closest('h1,h2,.big,.q').textContent.trim().length; m.classList.toggle('se-nw', n < 11 && (all < 15 || n < all * 0.45)); });
    $$('i.ico[data-i]', s).forEach(function (e) { e.innerHTML = svg(e.getAttribute('data-i')); setA(e, 'aria-hidden', 'true'); });
    $$('.words', s).forEach(function (e) { split(e, 'se-wd', true); });
    if (TYPED) $$('h1,h2,.big,.q', s).forEach(function (e) { if (!e.closest('.quiz')) { split(e, 'se-ch'); e.classList.add('se-typed'); } });
    if (!editing) titleFx(s);
    var u = units(s);
    u.forEach(function (e, j) { e.classList.add('se-u'); e.style.setProperty('--se-i', j); });
    if (has('stagger')) s.style.setProperty('--se-gap', Math.min(LIVELY ? 0.12 : 0.09, 0.55 / Math.max(u.length, 1)).toFixed(3) + 's');
    if (FT !== 'none') s.append(h('div', { class: 'se-foot', 'aria-hidden': 'true' }));
    if (has('stage') && s.getAttribute('data-stage')) {
      s.append(h('div', { class: 'se-stagebar', 'aria-label': '수업 단계: ' + s.getAttribute('data-stage') }, STAGES.map(function (t) {
        return h('span', { class: t === s.getAttribute('data-stage') ? 'on' : '', text: t });
      })));
    }
    if (theme) { var dc = h('div', { class: 'se-deco', 'aria-hidden': 'true' }), k; for (k = 0; k < 6; k++) dc.append(h('i')); s.prepend(dc); }
    bgInit(s);
    $$('.img-slot', s).forEach(slotInit);
    $$('.quiz', s).forEach(quizInit);
    $$('.blank', s).forEach(blankInit);
    $$('.timer', s).forEach(timerInit);
    $$('.picker', s).forEach(pickerInit);
    $$('.tally', s).forEach(tallyInit);
    $$('.chart', s).forEach(chartInit);
    $$('.map', s).forEach(mapInit);
    $$('pre.code', s).forEach(codeInit);
    $$('.qr', s).forEach(qrInit);
  }
  /* 장 번호를 다시 매긴다 */
  function renumber() {
    N = slides.length;
    slides.forEach(function (s, i) {
      setA(s, 'aria-roledescription', 'slide');
      setA(s, 'aria-label', (i + 1) + ' / ' + N);
      if (!s.classList.contains('is-active')) setA(s, 'aria-hidden', 'true');
      var f = $('.se-foot', s);
      if (f) f.textContent = (FT === 'page-title' && D.title ? D.title + '   ·   ' : '') + (i + 1);
    });
  }
  function prepare() {
    FT = deck.getAttribute('data-footer') || 'page';
    slides.forEach(function (s) { var t = s.getAttribute('data-stage'); if (t && STAGES.indexOf(t) < 0) STAGES.push(t); });
    TYPED = deck.getAttribute('data-enter') === 'type';
    LIVELY = deck.getAttribute('data-motion') === 'lively';
    if (theme) {
      T.title = TYPED ? '' : tv('--t-title'); T.tr = tv('--t-transition'); T.pt = tv('--t-particles'); T.cel = tv('--t-celebrate') === '1';
      if (T.title && T.title !== 'none') deck.classList.add('se-tfx-' + T.title); else T.title = '';
    }
    slides.forEach(slideInit);
    renumber();
    if (has('math')) mathInit();
    var hf = deck.getAttribute('data-head-font'), le = deck.getAttribute('data-lang-extra');
    [hf, le].forEach(function (f) { if (FONTS[f]) gfont(FONTS[f]); });
    (deck.getAttribute('data-fonts') || '').split(/\s+/).forEach(gfont);
  }

  /* ── 이동 ── */
  function stepsOf(s) { return s.__st || (s.__st = $$('.step', s)); }
  function setSteps(s, k) {
    s.__k = k;
    stepsOf(s).forEach(function (e, i) { e.classList.toggle('is-shown', i < k); });
  }
  var morphIds = {}, morphN = 0, pend = null, pendT = 0;
  function tag(s, on) {
    $$('[data-morph]', s).forEach(function (e) {
      var n = e.getAttribute('data-morph');
      if (!morphIds[n]) morphIds[n] = 'se-m-' + (++morphN);
      e.style.viewTransitionName = on ? morphIds[n] : '';
    });
  }
  function go(i, o) {
    o = o || {};
    i = Math.max(0, Math.min(N - 1, i));
    if (pend) { clearTimeout(pendT); pend(); }
    if (i === cur) return;
    if (editing && cur > -1) flush();
    var from = slides[cur], to = slides[i], back = cur > -1 && i < cur;
    var tr = (!from || o.instant || editing || reduce()) ? 'none' : (deck.getAttribute('data-transition') || T.tr || 'fade');
    setA(deck, 'data-se-tr', tr);
    function swap() {
      if (from) { from.classList.remove('is-active'); from.setAttribute('aria-hidden', 'true'); left(from); }
      setSteps(to, o.shown || editing ? stepsOf(to).length : 0);   /* 고치는 동안에는 단계를 모두 보여 준다 */
      to.classList.add('is-active'); to.removeAttribute('aria-hidden');
      cur = i; entered(to); landed(to);
    }
    clearTimeout(trT);
    slides.forEach(function (s) { s.classList.remove('is-leaving', 'is-entering'); });
    if (tr === 'morph' && D.startViewTransition) {
      tag(from, 1);
      var vt = D.startViewTransition(function () { tag(from, 0); swap(); tag(to, 1); });
      var done = function () { tag(to, 0); };
      vt.finished.then(done, done);
      return;
    }
    if (tr === 'none') { swap(); return; }
    deck.classList.toggle('se-back', back);
    if (tr === 'curtain') {
      if (!ui.curtain) { ui.curtain = h('div', { class: 'se-curtain', 'aria-hidden': 'true' }, h('i'), h('i'), h('i')); deck.append(ui.curtain); }
      ui.curtain.classList.remove('on'); void ui.curtain.offsetWidth; ui.curtain.classList.add('on');
      pend = function () { pend = null; swap(); };
      pendT = setTimeout(pend, 520 * K);
      trT = setTimeout(function () { ui.curtain.classList.remove('on'); }, 1100 * K);
      return;
    }
    from.classList.add('is-leaving');
    swap();
    to.classList.add('is-entering');
    trT = setTimeout(function () { from.classList.remove('is-leaving'); to.classList.remove('is-entering'); }, (tr === 'wipe' || tr === 'iris' || tr === 'cover' ? 800 : 600) * K + 80);
  }
  function next() {
    var s = slides[cur], st = stepsOf(s);
    if (!editing && s.__k < st.length) { var e = st[s.__k++]; e.classList.add('is-shown'); counts(e); return; }
    if (cur < N - 1) go(cur + 1);
  }
  function prev() {
    var s = slides[cur], st = stepsOf(s);
    if (!editing && s.__k > 0) { st[--s.__k].classList.remove('is-shown'); return; }
    if (cur > 0) go(cur - 1, { shown: true });
  }
  /* 고치는 동안에는 나타나는 움직임을 기다리지 않는다 (배경 움직임은 그대로) */
  function landed(s) {
    if (editing && s.getAnimations) s.getAnimations({ subtree: true }).forEach(function (a) {
      var t = a.effect && a.effect.getComputedTiming();
      if (t && isFinite(t.endTime)) try { a.finish(); } catch (e) {}
    });
  }
  function left(s) {
    if (s.__pt) s.__pt.stop();
    $$('.img-slot.has-video', s).forEach(function (f) { if (f.__stop) f.__stop(); });
  }
  function entered(s) {
    if (ui.progress) ui.progress.style.setProperty('--se-v', (N > 1 ? cur / (N - 1) * 100 : 100) + '%');
    if (ui.count) ui.count.textContent = (cur + 1) + ' / ' + N;
    if (ui.edPos) { ui.edPos.firstChild.textContent = (cur + 1) + ' / ' + N; partLater(); }
    try { W.history.replaceState(null, '', '#' + (cur + 1)); } catch (e) {}
    store('se:last:' + W.location.pathname, String(cur));
    var t = $('h1,h2,.big,.q', s);
    ui.live.textContent = (cur + 1) + ' / ' + N + (t ? ': ' + t.textContent.trim() : '');
    counts(s);
    if (s.__pt) s.__pt.start();
    if (calmOn) W.requestAnimationFrame(calmApply);
    if (ui.notes) notesFill();
    penRedraw();
    presenterFill();
  }

  /* ── 배경 움직임 멈추기·다시 켜기 (M) ── */
  var calmOn = false;
  function calmApply() {
    var s = slides[cur];
    if (!s) return;
    if (s.getAnimations) s.getAnimations({ subtree: true }).forEach(function (a) {
      var t = a.effect && a.effect.getTiming && a.effect.getTiming();
      if (t && t.iterations === Infinity) { if (calmOn) a.pause(); else a.play(); }
    });
    if (s.__pt) { if (calmOn) s.__pt.stop(); else s.__pt.start(); }
  }
  function calm() {
    if (deck.getAttribute('data-motion') === 'none') { toast('움직임 없이 만든 슬라이드예요.'); return; }
    if (reduce()) {
      force = true; deck.classList.add('se-mf');
      try { W.localStorage.setItem('se:motion', '1'); } catch (e) {}
      if (slides[cur] && slides[cur].__pt) slides[cur].__pt.start();
      toast('움직임을 켰어요.'); return;
    }
    calmOn = !calmOn; calmApply();
    toast(calmOn ? '배경 움직임을 멈췄어요. M을 누르면 다시 움직여요.' : '배경 움직임을 다시 켰어요.');
  }

  if (mq.matches && !force && deck.getAttribute('data-motion') !== 'none') {
    var stillTip = function (e) {
      D.removeEventListener('keydown', stillTip, true); D.removeEventListener('pointerdown', stillTip, true);
      setTimeout(function () { if (reduce()) toast('이 컴퓨터는 애니메이션 효과가 꺼져 있어요. M을 누르면 움직여요.', 6000); }, 300);
    };
    D.addEventListener('keydown', stillTip, true); D.addEventListener('pointerdown', stillTip, true);
  }

  /* ── 숫자 올라가기 ── */
  /* 다 올라간 값(__fin). 만 이상과, 단위가 있는 천 이상(4,000원)은 쉼표를 넣는다. 「1945년」은 그대로 둔다 */
  function finOf(e) {
    var raw = String(e.getAttribute('data-to')).replace(/,/g, ''), to = parseFloat(raw), dec = (raw.split('.')[1] || '').length;
    var fmt = function (v) { return e.__grp ? v.toLocaleString('ko-KR', { minimumFractionDigits: dec, maximumFractionDigits: dec }) : v.toFixed(dec); };
    if (e.__fin == null && !isNaN(to)) {
      e.__fin = e.textContent.trim(); e.__grp = !e.__fin || /,/.test(e.__fin);
      var u = e.getAttribute('data-unit') || '', big = Math.abs(to) >= 10000 || (Math.abs(to) >= 1000 && u && !/^(년|학년도)/.test(u));
      if (big && /^-?[\d.]*$/.test(e.__fin)) { e.__grp = true; e.__fin = ''; }
      else if (!big && Math.abs(to) < 10000 && !e.__fin) e.__grp = false;
      if (!e.__fin) e.__fin = fmt(to);
    }
    return { to: to, fmt: fmt };
  }
  function counts(root) {
    var list = $$('.count[data-to]', root);
    if (root.matches && root.matches('.count[data-to]')) list.push(root);
    list.forEach(function (e) {
      if (e.closest('.step:not(.is-shown)')) return;
      var q = finOf(e), to = q.to, fmt = q.fmt;
      if (isNaN(to)) return;
      clearInterval(e.__iv);
      if (reduce() || editing) { e.textContent = e.__fin; return; }
      var t0 = Date.now(), dur = 1000 * K;
      e.textContent = fmt(0);
      e.__iv = setInterval(function () {
        var p = Math.min(1, (Date.now() - t0) / dur);
        e.textContent = p < 1 ? fmt(to * (1 - Math.pow(1 - p, 3))) : e.__fin;
        if (p >= 1) clearInterval(e.__iv);
      }, 32);
    });
  }

  /* ── 배경 움직임 ── */
  function bgInit(s) {
    var m = deck.getAttribute('data-bg-motion'), hero = s.matches('.layout-cover,.layout-section,.layout-question' + (theme ? ',.layout-statement' : ''));
    if (m == null && theme && T.pt && T.pt !== 'none') m = 'particles';
    if (!m || m === 'none' || !hero) return;
    var b = h('div', { class: 'se-bg ' + m, 'aria-hidden': 'true' }), i;
    if (m === 'particles') {
      var c = h('canvas', { width: 960, height: 540 });
      b.append(c); s.__pt = particles(c, T.pt && T.pt !== 'none' ? T.pt : 'dust');
    } else for (i = 0; i < (m === 'flow' ? 2 : 4); i++) b.append(h('i'));
    s.prepend(b);
  }
  /* 입자: dust(떠오르는 점) · stars(반짝이는 별) · snow(눈) · petals(꽃잎) · bubbles(물방울) · confetti(색종이) */
  function particles(c, mode) {
    var ctx = c.getContext('2d'), raf = 0, on = false, P = [], i, t = 0, C = null;
    var fall = mode === 'snow' || mode === 'petals' || mode === 'confetti';
    var n = mode === 'stars' ? 80 : mode === 'bubbles' ? 18 : 28;
    function mk(p, init) {
      p.x = Math.random() * 960; p.y = init ? Math.random() * 540 : (fall ? -14 : 554);
      p.r = mode === 'stars' ? 0.5 + Math.random() * 1.9 : mode === 'bubbles' ? 5 + Math.random() * 16 : 2 + Math.random() * 5;
      p.a = Math.random() * 6.283; p.s = 0.5 + Math.random(); p.c = Math.floor(Math.random() * 3);
      p.vx = mode === 'stars' ? 0 : (Math.random() - 0.5) * (fall ? 0.3 : 0.22);
      p.vy = mode === 'stars' ? 0 : fall ? 0.22 + Math.random() * 0.4 : -(0.05 + Math.random() * 0.2) * (mode === 'bubbles' ? 2 : 1);
      return p;
    }
    for (i = 0; i < n; i++) P.push(mk({}, true));
    function draw() {
      if (!C) { var cs = W.getComputedStyle(deck), g = function (k, d) { return cs.getPropertyValue(k).trim() || d; }; C = [g('--accent', '#FF5A36'), g('--accent-2', '#1E2A44'), g('--ink', '#16181B')]; }
      t += 0.016;
      ctx.clearRect(0, 0, 960, 540);
      P.forEach(function (p) {
        p.x += p.vx + (fall ? Math.sin(t * p.s + p.a) * 0.25 : 0); p.y += p.vy;
        if (p.y < -16 || p.y > 556) mk(p, false);
        if (p.x < -16) p.x = 974; if (p.x > 976) p.x = -14;
        if (mode === 'stars') {
          ctx.fillStyle = ctx.strokeStyle = C[2]; ctx.globalAlpha = 0.2 + 0.7 * Math.abs(Math.sin(t * p.s * 0.9 + p.a));
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.fill();
          if (p.r > 2) { ctx.lineWidth = 0.6; ctx.beginPath(); ctx.moveTo(p.x - p.r * 3, p.y); ctx.lineTo(p.x + p.r * 3, p.y); ctx.moveTo(p.x, p.y - p.r * 3); ctx.lineTo(p.x, p.y + p.r * 3); ctx.stroke(); }
        } else if (mode === 'bubbles') {
          ctx.strokeStyle = C[0]; ctx.lineWidth = 1.5; ctx.globalAlpha = 0.4;
          ctx.beginPath(); ctx.arc(p.x, p.y, p.r, 0, 6.2832); ctx.stroke();
        } else if (mode === 'petals' || mode === 'confetti') {
          ctx.save(); ctx.translate(p.x, p.y); ctx.rotate(p.a + t * p.s * (mode === 'confetti' ? 1.6 : 0.7));
          ctx.fillStyle = C[mode === 'confetti' ? p.c : p.c % 2]; ctx.globalAlpha = mode === 'confetti' ? 0.85 : 0.5;
          ctx.beginPath();
          if (mode === 'confetti') ctx.rect(-p.r, -p.r * 0.5, p.r * 2, p.r); else ctx.ellipse(0, 0, p.r * 1.5, p.r * 0.75, 0, 0, 6.2832);
          ctx.fill(); ctx.restore();
        } else {
          ctx.fillStyle = mode === 'snow' ? C[2] : C[0]; ctx.globalAlpha = mode === 'snow' ? 0.55 : 0.16 + p.r / 22;
          ctx.beginPath(); ctx.arc(p.x, p.y, mode === 'snow' ? p.r * 0.7 : p.r, 0, 6.2832); ctx.fill();
        }
      });
      ctx.globalAlpha = 1;
      if (on) raf = W.requestAnimationFrame(draw);
    }
    return {
      start: function () { W.cancelAnimationFrame(raf); on = !reduce(); draw(); },
      stop: function () { on = false; W.cancelAnimationFrame(raf); }
    };
  }
  /* 정답 축하: 색종이가 터진다 (생동감 있게 · 테마가 켠 경우) */
  function burst(el) {
    if (reduce() || !el) return;
    var r = el.getBoundingClientRect(), d = deck.getBoundingClientRect(), i, a, v, pc;
    var box = h('div', { class: 'se-burst', 'aria-hidden': 'true' });
    box.style.left = (r.left + Math.min(r.width / 2, 120) - d.left) + 'px'; box.style.top = (r.top + r.height / 2 - d.top) + 'px';
    for (i = 0; i < 30; i++) {
      pc = h('i'); a = Math.random() * 6.283; v = 140 + Math.random() * 300;
      pc.style.cssText = '--dx:' + (Math.cos(a) * v).toFixed(0) + 'px;--dy:' + (Math.sin(a) * v - 140).toFixed(0) + 'px;--r:' + (Math.random() * 720 - 360).toFixed(0) + 'deg;animation-delay:' + (Math.random() * 0.08).toFixed(2) + 's';
      box.append(pc);
    }
    deck.append(box);
    setTimeout(function () { box.remove(); }, 1600);
  }

  /* ── 겹쳐 뜨는 창 ── */
  function toast(msg, ms) {
    if (ui.toast) ui.toast.remove();
    ui.toast = h('div', { class: 'se-toast se-ui', role: 'status', text: msg });
    deck.append(ui.toast);
    var t = ui.toast;
    setTimeout(function () { t.remove(); }, ms || 3200);
  }
  function open(name, el, onClose) {
    close();
    top = { name: name, el: el, back: D.activeElement, onClose: onClose };
    deck.append(el);
    var f = $('button,[tabindex]', el);
    if (f) f.focus();
  }
  function close() {
    if (!top) return false;
    var t = top; top = null;
    t.el.remove();
    if (t.onClose) t.onClose();
    if (t.back && t.back.focus && D.contains(t.back)) t.back.focus();
    return true;
  }
  function toggle(name, build) {
    if (top && top.name === name) { close(); return; }
    build();
  }
  function trap(e) {
    if (!top || e.key !== 'Tab') return;
    var f = $$('button,[tabindex="0"],a[href],input,select,textarea', top.el);
    if (!f.length) return;
    var a = f[0], z = f[f.length - 1];
    if (e.shiftKey && D.activeElement === a) { z.focus(); e.preventDefault(); }
    else if (!e.shiftKey && D.activeElement === z) { a.focus(); e.preventDefault(); }
  }

  var KEYS = [
    ['다음 · 이전', '→ Space · ←', ''], ['처음 · 끝', 'Home · End', ''], ['원하는 장으로', '숫자 + Enter', ''], ['전체 화면', 'F', ''],
    ['전체 보기', 'O', 'overview'], ['발표자 노트', 'N', ''], ['발표자 화면', 'P', 'presenter'], ['고치기 · 저장', 'E · Ctrl+S', 'edit'], ['고친 것 되돌리기 · 앞으로', 'Ctrl+Z · Ctrl+Y', 'edit'],
    ['판서 펜 · 지우기', 'D · C', 'pen'], ['스포트라이트', 'L', 'spotlight'], ['검은 화면 · 흰 화면', 'B · W', ''], ['배경 움직임 멈추기', 'M', ''], ['고대비', 'H', 'hc'],
    ['단축키 안내', '?', 'help'], ['열린 것 닫기', 'Esc', '']
  ];
  function help() {
    toggle('help', function () {
      var list = h('ul', { class: 'se-keys' }, KEYS.filter(function (k) { return !k[2] || has(k[2]); }).map(function (k) {
        return h('li', null, h('span', { text: k[0] }), h('kbd', { text: k[1] }));
      }));
      var row = h('div', { class: 'se-row' });
      if (!has('noprint')) row.append(uibtn('PDF·인쇄', function () { close(); W.print(); }));
      if ($('.handout', deck)) row.append(uibtn('학습지 인쇄', printHandout));
      if (has('edit') && dirty) row.append(uibtn('파일로 저장', save));
      row.append(uibtn('닫기', close, 'pri'), h('span', { class: 'se-ver', text: 'Slide Engine ' + VERSION }));
      var p = h('div', { class: 'se-panel se-ui', role: 'dialog', 'aria-modal': 'true', 'aria-label': '단축키 안내' },
        h('h2', { text: '단축키' }), h('p', { text: '화면 왼쪽을 누르면 이전, 오른쪽을 누르면 다음 장으로 가요.' + (has('edit') ? ' E를 누르면 글자·사진·영상·그래프·정답을 고치고 장을 넣거나 지울 수 있어요.' : '') }), list, row);
      var ov = h('div', { class: 'se-ov', onclick: function (e) { if (e.target === ov) close(); } }, p);
      open('help', ov);
    });
  }
  function printHandout() {
    close();
    html.classList.add('se-print-handout');
    var off = function () { html.classList.remove('se-print-handout'); W.removeEventListener('afterprint', off); };
    W.addEventListener('afterprint', off);
    W.print();
    setTimeout(off, 60000);
  }
  function thumb(s, w) {
    var box = h('div', { class: 'deck se-on se-static se-thumb' });
    Array.prototype.forEach.call(deck.attributes, function (a) { if (/^data-(?!se|features)/.test(a.name)) box.setAttribute(a.name, a.value); });
    Object.keys(F).forEach(function (f) { box.classList.add('se-f-' + f); });
    box.style.cssText = 'width:' + w + 'px;height:' + (w * 1080 / W0) + 'px;--se-ts:' + (w / W0);
    var c = s.cloneNode(true);
    c.classList.add('is-active'); c.classList.remove('is-leaving', 'is-entering');
    c.removeAttribute('aria-hidden'); c.removeAttribute('id');
    $$('[id]', c).forEach(function (e) { e.removeAttribute('id'); });
    $$('[contenteditable]', c).forEach(function (e) { e.removeAttribute('contenteditable'); });
    var fins = $$('.count[data-to]', s);   // 숫자가 올라가는 중이어도 작은 그림에는 다 올라간 값을 보인다
    $$('.count[data-to]', c).forEach(function (e, i) { if (fins[i] && fins[i].__fin != null) e.textContent = fins[i].__fin; });
    $$('iframe', c).forEach(function (e) { e.remove(); });
    $$('video', c).forEach(function (e) { e.removeAttribute('controls'); e.muted = true; });
    box.append(c);
    return box;
  }
  function overview() {
    if (!has('overview')) return;
    toggle('overview', function () {
      if (editing) { flush(); closeMenu(); }
      var grid = h('div', { class: 'se-grid' }), ub, rb;
      var head = editing ? h('div', { class: 'se-over-h' }, h('span', { text: '필요 없는 장을 지우세요.' }), ub = uibtn('되돌리기', function () { undo(-1); }), rb = uibtn('앞으로', function () { undo(1); }), uibtn('닫기', close, 'pri')) : null;
      var ov = h('div', { class: 'se-ov se-over se-ui', role: 'dialog', 'aria-modal': 'true', 'aria-label': '전체 보기' }, head, grid);
      open('overview', ov, function () { ui.ovFill = null; });
      function fill(at) {
        var w = 320, y = ov.scrollTop, c;
        grid.textContent = '';
        slides.forEach(function (s, i) {
          var b = h('button', { type: 'button', class: 'go', 'aria-label': (i + 1) + '번째 장', 'aria-current': i === cur ? 'true' : null, onclick: function () { close(); go(i); } }, h('b', { text: String(i + 1) }));
          grid.append(h('div', { class: 'se-cell' }, b, editing ? h('button', { type: 'button', class: 'del', 'aria-label': (i + 1) + '번째 장 지우기', html: svg('trash') + '<span>지우기</span>', onclick: function () { flush(); delSlide(i); mark(null, true); fill(Math.min(i, N - 1)); } }) : null));
          w = b.clientWidth || w;
          b.append(thumb(s, w));
        });
        if (ub) { ub.setAttribute('aria-disabled', HI.pos > 0 ? 'false' : 'true'); rb.setAttribute('aria-disabled', HI.pos < HI.list.length - 1 ? 'false' : 'true'); }
        c = at == null ? $('[aria-current]', grid) : $$('.del', grid)[at];
        if (c) { c.focus({ preventScroll: true }); if (at == null) c.scrollIntoView({ block: 'center' }); else ov.scrollTop = y; }
      }
      fill();
      if (editing) ui.ovFill = function () { fill(); };
      ov.addEventListener('keydown', function (e) {
        var bs = $$('.go', grid), i = bs.indexOf(D.activeElement), cols = Math.max(1, Math.round(grid.clientWidth / (bs[0].offsetWidth + 20)));
        var d = { ArrowRight: 1, ArrowLeft: -1, ArrowDown: cols, ArrowUp: -cols }[e.key];
        if (d && i > -1) { e.preventDefault(); e.stopPropagation(); bs[Math.max(0, Math.min(bs.length - 1, i + d))].focus(); }
      });
    });
  }
  function noteHTML(n) { return n.children.length ? n.innerHTML : n.innerHTML.trim().replace(/\s*\n\s*/g, '<br>'); }   /* 태그 없이 줄만 바꿔 적은 노트는 그 줄대로 보인다 */
  function notesFill() {
    var n = $('.notes', slides[cur]);
    ui.notes.innerHTML = '<b>발표자 노트</b>' + (n ? noteHTML(n) : '이 장에는 노트가 없어요.');
  }
  function notes() {
    if (ui.notes) { ui.notes.remove(); ui.notes = null; return; }
    ui.notes = h('div', { class: 'se-notes se-ui', role: 'note' });
    deck.append(ui.notes); notesFill();
  }
  function blank(w) {
    toggle('blank' + (w ? 'w' : ''), function () {
      open('blank' + (w ? 'w' : ''), h('div', { class: 'se-blank' + (w ? ' w' : ''), tabindex: '0', 'aria-label': '가림 화면. 아무 키나 누르면 돌아가요', onclick: close }));
    });
  }
  function fullscreen() {
    try { if (D.fullscreenElement) D.exitFullscreen(); else html.requestFullscreen(); } catch (e) {}
  }
  function hc() { if (has('hc')) html.classList.toggle('se-hc'); }
  function spot() {
    if (!has('spotlight')) return;
    if (ui.spot) { ui.spot.remove(); ui.spot = null; return; }
    ui.spot = h('div', { class: 'se-spot' });
    deck.append(ui.spot);
  }
  function openZoom(node, box) {
    var ov = h('div', { class: 'se-ov se-zoom', role: 'dialog', 'aria-modal': 'true', 'aria-label': '크게 보기', tabindex: '0', onclick: close }, node);
    ov.style.overflow = 'hidden';
    open('zoom', ov);
    if (box) {
      var r = node.getBoundingClientRect(), o = ov.getBoundingClientRect();
      node.style.scale = Math.min(o.width * 0.94 / r.width, o.height * 0.94 / r.height).toFixed(4);
    }
  }

  /* ── 발표자 화면 ── */
  var pw = null, pt0 = 0, piv = 0;
  function presenter() {
    if (!has('presenter')) return;
    if (pw && !pw.closed) { pw.focus(); return; }
    try { pw = W.open('', 'se-presenter', 'width=1180,height=760'); } catch (e) { pw = null; }
    if (!pw) { toast('새 창이 막혔어요. 주소창의 팝업 허용을 눌러 주세요.'); return; }
    var css = $$('link[rel~="stylesheet"],style').map(function (n) { return n.outerHTML; }).join('');
    pw.document.open();
    pw.document.write('<!doctype html><html lang="ko"><head><meta charset="utf-8"><title>발표자 화면</title>' + css +
      '<style>html,body{height:100%;margin:0;background:#16181B!important;color:#fff;font:500 16px/1.5 "Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif}' +
      'body{display:grid;grid-template-columns:1.9fr 1fr;gap:20px;padding:20px;box-sizing:border-box}' +
      '.pv-l{font-size:13px;font-weight:700;color:#E6D8C0;margin:14px 0 6px}.pv-top{display:flex;flex-wrap:wrap;gap:4px 14px;align-items:center;white-space:nowrap}' +
      '#clock{font-size:44px;font-weight:800;font-variant-numeric:tabular-nums}#pos{font-size:18px;color:#C9CEC6}' +
      '#notes{font-size:20px;line-height:1.6;overflow:auto;max-height:34vh}button{font:700 15px/1 inherit;height:44px;padding:0 20px;border-radius:999px;border:1.5px solid #fff;background:none;color:#fff;cursor:pointer}' +
      '.pv-nav{display:flex;gap:8px;margin-top:16px}.pv-nav button{flex:1}#c,#n{border-radius:10px;overflow:hidden}aside{min-width:0}</style></head>' +
      '<body><div><div id="c"></div></div><aside><div class="pv-top"><b id="clock">00:00</b><span id="pos"></span><button id="rs">시간 다시</button></div>' +
      '<div class="pv-l">다음 장</div><div id="n"></div><div class="pv-l">노트</div><div id="notes"></div>' +
      '<div class="pv-nav"><button id="pv">이전</button><button id="nx">다음</button></div></aside></body></html>');
    pw.document.close();
    var g = function (id) { return pw.document.getElementById(id); };
    g('nx').onclick = next; g('pv').onclick = prev;
    g('rs').onclick = function () { pt0 = Date.now(); };
    pw.addEventListener('keydown', function (e) { onKey(e, true); });
    pw.addEventListener('resize', presenterFill);
    pt0 = Date.now();
    clearInterval(piv);
    piv = setInterval(function () {
      if (!pw || pw.closed) { clearInterval(piv); return; }
      var t = Math.floor((Date.now() - pt0) / 1000);
      g('clock').textContent = ('0' + Math.floor(t / 60)).slice(-2) + ':' + ('0' + t % 60).slice(-2);
    }, 500);
    setTimeout(presenterFill, 60);
  }
  function presenterFill() {
    if (!pw || pw.closed) return;
    var d = pw.document, c = d.getElementById('c'), n = d.getElementById('n');
    if (!c) return;
    var s = slides[cur], nx = slides[cur + 1], nt = $('.notes', s);
    c.textContent = ''; n.textContent = '';
    c.append(thumb(s, Math.max(320, c.parentNode.clientWidth)));
    if (nx) n.append(thumb(nx, Math.max(200, n.parentNode.clientWidth))); else n.textContent = '마지막 장이에요.';
    d.getElementById('notes').innerHTML = nt ? noteHTML(nt) : '노트가 없어요.';
    d.getElementById('pos').textContent = (cur + 1) + ' / ' + N;
  }

  /* ── 판서 펜 ── */
  function penInit() {
    pen.cv = h('canvas', { class: 'se-pen', width: W0, height: 1080, 'aria-hidden': 'true' });
    deck.append(pen.cv);
    pen.ctx = pen.cv.getContext('2d');
    var cs = getComputedStyle(deck);
    var cols = [cs.getPropertyValue('--ink').trim() || '#16181B', cs.getPropertyValue('--accent').trim() || '#FF5A36', '#E5332A'];
    pen.color = cols[0];
    var bar = h('div', { class: 'se-penbar se-ui', role: 'toolbar', 'aria-label': '판서 펜' });
    cols.forEach(function (c, i) {
      var b = h('button', { type: 'button', 'aria-label': ['기본색', '강조색', '빨강'][i], 'aria-pressed': i === 0 ? 'true' : 'false', onclick: function () {
        pen.color = c; $$('button[data-c]', bar).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      } }, h('i'));
      b.setAttribute('data-c', ''); b.style.setProperty('--c', c); bar.append(b);
    });
    [6, 14].forEach(function (w, i) {
      var b = h('button', { type: 'button', 'aria-label': i ? '굵게' : '가늘게', 'aria-pressed': i === 0 ? 'true' : 'false', onclick: function () {
        pen.w = w; $$('button[data-w]', bar).forEach(function (x) { x.setAttribute('aria-pressed', x === b ? 'true' : 'false'); });
      } }, h('u'));
      b.setAttribute('data-w', ''); b.style.setProperty('--h', (i ? 8 : 3) + 'px'); bar.append(b);
    });
    bar.append(h('button', { type: 'button', text: '지우기 (C)', onclick: penClear }), h('button', { type: 'button', text: '끝 (D)', onclick: penToggle }));
    pen.bar = bar;
    var path = null;
    function pos(e) { var r = pen.cv.getBoundingClientRect(); return [(e.clientX - r.left) * W0 / r.width, (e.clientY - r.top) * 1080 / r.height]; }
    pen.cv.addEventListener('pointerdown', function (e) {
      if (!pen.on) return;
      e.preventDefault(); e.stopPropagation();
      try { pen.cv.setPointerCapture(e.pointerId); } catch (x) {}
      path = { c: pen.color, w: pen.w, p: [pos(e)] };
      (slides[cur].__pen || (slides[cur].__pen = [])).push(path);
    });
    pen.cv.addEventListener('pointermove', function (e) {
      if (!path) return;
      var a = path.p[path.p.length - 1], b = pos(e);
      path.p.push(b); stroke(path, a, b);
    });
    var end = function (e) { if (path) { e.stopPropagation(); if (path.p.length === 1) { path.p.push([path.p[0][0] + 0.1, path.p[0][1]]); stroke(path, path.p[0], path.p[1]); } } path = null; };
    pen.cv.addEventListener('pointerup', end);
    pen.cv.addEventListener('pointercancel', end);
  }
  function stroke(path, a, b) {
    var c = pen.ctx;
    c.strokeStyle = path.c; c.lineWidth = path.w; c.lineCap = 'round'; c.lineJoin = 'round';
    c.beginPath(); c.moveTo(a[0], a[1]); c.lineTo(b[0], b[1]); c.stroke();
  }
  function penRedraw() {
    if (!pen.ctx) return;
    pen.ctx.clearRect(0, 0, W0, 1080);
    (slides[cur] && slides[cur].__pen || []).forEach(function (p) { for (var i = 1; i < p.p.length; i++) stroke(p, p.p[i - 1], p.p[i]); });
  }
  function penClear() { slides[cur].__pen = []; penRedraw(); }
  function penToggle() {
    if (!has('pen')) return;
    if (!pen.cv) penInit();
    pen.on = !pen.on;
    pen.cv.classList.toggle('on', pen.on);
    if (pen.on) deck.append(pen.bar); else pen.bar.remove();
    if (ui.penBtn) ui.penBtn.setAttribute('aria-pressed', pen.on ? 'true' : 'false');
  }

  /* ── 고치기·저장 ── */
  var ESEL = 'h1,h2,h3,p,li,td,th,cite,small,time,figcaption,.term,.meaning,.example,.center,.branch,.role,.time,.output,.overlap';
  var FSTY = ['font-family', 'font-size', 'font-weight', 'color', 'text-align', 'letter-spacing'];
  var NEW = [
    ['큰 사진·영상 장', '<section class="slide layout-media"><h2>제목을 적어 주세요</h2><figure class="img-slot"><img alt=""></figure></section>'],
    ['사진 여러 장', '<section class="slide layout-gallery"><h2>제목을 적어 주세요</h2><div class="gallery"><div class="shot"><figure class="img-slot"><img alt=""></figure><p>설명</p></div><div class="shot"><figure class="img-slot"><img alt=""></figure><p>설명</p></div><div class="shot"><figure class="img-slot"><img alt=""></figure><p>설명</p></div></div></section>'],
    ['사진·영상과 글 장', '<section class="slide layout-split" data-side="left"><div class="media"><figure class="img-slot"><img alt=""></figure></div><div class="text"><h2>제목을 적어 주세요</h2><p>사진이나 영상을 설명하는 글을 적어 주세요.</p></div></section>'],
    ['글 장', '<section class="slide layout-summary"><h2>제목을 적어 주세요</h2><ul class="points"><li>첫째 내용을 적어 주세요</li><li>둘째 내용을 적어 주세요</li><li>셋째 내용을 적어 주세요</li></ul></section>'],
    ['한 문장 장', '<section class="slide layout-statement"><p class="big">여기에 한 문장을 적어 주세요</p></section>']
  ];
  var edEl = null, edRange = null;
  /* ── 되돌리기 · 앞으로 ──
     고칠 때마다 모든 장의 HTML을 한 단계로 쌓는다(HI.list). 장마다 번호(__id)가 있어 되돌릴 때는 달라진 장만 갈아 끼운다.
     사진·영상처럼 긴 data: 주소는 BIG에 한 번만 담고 HTML에는 번호만 남긴다. 고치기를 끝냈다가 다시 켜도 이어진다. */
  var HI = { list: [], pos: -1, at: 0, t: 0, base: null, dirty: false, no: 0 }, BIG = [], STEPS = 100;
  var inert = D.implementation.createHTMLDocument('');   /* 여기로 옮겨 적으면 사진을 다시 불러오지 않는다 */
  function pack(s) {
    var c = scrub(inert.importNode(s, true));
    $$('[src^="data:"],[data-video^="data:"]', c).forEach(function (e) {
      ['src', 'data-video'].forEach(function (a) {
        var v = e.getAttribute(a) || '', k;
        if (v.length < 2000 || v.slice(0, 5) !== 'data:') return;
        k = BIG.indexOf(v);
        e.setAttribute(a, 'data:se-big,' + (k < 0 ? BIG.push(v) - 1 : k) + ';');
      });
    });
    return c.outerHTML;
  }
  function unpack(t) { return t.replace(/data:se-big,(\d+);/g, function (_, k) { return BIG[k]; }); }
  /* 지금 모습을 적는다. 고친 장 s만 새로 적고 나머지는 앞 단계의 글을 그대로 쓴다 */
  function shot(s) {
    var p = HI.list[HI.pos], n = { ids: [], html: [], fonts: deck.getAttribute('data-fonts') };
    slides.forEach(function (x) {
      var k = p && x.__id ? p.ids.indexOf(x.__id) : -1, v;
      if (!x.__id) x.__id = ++HI.no;
      if (k > -1 && s && x !== s) v = p.html[k]; else { v = pack(x); if (k > -1 && v === p.html[k]) v = p.html[k]; }
      n.ids.push(x.__id); n.html.push(v);
    });
    return n;
  }
  function same(a, b) { return !!a && !!b && a.ids.join() === b.ids.join() && a.html.every(function (v, i) { return v === b.html[i]; }); }
  function push(n) {
    HI.list.length = HI.pos + 1; HI.list.push(n);
    if (HI.list.length > STEPS + 1) HI.list.shift();
    HI.pos = HI.list.length - 1;
  }
  /* 한 번 고친 것을 한 단계로 남긴다. all: 모든 장을 다시 적는다 (2면 달라진 장을 찾아 그 장으로 돌아가게 한다) */
  function mark(s, all) {
    clearTimeout(HI.t); HI.t = 0;
    if (!editing) return;
    countsKeep(true);
    var n = shot(all ? null : (s = s || slides[cur])), p = HI.list[HI.pos];
    if (!same(n, p)) {
      if (all === 2) HI.at = Math.max(0, n.ids.findIndex(function (id, i) { return p.html[p.ids.indexOf(id)] !== n.html[i]; }));
      n.from = s && s !== slides[cur] ? slides.indexOf(s) : HI.at; n.to = s && s !== slides[cur] || all === 2 ? n.from : cur;
      push(n);
    }
    HI.at = cur; undoShow();
  }
  function flush() { if (HI.t) mark(); HI.at = cur; }
  function typed() { clearTimeout(HI.t); HI.t = setTimeout(mark, 500); undoShow(); }
  function undoShow() {
    if (ui.undo) ui.undo.setAttribute('aria-disabled', HI.pos > 0 || HI.t ? 'false' : 'true');
    if (ui.redo) ui.redo.setAttribute('aria-disabled', HI.pos < HI.list.length - 1 && !HI.t ? 'false' : 'true');
  }
  /* 적어 둔 모습 e로 바꾼다. 달라지지 않은 장은 손대지 않는다 */
  function restore(e, at) {
    var p = HI.list[HI.pos], by = {}, fresh = [], ph = D.createTextNode('');
    slides.forEach(function (s) { by[s.__id] = s; });
    var list = e.ids.map(function (id, k) {
      var s = by[id], j = p.ids.indexOf(id), t, n;
      if (s && j > -1 && p.html[j] === e.html[k]) return s;
      t = D.createElement('template'); t.innerHTML = unpack(e.html[k]);
      n = t.content.firstElementChild; n.__id = id;
      if (s) { n.__pen = s.__pen; left(s); s.replaceWith(n); by[id] = n; }
      fresh.push([n, k]); return n;
    });
    by[slides[0].__id].before(ph);
    slides.forEach(function (s) { s = by[s.__id]; if (list.indexOf(s) < 0) { left(s); s.remove(); } });
    list.forEach(function (n, k) { var b = k ? list[k - 1] : ph; if (b.nextElementSibling !== n) b.after(n); });
    ph.remove();
    slides = list;
    fresh.forEach(function (f) { slideInit(f[0]); });
    renumber();
    fresh.forEach(function (f) { if (has('math')) mathInit(f[0]); editable(f[0]); e.html[f[1]] = pack(f[0]); });
    if (e.fonts == null) deck.removeAttribute('data-fonts'); else deck.setAttribute('data-fonts', e.fonts);
    show(Math.max(0, Math.min(at, slides.length - 1)), fresh.map(function (f) { return f[0]; }));
  }
  function undo(d) {
    if (!editing) return;
    flush(); closeMenu();
    var was = HI.list[HI.pos], e = HI.list[HI.pos + d], c;
    if (!e) { toast(d < 0 ? '더 되돌릴 것이 없어요.' : '앞으로 갈 것이 없어요.'); return; }
    c = caret();
    if (ui.toast) ui.toast.remove();   /* 「지웠어요」 같은 알림은 이제 맞지 않다 */
    restore(e, d < 0 ? was.from : e.to);
    HI.pos += d; HI.at = cur;
    caret(c); undoShow();
    if (ui.ovFill) ui.ovFill();
  }
  /* 고치던 글 상자와 고른 글자. 되돌린 뒤에도 같은 자리에서 이어서 고친다 */
  function caret(c) {
    var s = W.getSelection(), n, r, bx, w, a, z, L;
    if (c === undefined) {
      if (!edEl || !D.contains(edEl) || !edEl.contains(D.activeElement) || !s.rangeCount || !edEl.contains(s.anchorNode)) return null;
      r = s.getRangeAt(0); n = D.createRange(); n.selectNodeContents(edEl); n.setEnd(r.startContainer, r.startOffset);
      return { id: slides[cur].__id, box: $$('[contenteditable="true"]', slides[cur]).indexOf(edEl), a: n.toString().length, n: r.toString().length };
    }
    edEl = null; edRange = null;
    bx = c && slides[cur].__id === c.id && $$('[contenteditable="true"]', slides[cur])[c.box];
    if (!bx) { edShow(); return; }
    bx.focus({ preventScroll: true });
    r = D.createRange(); r.selectNodeContents(bx); r.collapse(false);
    w = D.createTreeWalker(bx, 4); a = c.a; z = c.a + c.n;
    for (n = w.nextNode(), L = 0; n; n = w.nextNode()) {
      if (a >= L && a <= L + n.length) r.setStart(n, a - L);
      if (z >= L && z <= L + n.length) { r.setEnd(n, z - L); break; }
      L += n.length;
    }
    s.removeAllRanges(); s.addRange(r);
  }
  function editable(root) {
    $$(ESEL, root).forEach(function (e) {
      if (e.closest('[data-se],.se-ui,.handout') || e.querySelector(ESEL) || !e.closest('.slide')) return;
      if (e.matches('.blank') || !e.textContent.trim()) return;
      e.setAttribute('contenteditable', 'true'); e.setAttribute('spellcheck', 'false');
    });
  }
  function edit() {
    if (!has('edit')) return;
    if (editing) { editEnd(true); return; }
    close(); if (pen.on) penToggle();
    if (pend) { clearTimeout(pendT); pend(); }   /* 넘기던 장이 있으면 다 넘기고 시작한다 */
    settle(); titleJoin();
    editing = true; edEl = null; edRange = null;
    setSteps(slides[cur], stepsOf(slides[cur]).length); counts(slides[cur]);
    if (!HI.list.length) push(shot()); else mark(null, 2);   /* 고치기를 끄고 넣은 사진도 한 단계로 남는다 */
    HI.base = HI.list[HI.pos]; HI.at = cur; HI.dirty = dirty;
    deck.classList.add('se-editing');
    editable(deck);
    editBar();
    fit(); landed(slides[cur]); partLater();
    if (ui.editBtn) ui.editBtn.setAttribute('aria-pressed', 'true');
  }
  function editEnd(keep) {
    if (!editing) return;
    flush();
    var base = HI.base, off = !keep && !same(HI.list[HI.pos], base), n;
    if (keep) { if (!same(HI.list[HI.pos], base)) dirty = true; countsKeep(); HI.list[HI.pos].html = shot().html; }
    if (off) {   /* 취소도 한 단계다. 잘못 눌러도 다시 고치기를 켜고 되돌리면 살아난다 */
      n = { ids: base.ids.slice(), html: base.html.slice(), fonts: base.fonts, from: cur };
      restore(n, cur); n.to = cur; push(n); dirty = HI.dirty;
      toast('고친 것을 모두 취소했어요. 다시 살리려면 「고치기」를 켜고 「되돌리기」를 누르세요.', 6000);
    }
    editing = false; closeMenu(); partTools();
    deck.classList.remove('se-editing');
    $$('[contenteditable]', deck).forEach(function (e) { e.removeAttribute('contenteditable'); e.removeAttribute('spellcheck'); });
    $$('.se-ed-on', deck).forEach(function (e) { e.classList.remove('se-ed-on'); });
    if (ui.editbar) { ui.editbar.remove(); ui.editbar = null; ui.edSize = ui.edPos = ui.undo = ui.redo = null; }
    if (ui.editBtn) ui.editBtn.setAttribute('aria-pressed', 'false');
    edEl = null; edRange = null;
    slides.forEach(titleFx); if (has('math')) mathInit();
    fit(); fitAll();
  }
  /* 글씨 모양: 글자를 끌어서 골랐으면 그 글자만, 아니면 지금 고치는 글 상자 전체에 입힌다 */
  function unwrap(n) { n.replaceWith.apply(n, Array.prototype.slice.call(n.childNodes)); }
  function edTarget(inline) {
    if (!edEl || !D.contains(edEl)) { toast('먼저 고칠 글자를 눌러 주세요.'); return null; }
    var r = edRange;
    if (inline && r && !r.collapsed && edEl.contains(r.commonAncestorContainer)) {
      var c = r.commonAncestorContainer, p = c.nodeType === 1 ? c : c.parentElement;
      if (p && p !== edEl && p.matches('span[data-f]') && r.toString() === p.textContent) return p;
      if (r.toString() === edEl.textContent) return edEl;
      var sp = D.createElement('span');
      sp.setAttribute('data-f', '');
      try { sp.append(r.extractContents()); r.insertNode(sp); } catch (e) { return edEl; }
      var s = W.getSelection(), nr = D.createRange();
      nr.selectNodeContents(sp); s.removeAllRanges(); s.addRange(nr); edRange = nr.cloneRange();
      return sp;
    }
    return edEl;
  }
  function fmt(prop, val, inline) {
    var t = edTarget(inline);
    if (!t) return;
    if (val == null || val === '') t.style.removeProperty(prop); else t.style.setProperty(prop, String(val));
    if (!t.getAttribute('style')) { t.removeAttribute('style'); if (t !== edEl && t.matches('span[data-f]')) unwrap(t); }
    edShow(); fitAll([slides[cur]]);
  }
  function edFace(i) {
    var f = FACES[i];
    if (f[2]) {
      gfont(f[2]);
      var list = (deck.getAttribute('data-fonts') || '').split(/\s+/).filter(Boolean);
      if (list.indexOf(f[2]) < 0) { list.push(f[2]); deck.setAttribute('data-fonts', list.join(' ')); }
    }
    fmt('font-family', f[1], true);
    fmt('letter-spacing', '-.02em', true);   /* 테마가 제 글꼴에 맞춰 좁혀 둔 글자 사이를 푼다 */
  }
  function edSize(d) {
    var t = edTarget(true);
    if (!t) return;
    var px = parseFloat(W.getComputedStyle(t).fontSize) || 36;
    t.style.fontSize = Math.max(16, Math.min(400, Math.round(px * (d > 0 ? 1.1 : 1 / 1.1)))) + 'px';
    edShow(); fitAll([slides[cur]]);
  }
  function edMark() {
    if (!edEl || !D.contains(edEl)) { toast('먼저 고칠 글자를 눌러 주세요.'); return; }
    var r = edRange;
    if (!r || r.collapsed || !edEl.contains(r.commonAncestorContainer)) { toast('형광펜을 칠할 글자를 끌어서 고른 뒤 눌러 주세요.'); return; }
    var c = r.commonAncestorContainer, m = (c.nodeType === 1 ? c : c.parentElement).closest('mark');
    if (m && edEl.contains(m)) { unwrap(m); edRange = null; return; }
    m = D.createElement('mark');
    try { m.append(r.extractContents()); r.insertNode(m); } catch (e) { return; }
    $$('mark', m).forEach(unwrap);
    var s = W.getSelection(), nr = D.createRange();
    nr.selectNodeContents(m); s.removeAllRanges(); s.addRange(nr); edRange = nr.cloneRange();
  }
  function edReset() {
    if (!edEl || !D.contains(edEl)) { toast('먼저 고칠 글자를 눌러 주세요.'); return; }
    FSTY.forEach(function (p) { edEl.style.removeProperty(p); });
    if (!edEl.getAttribute('style')) edEl.removeAttribute('style');
    $$('span[data-f]', edEl).forEach(unwrap);
    edRange = null; edShow(); fitAll([slides[cur]]);
  }
  function edShow() {
    if (!ui.edSize) return;
    var t = edEl && D.contains(edEl) ? edEl : null;
    if (t && edRange) { var c = edRange.startContainer, p = c.nodeType === 1 ? c : c.parentElement; if (p && t.contains(p)) t = p; }
    ui.edSize.textContent = t ? String(Math.round(parseFloat(W.getComputedStyle(t).fontSize))) : '–';
  }
  function edPick() {
    if (!editing) return;
    var s = W.getSelection();
    if (!s || !s.rangeCount) return;
    var n = s.anchorNode, e = n && (n.nodeType === 1 ? n : n.parentElement), host = e && e.closest && e.closest('[contenteditable="true"]');
    if (!host || !deck.contains(host) || host.closest('.se-ui')) return;
    if (edEl !== host) { flush(); if (edEl) edEl.classList.remove('se-ed-on'); host.classList.add('se-ed-on'); }
    edEl = host; edRange = s.getRangeAt(0).cloneRange(); edShow();
  }
  /* 막대와 펼침 목록 */
  function keepSel(e) { e.preventDefault(); }
  function closeMenu() { if (ui.menu) { ui.menu.remove(); ui.menu = null; ui.menuBy = null; } }
  function menu(by, items, extra) {
    if (ui.menuBy === by) { closeMenu(); return; }
    closeMenu();
    var m = h('div', { class: 'se-menu se-ui', role: 'menu' }, items.map(function (it) {
      if (!it) return h('hr');
      var b = h('button', { type: 'button', role: 'menuitem', text: it[0], onmousedown: keepSel, onclick: function (e) { e.stopPropagation(); closeMenu(); flush(); it[1](); mark(); } });
      if (it[2]) b.style.cssText = it[2];
      return b;
    }), extra || null);
    deck.append(m);
    var r = by.getBoundingClientRect(), d = deck.getBoundingClientRect();
    m.style.left = Math.max(8, Math.min(r.left - d.left, d.width - m.offsetWidth - 8)) + 'px';
    m.style.top = (r.bottom - d.top + 6) + 'px';
    m.style.maxHeight = Math.max(160, d.height - (r.bottom - d.top) - 22) + 'px';
    ui.menu = m; ui.menuBy = by;
  }
  function colorMenu(by) {
    var cs = W.getComputedStyle(deck), g = function (k) { return cs.getPropertyValue(k).trim(); };
    var list = [g('--ink'), g('--ink-2'), g('--accent-ink'), g('--accent'), g('--accent-2'), '#111111', '#FFFFFF', '#E5332A', '#F28A1E', '#F2B705', '#1E9E5A', '#1F6FE0', '#7A4FD6']
      .filter(function (c, i, a) { return c && a.indexOf(c) === i; });
    menu(by, [['처음 색으로', function () { fmt('color', '', true); }]], h('div', { class: 'se-menu-sw' }, list.map(function (c) {
      var s = h('button', { type: 'button', 'aria-label': '글자색 ' + c, title: c, onmousedown: keepSel, onclick: function (e) { e.stopPropagation(); closeMenu(); flush(); fmt('color', c, true); mark(); } });
      s.style.background = c;
      return s;
    })));
  }
  function editBar() {
    function eb(label, fn, o) {
      o = o || {};
      var b = h('button', { type: 'button', class: 'se-eb' + (o.cls ? ' ' + o.cls : ''), html: (o.ico ? svg(o.ico) : '') + (label ? '<span>' + label + '</span>' : ''), 'aria-label': o.aria || null, title: o.title || o.aria || null,
        onmousedown: keepSel, onclick: function (e) { e.stopPropagation(); if (o.raw) { fn(b); return; } flush(); fn(b); mark(); } });
      if (o.dd) b.setAttribute('aria-haspopup', 'menu');
      return b;
    }
    function grp(label) { return h('span', { class: 'se-eb-g', role: 'group', 'aria-label': label }, Array.prototype.slice.call(arguments, 1)); }
    ui.edSize = h('b', { class: 'se-eb-n', title: '글씨 크기', text: '–' });
    ui.edPos = eb((cur + 1) + ' / ' + N, overview, { raw: 1, cls: 'pos', title: '전체 보기 (장 고르기 · 지우기)' });
    ui.undo = eb('되돌리기', function () { undo(-1); }, { raw: 1, ico: 'undo', cls: 'ic un', aria: '되돌리기 (Ctrl+Z)' });
    ui.redo = eb('앞으로', function () { undo(1); }, { raw: 1, ico: 'redo', cls: 'ic un', aria: '앞으로 가기 (Ctrl+Y)' });
    ui.editbar = h('div', { class: 'se-editbar se-ui', role: 'toolbar', 'aria-label': '고치기' },
      grp('되돌리기', ui.undo, ui.redo),
      grp('장 넘기기', eb('‹', prev, { raw: 1, aria: '앞 장' }), ui.edPos, eb('›', next, { raw: 1, aria: '다음 장' })),
      grp('글씨',
        eb('글씨체', function (b) {
          FACES.forEach(function (f) { gfont(f[2]); });
          menu(b, [['처음대로', function () { fmt('font-family', '', true); }]].concat(FACES.map(function (f, i) { return [f[0], function () { edFace(i); }, 'font-weight:400;font-size:' + (i > 7 ? 22 : 18) + 'px;font-family:' + f[1]]; })));
        }, { dd: 1, cls: 'dd' }),
        eb('가', function () { edSize(-1); }, { aria: '글씨 작게', cls: 'sm' }), ui.edSize, eb('가', function () { edSize(1); }, { aria: '글씨 크게', cls: 'lg' }),
        eb('두께', function (b) { menu(b, [['처음대로', function () { fmt('font-weight', '', true); }]].concat(WEIGHTS.map(function (w) { return [w[0], function () { fmt('font-weight', w[1], true); }, 'font-weight:' + w[1]]; }))); }, { dd: 1, cls: 'dd' }),
        eb('색', colorMenu, { dd: 1, cls: 'dd', aria: '글자색' }),
        eb('형광펜', edMark, { title: '끌어서 고른 글자에 형광펜을 칠하거나 지워요' }),
        eb('정렬', function (b) { menu(b, [['왼쪽', function () { fmt('text-align', 'left'); }], ['가운데', function () { fmt('text-align', 'center'); }], ['오른쪽', function () { fmt('text-align', 'right'); }], ['처음대로', function () { fmt('text-align', ''); }]]); }, { dd: 1, cls: 'dd' }),
        eb('처음 모양', edReset, { title: '이 글 상자의 글씨 모양을 처음으로 되돌려요' })),
      grp('장',
        eb('장 넣기', function (b) { menu(b, NEW.map(function (n) { return [n[0], function () { addSlide(n[1], cur + 1); }]; })); }, { dd: 1, cls: 'dd', title: '이 장 뒤에 새 장을 넣어요' }),
        eb('장 정리', function (b) { menu(b, [['이 장 복사', function () { addSlide(slideHtml(slides[cur]), cur + 1); }], ['앞으로 옮기기', function () { moveSlide(-1); }], ['뒤로 옮기기', function () { moveSlide(1); }]]); }, { dd: 1, cls: 'dd' }),
        eb('<i>이 장 </i>지우기', function () { delSlide(cur); }, { ico: 'trash', cls: 'ic', aria: '이 장 지우기' })),
      grp('끝내기', uibtn('저장', function () { editEnd(true); save(); }, 'pri'), uibtn('취소', function () { editEnd(false); })));
    deck.append(ui.editbar); undoShow();
  }
  /* ── 글이 아닌 것 고치기: 그래프·큰 숫자·정답·빈칸·QR 주소·코드·시간·번호·투표 ── */
  var PARTS = [['.chart', '그래프 고치기', chartEdit], ['.stats', '숫자 고치기', statEdit], ['.quiz:not(.short)', '정답 고치기', quizEdit], ['.blank', '빈칸 고치기', blankEdit],
    ['.qr', '주소 고치기', qrEdit], ['pre.code', '코드 고치기', codeEdit], ['.timer', '시간 고치기', timerEdit], ['.picker', '번호 고치기', pickerEdit], ['.tally', '보기 고치기', tallyEdit]], partT = 0;
  function partTools() {
    clearTimeout(partT);
    $$('.se-part-btn', deck).forEach(function (b) { b.remove(); });
    if (!editing || !slides[cur]) return;
    var s = slides[cur], S = s.getBoundingClientRect(), k = S.width / W0 || 1;
    PARTS.forEach(function (p) {
      $$(p[0], s).forEach(function (e) {
        var r = e.getBoundingClientRect(), mid = e.matches('.blank'), b;
        if (r.width < 4) return;
        b = h('button', { type: 'button', class: 'se-part-btn se-ui' + (mid ? ' mid' : ''), text: p[1], onclick: function (ev) { ev.stopPropagation(); p[2](e); } });
        b.style.left = Math.min(W0 - 24, ((mid ? (r.left + r.right) / 2 : r.right) - S.left) / k).toFixed(0) + 'px';
        b.style.top = Math.max(84, (r.top - S.top) / k - 10).toFixed(0) + 'px';
        s.append(b);
      });
    });
  }
  function partLater() { if (!editing) return; partTools(); partT = setTimeout(partTools, 1100); }   /* 장이 자리를 잡은 뒤 한 번 더 */
  function fld(label, e, cls) { return h('label', { class: 'se-fld' + (cls ? ' ' + cls : '') }, h('span', { text: label }), e); }
  function txt(v, label, o) { return h('input', { type: (o && o.type) || 'text', class: 'se-pi', value: v == null ? '' : String(v), 'aria-label': label, placeholder: (o && o.ph) || null, inputmode: (o && o.im) || null, min: o && o.min, max: o && o.max }); }
  function isNum(s) { return /^-?\d+(\.\d+)?$/.test(s); }
  /* 내용을 갈아 끼우고 처음부터 다시 만든다 */
  function renew(e, init) { var n = scrub(e.cloneNode(true)); e.replaceWith(n); init(n); if (editing) editable(n); return n; }
  function partAsk(title, hint, body, apply) {
    var msg = h('p', { class: 'se-pf-msg', role: 'status' });
    var form = h('form', { novalidate: true, onsubmit: function (e) {
      e.preventDefault();
      flush();
      var bad = apply();
      if (bad) { msg.textContent = bad; return; }
      close(); fitAll([slides[cur]]); partLater(); mark();
    } }, body, msg, h('div', { class: 'se-row' }, h('button', { type: 'submit', class: 'se-ui-btn pri', text: '바꾸기' }), uibtn('닫기', close)));
    var p = h('div', { class: 'se-panel se-part se-ui', role: 'dialog', 'aria-modal': 'true', 'aria-label': title }, h('h2', { text: title }), hint ? h('p', { text: hint }) : null, form);
    var ov = h('div', { class: 'se-ov', onclick: function (e) { if (e.target === ov) close(); } }, p);
    open('part', ov);
    var f = $('input,select,textarea', p); if (f) f.focus();
  }
  function chartEdit(c) {
    var type = c.getAttribute('data-type') || 'bar', names = (c.getAttribute('data-series') || '').split(',').map(function (s) { return s.trim(); });
    var data = $$('.bar', c).map(function (b) { return [b.getAttribute('data-label') || '', (b.getAttribute('data-value') || '').split(','), b.classList.contains('hl') && !b.classList.contains('is-auto')]; });
    var S = data.reduce(function (n, r) { return Math.max(n, r[1].length); }, 1), i;
    var KIND = type === 'combo' ? [['combo', '막대와 꺾은선']] : S > 1 ? [['column', '세로 막대'], ['line', '꺾은선']] : [['bar', '가로 막대'], ['column', '세로 막대'], ['line', '꺾은선'], ['ratio', '띠'], ['pie', '원']];
    var kind = h('select', { class: 'se-pi', 'aria-label': '모양' }, KIND.map(function (k) { return h('option', { value: k[0], text: k[1] }); }));
    var unit = txt(c.getAttribute('data-unit'), '단위', { ph: type === 'combo' ? 'mm,℃' : '예: 명' });
    kind.value = type;
    var head = [h('span', { text: '이름' })], ser = [];
    for (i = 0; i < S; i++) { if (S > 1) { ser.push(txt(names[i] || '', (i + 1) + '번 계열 이름')); head.push(ser[i]); } else head.push(h('span', { text: '값' })); }
    var box = h('div', { class: 'se-prs' }, h('div', { class: 'se-pr hd' }, head, h('span', { text: '강조' }), h('span')));
    box.style.setProperty('--n', S);
    function row(r) {
      var hl = h('input', { type: 'checkbox', 'aria-label': '강조', onchange: function () { if (hl.checked) $$('input[type=checkbox]', box).forEach(function (x) { if (x !== hl) x.checked = false; }); } });
      hl.checked = !!r[2];
      var e = h('div', { class: 'se-pr it' }, txt(r[0], '이름'), Array.apply(null, Array(S)).map(function (_, k) { return txt((r[1][k] || '').trim(), '값', { im: 'decimal' }); }), hl,
        h('button', { type: 'button', class: 'se-px-x', 'aria-label': '이 줄 지우기', text: '×', onclick: function () { e.remove(); } }));
      box.append(e); return e;
    }
    data.forEach(row);
    partAsk('그래프 고치기', '', [h('div', { class: 'se-flds' }, fld('모양', kind), fld('단위', unit)), box, uibtn('줄 더하기', function () { $('input', row(['', [], false])).focus(); }, 'add')], function () {
      var rows = [], bad = '';
      $$('.se-pr.it', box).forEach(function (e) {
        var f = $$('.se-pi', e).map(function (x) { return x.value.trim(); }), v = f.slice(1).map(function (x) { return x.replace(/[,\s]/g, ''); });
        if (!f.join('')) return;
        if (!v.some(isNum) || v.some(function (x) { return x && !isNum(x); })) bad = '값에는 숫자만 적어 주세요.';
        rows.push([f[0], v.join(','), $('input[type=checkbox]', e).checked]);
      });
      if (bad || !rows.length) return bad || '한 줄 이상 적어 주세요.';
      scrub(c); c.textContent = '';
      rows.forEach(function (r) { var b = D.createElement('div'); b.className = 'bar' + (r[2] ? ' hl' : ''); b.setAttribute('data-value', r[1]); b.setAttribute('data-label', r[0]); c.append(b); });
      c.setAttribute('data-type', kind.value);
      if (unit.value.trim()) c.setAttribute('data-unit', unit.value.trim()); else c.removeAttribute('data-unit');
      if (S > 1) c.setAttribute('data-series', ser.map(function (x) { return x.value.replace(/,/g, ' ').trim(); }).join(','));
      chartInit(c);
    });
  }
  function statEdit(b) {
    var es = $$('.stat', b).map(function (s) { return s.firstElementChild; }).filter(function (e) { return e && !e.classList.contains('label'); });
    var box = h('div', { class: 'se-prs' }, h('div', { class: 'se-pr two hd' }, h('span', { text: '숫자' }), h('span', { text: '단위' })), es.map(function (e) {
      return h('div', { class: 'se-pr two it' }, txt(e.__fin || e.textContent.trim(), '숫자'), txt(e.getAttribute('data-unit'), '단위', { ph: '예: %' }));
    }));
    partAsk('숫자 고치기', '', box, function () {
      $$('.se-pr.it', box).forEach(function (r, i) {
        var e = es[i], f = $$('.se-pi', r).map(function (x) { return x.value.trim(); }), v = f[0].replace(/[,\s]/g, '');
        if (!f[0]) return;
        clearInterval(e.__iv); e.__fin = null; e.textContent = f[0];
        if (e.classList.contains('count') && isNum(v)) { e.setAttribute('data-to', v); finOf(e); e.textContent = e.__fin; } else e.removeAttribute('data-to');
        if (f[1]) e.setAttribute('data-unit', f[1]); else e.removeAttribute('data-unit');
      });
    });
  }
  function quizEdit(q) {
    var ans = (q.getAttribute('data-answer') || '').trim(), ox = q.classList.contains('ox');
    if (q.classList.contains('initials')) {
      var a = txt(ans, '정답'), t = txt(q.getAttribute('data-hint'), '초성'), own = t.value !== cho(ans);
      a.addEventListener('input', function () { if (!own) t.value = cho(a.value.trim()); });
      t.addEventListener('input', function () { own = true; });
      partAsk('정답 고치기', '', h('div', { class: 'se-flds' }, fld('정답', a), fld('초성', t)), function () {
        if (!a.value.trim()) return '정답을 적어 주세요.';
        q.setAttribute('data-answer', a.value.trim()); q.setAttribute('data-hint', t.value.trim() || cho(a.value.trim())); renew(q, quizInit);
      });
      return;
    }
    var L = ox ? [['O', 'O 맞아요'], ['X', 'X 아니에요']] : $$('.opts > li', q).map(function (l, i) { return [String(i + 1), (i + 1) + '. ' + l.textContent.trim()]; });
    var box = h('div', { class: 'se-pr1' }, L.map(function (x) {
      var r = h('input', { type: 'radio', name: 'se-ans', value: x[0] }); r.checked = x[0].toUpperCase() === ans.toUpperCase();
      return h('label', null, r, h('span', { text: x[1] }));
    }));
    partAsk('정답 고치기', '', box, function () {
      var v = $('input:checked', box);
      if (!v) return '정답을 골라 주세요.';
      q.setAttribute('data-answer', v.value); renew(q, quizInit);
    });
  }
  function cho(s) { return Array.from(s).map(function (ch) { var n = ch.charCodeAt(0) - 0xAC00; return n >= 0 && n < 11172 ? 'ㄱㄲㄴㄷㄸㄹㅁㅂㅃㅅㅆㅇㅈㅉㅊㅋㅌㅍㅎ'[Math.floor(n / 588)] : ch; }).join(''); }
  function blankEdit(b) {
    var a = txt(b.getAttribute('data-answer'), '빈칸에 들어갈 말');
    partAsk('빈칸 고치기', '', fld('빈칸에 들어갈 말', a), function () { if (!a.value.trim()) return '들어갈 말을 적어 주세요.'; b.setAttribute('data-answer', a.value.trim()); renew(b, blankInit); });
  }
  function qrEdit(q) {
    var a = txt(q.getAttribute('data-url'), '주소', { type: 'url', ph: 'https://…' });
    partAsk('QR 주소 고치기', '', fld('학생이 열 주소', a), function () {
      var u = a.value.trim();
      if (!/^https?:\/\/\S+\.\S+/i.test(u)) return 'https://로 시작하는 주소를 적어 주세요.';
      q.setAttribute('data-url', u); renew(q, qrInit);
    });
  }
  function codeEdit(p) {
    var a = h('textarea', { class: 'se-pi', rows: 12, spellcheck: 'false', 'aria-label': '코드' }); a.value = scrub(p.cloneNode(true)).textContent;
    partAsk('코드 고치기', '', a, function () { if (!a.value.trim()) return '코드를 적어 주세요.'; p.textContent = a.value; renew(p, codeInit); });
  }
  function timerEdit(t) {
    var a = txt(+((parseInt(t.getAttribute('data-sec'), 10) || 180) / 60).toFixed(2), '분', { im: 'decimal' });
    partAsk('시간 고치기', '', fld('몇 분', a), function () { var m = parseFloat(a.value); if (!(m > 0 && m <= 600)) return '분을 숫자로 적어 주세요.'; t.setAttribute('data-sec', Math.round(m * 60)); renew(t, timerInit); });
  }
  function pickerEdit(p) {
    var a = txt(p.getAttribute('data-min') || 1, '첫 번호', { im: 'numeric' }), z = txt(p.getAttribute('data-max') || 30, '끝 번호', { im: 'numeric' });
    partAsk('번호 고치기', '', h('div', { class: 'se-flds' }, fld('첫 번호', a), fld('끝 번호', z)), function () {
      if (!/^\d+$/.test(a.value.trim()) || !/^\d+$/.test(z.value.trim())) return '번호를 숫자로 적어 주세요.';
      p.setAttribute('data-min', a.value.trim()); p.setAttribute('data-max', z.value.trim()); renew(p, pickerInit);
    });
  }
  function tallyEdit(t) {
    var a = h('textarea', { class: 'se-pi', rows: 5, 'aria-label': '보기' }); a.value = (t.getAttribute('data-options') || '찬성,반대').split(',').map(function (s) { return s.trim(); }).join('\n');
    partAsk('보기 고치기', '한 줄에 하나씩 적어 주세요.', a, function () {
      var o = a.value.split('\n').map(function (s) { return s.replace(/,/g, ' ').trim(); }).filter(Boolean);
      if (o.length < 2) return '보기를 두 줄 이상 적어 주세요.';
      t.setAttribute('data-options', o.join(',')); renew(t, tallyInit);
    });
  }
  /* 장 넣기·복사·옮기기·지우기 */
  function show(i, list) {
    slides.forEach(function (s) { s.classList.remove('is-active', 'is-leaving', 'is-entering'); s.setAttribute('aria-hidden', 'true'); });
    cur = -1;
    go(i, { instant: true });
    fitAll(list);
  }
  function addSlide(markup, at) {
    var t = D.createElement('template');
    t.innerHTML = markup;
    var sec = t.content.firstElementChild;
    if (!sec) return;
    if (at > 0) slides[at - 1].after(sec); else slides[0].before(sec);
    slides.splice(at, 0, sec);
    slideInit(sec); renumber(); if (has('math')) mathInit(sec);
    if (editing) editable(sec);
    show(at, [sec]);
  }
  function moveSlide(d) {
    var to = cur + d, s = slides[cur];
    if (to < 0 || to >= N) { toast(d < 0 ? '맨 앞 장이에요.' : '맨 뒤 장이에요.'); return; }
    if (d < 0) slides[to].before(s); else slides[to].after(s);
    slides.splice(cur, 1); slides.splice(to, 0, s);
    renumber(); show(to, []);
  }
  function delSlide(at) {
    if (N < 2) { toast('마지막 한 장은 지울 수 없어요.'); return; }
    var s = slides[at], to = at < cur ? cur - 1 : Math.min(cur, N - 2);
    HI.at = at;
    left(s); s.remove(); slides.splice(at, 1);
    renumber(); show(to, []);
    toast((at + 1) + '번째 장을 지웠어요. 「되돌리기」를 누르면 돌아와요.');
  }
  /* 엔진이 붙인 것을 떼어 내고 처음 받은 모양의 HTML로 되돌린다 */
  function scrub(r) {
    $$('[data-se]', r).forEach(function (n) {
      var t = n.getAttribute('data-se');
      if (!n.parentNode) return;
      if (t === 'wrap') n.replaceWith.apply(n, Array.prototype.slice.call(n.childNodes));
      else if (t === 'math') n.replaceWith(n.getAttribute('data-se-src') || '');
      else n.remove();
    });
    [r].concat($$('*', r)).forEach(function (n) {
      var a = n.getAttribute('data-se-a');
      if (a) { a.split(' ').forEach(function (x) { n.removeAttribute(x); }); n.removeAttribute('data-se-a'); }
      Array.prototype.slice.call(n.classList).forEach(function (c) { if (/^(se-|is-|has-img|has-video)/.test(c)) n.classList.remove(c); });
      if (n.hasAttribute('class') && !n.classList.length) n.removeAttribute('class');
      n.removeAttribute('contenteditable'); n.removeAttribute('spellcheck');
      if (n.hasAttribute('style')) {
        var keep = (n.getAttribute('style') || '').split(';').filter(function (d) { d = d.trim(); return d && !/^(--se-|view-transition-name)/.test(d); }).join(';').trim();
        if (keep) n.setAttribute('style', keep); else n.removeAttribute('style');
      }
    });
    r.normalize();
    return r;
  }
  function settle() {
    if (editing) { countsKeep(); return; }
    $$('.count[data-to]', deck).forEach(function (e) { finOf(e); if (e.__fin != null) { clearInterval(e.__iv); e.textContent = e.__fin; } });
  }
  /* 고치는 동안 바뀐 숫자를 다 올라간 값과 data-to에 옮겨 적는다 (숫자가 아니게 바꾸면 올라가는 움직임을 뺀다) */
  function countsKeep(soft) {
    $$('.count[data-to]', deck).forEach(function (e) {
      var t = e.textContent.trim(), v = t.replace(/,/g, '');
      if (e.__fin == null || t === e.__fin) return;
      if (/^-?\d+(\.\d+)?$/.test(v)) { e.setAttribute('data-to', v); e.__fin = t; e.__grp = /,/.test(t); }
      else if (!soft) { e.removeAttribute('data-to'); e.__fin = null; }   /* 치는 중(soft)에는 숫자를 지웠다 다시 쓸 수 있으니 기다린다 */
    });
  }
  function slideHtml(s) { return unpack(pack(s)); }
  function clean() {
    settle();
    return '<!doctype html>\n' + scrub(html.cloneNode(true)).outerHTML;
  }
  function save() {
    var a = h('a', { href: URL.createObjectURL(new Blob([clean()], { type: 'text/html;charset=utf-8' })), download: (D.title || 'slides').replace(/[\\/:*?"<>|]/g, '_') + '.html' });
    D.body.append(a); a.click();
    setTimeout(function () { URL.revokeObjectURL(a.href); a.remove(); }, 2000);
    dirty = false;
    var big = [];
    $$('.img-slot[data-video]', deck).forEach(function (f) { var v = f.getAttribute('data-video'); if (VB[v] && big.indexOf(v) < 0) big.push(v); });
    if (big.length) toast('저장했어요. 영상 「' + big.join('」, 「') + '」 파일은 저장한 슬라이드와 같은 폴더에 두세요.', 9000);
    else toast('고친 파일을 내려받았어요. 다음부터는 이 파일로 발표하세요.');
  }

  /* ── 사진·영상 칸 ── */
  var hoverSlot = null, VB = {}; /* VB: 이번에 고른 큰 영상 파일의 임시 주소 (파일 이름 → blob 주소) */
  function ytId(u) { var m = /(?:youtu\.be\/|youtube(?:-nocookie)?\.com\/(?:watch\?(?:[^#\s]*&)?v=|embed\/|shorts\/|live\/))([\w-]{11})/.exec(u || ''); return m ? m[1] : ''; }
  function ytAt(u) { var m = /[?&#](?:t|start)=(?:(\d+)h)?(?:(\d+)m)?(\d+)?/.exec(u || ''); return m ? (+m[1] || 0) * 3600 + (+m[2] || 0) * 60 + (+m[3] || 0) : 0; }
  function slotInit(f) {
    var img = $('img', f), hint = f.getAttribute('data-hint') || '', bg = f.classList.contains('bg'), vbox = null;
    var input = h('input', { type: 'file', accept: bg ? 'image/*' : 'image/*,video/*', hidden: true, onchange: function () { if (input.files[0]) put(input.files[0]); input.value = ''; } });
    var pick = function (e) { if (e) e.stopPropagation(); input.click(); };
    var canFind = deck.getAttribute('data-photo-search') !== 'off' && !!W.fetch;
    var find = function (e) { if (e) e.stopPropagation(); photoFind(f, hint); };
    var link = function (e) { if (e) e.stopPropagation(); videoAsk(f); };
    var b = h('div', { class: 'se-slot-btn', onclick: pick,
      html: svg('image') + '<span>' + (bg ? '사진을' : '사진이나 영상을') + ' 끌어다 놓거나 아래에서 고르세요</span>' + (hint ? '<small>' + (/^영상/.test(hint) ? '' : '찾을 사진: ') + esc(hint) + '</small>' : '') },
      h('span', { class: 'se-slot-acts' },
        h('button', { type: 'button', text: bg ? '내 사진 고르기' : '내 사진·영상 고르기', 'aria-label': (bg ? '내 사진 고르기' : '내 사진·영상 고르기') + (hint ? ': ' + hint : ''), onclick: pick }),
        canFind ? h('button', { type: 'button', class: 'pri', text: '사진 찾기', onclick: find }) : null,
        bg ? null : h('button', { type: 'button', text: '유튜브 영상', onclick: link })));
    var tools = h('div', { class: 'se-slot-tools se-ui' },
      canFind ? h('button', { type: 'button', text: '찾기', 'aria-label': '사진 찾기', onclick: find }) : null,
      h('button', { type: 'button', text: '바꾸기', onclick: pick }),
      bg ? null : h('button', { type: 'button', text: '유튜브', 'aria-label': '유튜브 영상 넣기', onclick: link }),
      h('button', { type: 'button', text: '지우기', onclick: function (e) { e.stopPropagation(); flush(); if (img) img.removeAttribute('src'); f.removeAttribute('data-video'); credit(''); render(); touch(); } }));
    var cr = h('small', { class: 'se-slot-credit', text: f.getAttribute('data-credit') || '' });
    f.append(b, tools, cr, input);
    function touch() { dirty = true; mark(f.closest('.slide')); }
    function credit(t) { if (t) f.setAttribute('data-credit', t); else f.removeAttribute('data-credit'); cr.textContent = t; }
    if (W.ResizeObserver) new W.ResizeObserver(function () { var hh = f.clientHeight; if (hh) f.classList.toggle('is-sm', hh < 400); }).observe(f);
    /* 영상: data-video(유튜브 주소 · 영상 파일 주소 · 파일 안에 담은 영상)가 있으면 사진 대신 영상을 보여 준다 */
    function render() {
      var v = bg ? '' : (f.getAttribute('data-video') || '').trim();
      if (vbox) { vbox.remove(); vbox = null; }
      f.classList.toggle('has-video', !!v);
      f.classList.toggle('has-img', !!v || !!(img && img.getAttribute('src')));
      if (!v) return;
      var id = ytId(v);
      vbox = h('div', { class: 'se-vid' });
      if (id) vbox.append(ytThumb(id, v));
      else {
        var el = h('video', { controls: true, playsinline: true, preload: 'metadata', src: (/^data:/.test(v) && f.__vurl) || VB[v] || v, 'aria-label': hint || '영상' });
        el.addEventListener('error', function () {
          if (!vbox || !vbox.contains(el)) return;
          vbox.textContent = '';
          vbox.append(h('div', { class: 'se-vid-miss', html: svg('film') + '<span>영상을 불러오지 못했어요</span><small>' +
            (/^(data:|https?:)/.test(v) ? '이 브라우저에서 재생할 수 없는 영상이에요. mp4 파일로 다시 넣어 주세요.' : '「' + esc(v) + '」 파일을 이 슬라이드 파일과 같은 폴더에 두거나, 영상을 다시 골라 주세요.') + '</small>' },
            h('button', { type: 'button', text: '영상 다시 고르기', onclick: pick })));
        });
        vbox.append(el);
      }
      f.prepend(vbox);
    }
    function ytThumb(id, v) {
      var th = h('img', { alt: '', src: 'https://i.ytimg.com/vi/' + id + '/maxresdefault.jpg' });
      var low = function () { if (!th.__low) { th.__low = 1; th.src = 'https://i.ytimg.com/vi/' + id + '/hqdefault.jpg'; } };
      th.addEventListener('load', function () { if (th.naturalWidth < 400) low(); });
      th.addEventListener('error', low);
      return h('button', { type: 'button', class: 'se-vid-play', 'aria-label': '영상 재생' + (hint ? ': ' + hint : ''), onclick: function (e) { e.stopPropagation(); ytPlay(id, ytAt(v)); } }, th, h('span', { html: svg('play') }));
    }
    function ytPlay(id, at) {
      var watch = 'https://www.youtube.com/watch?v=' + id + (at ? '&t=' + at + 's' : '');
      if (f.__ext) { W.open(watch, '_blank', 'noopener'); return; }
      var web = /^https?:$/.test(W.location.protocol);
      var fr = h('iframe', { title: hint || '영상', allow: 'autoplay; encrypted-media; picture-in-picture; fullscreen', allowfullscreen: true, referrerpolicy: 'strict-origin-when-cross-origin',
        src: web ? 'https://www.youtube-nocookie.com/embed/' + id + '?autoplay=1&rel=0&playsinline=1' + (at ? '&start=' + at : '') : (deck.getAttribute('data-yt-relay') || CDN.yt) + '?v=' + id + (at ? '&start=' + at : '') });
      var box = vbox;
      box.textContent = ''; box.append(fr);
      if (web) return;
      /* 중계 페이지가 대답하지 않으면(인터넷이 막혔거나 페이지가 없을 때) 다음부터는 새 탭으로 연다 */
      var ok = false, on = function (e) { if (e.source === fr.contentWindow && e.data === 'se-yt') ok = true; };
      W.addEventListener('message', on);
      setTimeout(function () {
        W.removeEventListener('message', on);
        if (ok || vbox !== box || !box.contains(fr)) return;
        f.__ext = 1; render();
        toast('영상을 이 칸에서 열지 못했어요. 한 번 더 누르면 새 탭에서 열려요.', 6000);
      }, 5000);
    }
    function put(file, cred) {
      if (file && /^video\//.test(file.type) && !bg) { putVideo(file); return; }
      if (!file || !/^image\//.test(file.type)) { toast(bg ? '사진 파일만 넣을 수 있어요.' : '사진이나 영상 파일만 넣을 수 있어요.'); return; }
      var fr = new FileReader();
      fr.onload = function () {
        shrink(fr.result, file, function (url) {
          flush();
          if (!img) { img = D.createElement('img'); img.alt = hint || '사진'; f.prepend(img); }
          img.src = url; f.removeAttribute('data-video'); credit(cred || ''); render();
          if (!dirty && has('edit')) toast('사진을 넣었어요. Ctrl+S를 누르면 파일로 저장돼요.');
          touch();
        });
      };
      fr.readAsDataURL(file);
    }
    function putVideo(file) {
      var name = (file.name || 'video.mp4').replace(/["<>]/g, '');
      flush();
      VB[name] = f.__vurl = URL.createObjectURL(file);   /* 되돌리면 앞 영상이 다시 나올 수 있어 지우지 않는다 */
      f.__ext = 0;
      f.setAttribute('data-video', name);
      credit(''); render(); dirty = true;
      if (file.size > VMAX) { touch(); toast('영상을 넣었어요. 큰 영상이라, 저장한 뒤에도 「' + name + '」 파일을 슬라이드와 같은 폴더에 두어야 해요.', 8000); return; }
      var fr = new FileReader();
      fr.onload = function () {
        if (f.getAttribute('data-video') !== name) return;
        f.setAttribute('data-video', fr.result); touch();
      };
      fr.readAsDataURL(file);
      toast('영상을 넣었어요. Ctrl+S를 누르면 영상까지 파일 하나로 저장돼요.', 5000);
    }
    f.__put = put;
    f.__video = function (u) { flush(); f.__ext = 0; f.__vurl = null; f.setAttribute('data-video', u); credit(''); render(); touch(); };
    f.__stop = function () {
      if (!vbox) return;
      var v = $('video', vbox);
      if (v) { try { v.pause(); } catch (e) {} } else if ($('iframe', vbox)) render();
    };
    f.addEventListener('dragover', function (e) { e.preventDefault(); f.classList.add('is-drop'); });
    f.addEventListener('dragleave', function () { f.classList.remove('is-drop'); });
    f.addEventListener('drop', function (e) {
      e.preventDefault(); f.classList.remove('is-drop');
      var u = e.dataTransfer.files[0] ? '' : (e.dataTransfer.getData('text/uri-list') || e.dataTransfer.getData('text/plain') || '').trim();
      if (u && !bg && ytId(u)) f.__video(u); else put(e.dataTransfer.files[0]);
    });
    f.addEventListener('pointerenter', function () { hoverSlot = f; });
    f.addEventListener('pointerleave', function () { if (hoverSlot === f) hoverSlot = null; });
    render();
  }
  function videoAsk(f) {
    var now = f.getAttribute('data-video') || '';
    var inp = h('input', { type: 'url', class: 'se-pf-in', value: ytId(now) ? now : '', placeholder: 'https://youtu.be/…', 'aria-label': '유튜브 영상 주소' });
    var msg = h('p', { class: 'se-pf-msg', role: 'status' });
    var form = h('form', { class: 'se-pf-form', onsubmit: function (e) {
      e.preventDefault();
      var u = inp.value.trim();
      if (!ytId(u)) { msg.textContent = '유튜브 영상 주소가 아니에요. 영상의 「공유」에서 복사한 주소를 붙여 넣어 주세요.'; return; }
      close(); f.__video(u);
      toast('영상을 넣었어요. 발표할 때 누르면 이 칸에서 재생돼요.', 5000);
    } }, inp, h('button', { type: 'submit', class: 'se-ui-btn pri', text: '넣기' }));
    var p = h('div', { class: 'se-panel se-ui', role: 'dialog', 'aria-modal': 'true', 'aria-label': '유튜브 영상 넣기' },
      h('h2', { text: '유튜브 영상 넣기' }),
      h('p', { text: '유튜브 영상 주소를 붙여 넣으세요. 인터넷이 되는 곳에서 누르면 이 칸에서 재생돼요. 주소 끝에 ?t=90처럼 적으면 그 시각(초)부터 나와요.' }),
      form, msg, h('div', { class: 'se-row' }, uibtn('닫기', close)));
    var ov = h('div', { class: 'se-ov', onclick: function (e) { if (e.target === ov) close(); } }, p);
    open('video', ov);
    inp.focus(); inp.select();
  }
  /* ── 사진 찾기: 위키미디어 공용의 자유 이용 사진을 찾아 파일 안에 담는다 ── */
  var WM = 'https://commons.wikimedia.org/w/api.php?action=query&format=json&origin=*&prop=imageinfo&iiextmetadatafilter=LicenseShortName%7CArtist';
  function plain(s) { try { return (new W.DOMParser().parseFromString(String(s), 'text/html').body.textContent || '').replace(/\s+/g, ' ').trim(); } catch (e) { return ''; } }
  function wmJson(u) { return W.fetch(u).then(function (r) { if (!r.ok) throw 0; return r.json(); }); }
  function photoFind(f, hint) {
    var en = (hint.match(/[A-Za-z][A-Za-z0-9 ,'-]{2,}/g) || []).sort(function (a, b) { return b.length - a.length; })[0];
    var seq = 0, off = 0, busy = false;
    var inp = h('input', { type: 'search', class: 'se-pf-in', value: (en || hint).trim(), placeholder: '예: water cycle, volcano, 한옥', 'aria-label': '찾을 낱말' });
    var msg = h('p', { class: 'se-pf-msg', role: 'status' });
    var grid = h('div', { class: 'se-pf-grid' });
    var more = uibtn('더 보기', function () { run(true); });
    more.hidden = true;
    var form = h('form', { class: 'se-pf-form', onsubmit: function (e) { e.preventDefault(); run(false); } }, inp, h('button', { type: 'submit', class: 'se-ui-btn pri', text: '찾기' }));
    var p = h('div', { class: 'se-panel se-pf se-ui', role: 'dialog', 'aria-modal': 'true', 'aria-label': '사진 찾기' },
      h('h2', { text: '사진 찾기' }),
      h('p', { text: '위키미디어 공용의 자유 이용 사진이에요. 고르면 사진이 파일에 담기고 출처가 함께 적혀요. 영어로 찾으면 더 많이 나와요.' }),
      form, msg, grid, h('div', { class: 'se-row' }, more, uibtn('닫기', close)));
    var ov = h('div', { class: 'se-ov', onclick: function (e) { if (e.target === ov) close(); } }, p);
    open('photo', ov, function () { seq++; });
    inp.focus(); inp.select();
    if (inp.value) run(false);
    function run(add) {
      var q = inp.value.trim(), my = ++seq;
      if (!q) { msg.textContent = '찾을 낱말을 적어 주세요.'; return; }
      if (!add) { off = 0; grid.textContent = ''; }
      more.hidden = true; msg.textContent = '찾는 중…';
      wmJson(WM + '&generator=search&gsrnamespace=6&gsrlimit=12&gsroffset=' + off + '&iiprop=url%7Cextmetadata%7Csize%7Cmime&iiurlwidth=330&gsrsearch=' + encodeURIComponent(q + ' filetype:bitmap filew:>1000'))
        .then(function (d) {
          if (my !== seq) return;
          var pages = (d.query && d.query.pages) || {};
          Object.keys(pages).map(function (k) { return pages[k]; })
            .filter(function (x) { return x.imageinfo && x.imageinfo[0] && x.imageinfo[0].thumburl && /jpe?g|png/.test(x.imageinfo[0].mime || ''); })
            .sort(function (a, b) { return (a.index || 0) - (b.index || 0); }).forEach(card);
          off = (d['continue'] && d['continue'].gsroffset) || 0;
          more.hidden = !off;
          msg.textContent = grid.children.length ? '마음에 드는 사진을 누르세요.' : '찾은 사진이 없어요. 다른 낱말(영어)로 찾아 보세요.';
        })
        .catch(function () { if (my === seq) msg.textContent = '사진을 찾지 못했어요. 인터넷 연결을 확인해 주세요.'; });
    }
    function card(pg) {
      var ii = pg.imageinfo[0], em = ii.extmetadata || {};
      var lic = em.LicenseShortName ? plain(em.LicenseShortName.value) : '', who = em.Artist ? plain(em.Artist.value) : '';
      if (who.length > 40) who = who.slice(0, 38) + '…';
      var name = pg.title.replace(/^File:/, '').replace(/\.\w+$/, '');
      var cred = '사진: ' + [who, lic, 'Wikimedia Commons'].filter(Boolean).join(' · ');
      var c = h('button', { type: 'button', class: 'se-pf-card', title: name, onclick: function () { take(pg.title, cred, c); } },
        h('img', { src: ii.thumburl, alt: name }), h('small', { text: [lic, who].filter(Boolean).join(' · ') }));
      grid.append(c);
    }
    function take(title, cred, c) {
      if (busy) return;
      busy = true;
      var my = seq;
      c.classList.add('is-busy'); msg.textContent = '사진을 넣는 중…';
      wmJson(WM + '&iiprop=url&iiurlwidth=1280&titles=' + encodeURIComponent(title))
        .then(function (d) { var pages = d.query.pages, ii = pages[Object.keys(pages)[0]].imageinfo[0]; return W.fetch(ii.thumburl || ii.url); })
        .then(function (r) { if (!r.ok) throw 0; return r.blob(); })
        .then(function (bl) { busy = false; if (my !== seq) return; close(); f.__put(bl, cred); })
        .catch(function () { busy = false; c.classList.remove('is-busy'); if (my === seq) msg.textContent = '사진을 가져오지 못했어요. 다른 사진을 골라 보세요.'; });
    }
  }
  function shrink(url, file, cb) {
    if (file.size < 600000 || /svg|gif/.test(file.type)) { cb(url); return; }
    var im = new Image();
    im.onload = function () {
      var m = Math.min(1, 1920 / Math.max(im.width, im.height)), c = D.createElement('canvas');
      c.width = Math.round(im.width * m); c.height = Math.round(im.height * m);
      c.getContext('2d').drawImage(im, 0, 0, c.width, c.height);
      try { cb(c.toDataURL('image/jpeg', 0.86)); } catch (e) { cb(url); }
    };
    im.onerror = function () { cb(url); };
    im.src = url;
  }

  /* ── 퀴즈 ── */
  function quizInit(q) {
    var ans = (q.getAttribute('data-answer') || '').trim(), kind = q.classList.contains('ox') ? 'ox' : q.classList.contains('initials') ? 'ini' : q.classList.contains('short') ? 'sa' : 'opt';
    var msg = h('span', { class: 'se-q-msg', 'aria-live': 'polite' });
    var free = kind === 'ini' || kind === 'sa', show = btn(kind === 'sa' ? '답 보기' : '정답 보기', function () { pick(ans); }, 'sm pri'), again = btn('다시', reset, 'sm');   /* free: 고를 보기가 없어 단추로 답을 연다 */
    var row = h('div', { class: 'se-q-row' }, free ? show : null, msg, again);
    var why = $('.why', q), qq = $('.q', q), items = [], box;
    if (kind === 'ox') {
      box = h('div', { class: 'se-ox' }, ['O', 'X'].map(function (v) {
        var b = h('button', { type: 'button', 'aria-label': v === 'O' ? 'O, 맞아요' : 'X, 아니에요', onclick: function () { pick(v); } }, v, h('small'));
        items.push(b); return b;
      }));
      if (qq) qq.after(box); else q.prepend(box);
    } else if (kind === 'ini') {
      box = h('p', { class: 'se-ini', text: q.getAttribute('data-hint') || '' });
      if (qq) qq.after(box); else q.prepend(box);
    } else if (kind === 'opt') {
      items = $$('.opts > li', q);
      items.forEach(function (li, i) {
        setA(li, 'role', 'button'); setA(li, 'tabindex', '0');
        li.addEventListener('click', function () { pick(String(i + 1)); });
        li.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); e.stopPropagation(); pick(String(i + 1)); } });
      });
    }
    if (why) why.before(row); else q.append(row);
    function state(done) { row.style.display = free || done ? '' : 'none'; show.style.display = done ? 'none' : ''; again.style.display = done ? '' : 'none'; }
    state(false);
    function pick(v) {
      if (editing || q.classList.contains('is-done')) return false;
      var ok = String(v).toUpperCase() === ans.toUpperCase();
      q.classList.add('is-done');
      state(true);
      if (kind === 'sa') return true;
      if (kind === 'ini') { box.textContent = ans; msg.textContent = '정답: ' + ans; return true; }
      items.forEach(function (it, i) {
        var val = kind === 'ox' ? 'OX'[i] : String(i + 1);
        var right = val.toUpperCase() === ans.toUpperCase();
        it.classList.toggle('is-right', right);
        it.classList.toggle('is-wrong', !right && val === String(v));
        if (kind === 'ox') it.lastChild.textContent = right ? '정답 ✓' : (val === String(v) ? '오답 ✕' : '');
      });
      if (ok && (T.cel || deck.getAttribute('data-motion') === 'lively')) burst(items.filter(function (it) { return it.classList.contains('is-right'); })[0]);
      msg.textContent = ok ? '✓ 정답이에요' : '✕ 아쉬워요. 정답은 ' + ans + (kind === 'opt' ? '번' : '') + '이에요';
      return true;
    }
    function reset() {
      q.classList.remove('is-done'); state(false); msg.textContent = '';
      items.forEach(function (it) { it.classList.remove('is-right', 'is-wrong'); if (kind === 'ox') it.lastChild.textContent = ''; });
      if (kind === 'ini') box.textContent = q.getAttribute('data-hint') || '';
    }
    q.__pick = kind === 'opt' ? pick : null;
    q.__peek = function (on) { q.classList.toggle('is-done', on); state(on); msg.textContent = on && kind !== 'sa' ? '정답' : ''; };   /* 해설이 나온 높이를 재려고 잠깐 편다 */
    q.__n = items.length;
  }
  function blankInit(b) {
    var a = b.getAttribute('data-answer') || '';
    b.style.setProperty('--se-n', Math.max(2, Array.from(a).length));
    setA(b, 'role', 'button'); setA(b, 'tabindex', '0'); setA(b, 'aria-label', '빈칸. 누르면 정답이 보여요');
    var tog = function (e) {
      if (editing) return;
      e.stopPropagation();
      var o = b.classList.toggle('is-open');
      b.setAttribute('aria-label', o ? '정답: ' + a : '빈칸. 누르면 정답이 보여요');
    };
    b.addEventListener('click', tog);
    b.addEventListener('keydown', function (e) { if (e.key === 'Enter' || e.key === ' ') { e.preventDefault(); tog(e); } });
  }

  /* ── 타이머·뽑기·손들기 ── */
  function timerInit(t) {
    var base = parseInt(t.getAttribute('data-sec'), 10) || 180, leftS = base, iv = 0, end = 0;
    var time = h('div', { class: 'se-t-time', role: 'timer' }), bar = h('div', { class: 'se-t-bar' }, h('i'));
    var bS = btn('시작', tog, 'pri'), bR = btn('다시', reset);
    var row = h('div', { class: 'se-t-row' }, bS, bR, [60, 180, 300, 600].map(function (s) { return btn(s / 60 + '분', function () { base = s; reset(); }, 'sm'); }));
    t.append(time, bar, row);
    function draw() {
      var s = Math.ceil(leftS);
      time.textContent = ('0' + Math.floor(s / 60)).slice(-2) + ':' + ('0' + s % 60).slice(-2);
      bar.firstChild.style.setProperty('--se-v', (leftS / base * 100) + '%');
    }
    function stop() { clearInterval(iv); iv = 0; bS.textContent = '시작'; }
    function tog() {
      if (iv) { stop(); return; }
      if (leftS <= 0) leftS = base;
      t.classList.remove('is-end');
      end = Date.now() + leftS * 1000; bS.textContent = '멈춤';
      iv = setInterval(function () {
        leftS = Math.max(0, (end - Date.now()) / 1000); draw();
        if (leftS <= 0) { stop(); t.classList.add('is-end'); time.textContent = '끝!'; }
      }, 200);
    }
    function reset() { stop(); leftS = base; t.classList.remove('is-end'); draw(); }
    draw();
  }
  function pickerInit(p) {
    var min = parseInt(p.getAttribute('data-min'), 10), max = parseInt(p.getAttribute('data-max'), 10);
    if (isNaN(min)) min = 1; if (isNaN(max)) max = 30; if (max < min) { var x = min; min = max; max = x; }
    var pool = [], done = [], iv = 0;
    var num = h('div', { class: 'se-p-num', 'aria-live': 'polite', text: '?' }), list = h('div', { class: 'se-p-list' });
    var bP = btn('뽑기', draw, 'pri'), bR = btn('초기화', reset, 'sm');
    p.append(num, h('div', { class: 'se-p-side' }, h('div', { class: 'se-t-row' }, bP, bR), list));
    function reset() { clearInterval(iv); pool = []; done = []; for (var i = min; i <= max; i++) pool.push(i); num.textContent = '?'; list.textContent = min + '번부터 ' + max + '번까지'; bP.disabled = false; }
    function show(v) { num.textContent = v; done.push(v); list.textContent = '뽑힌 번호: ' + done.join(', '); bP.disabled = !pool.length; }
    function draw() {
      if (!pool.length || iv) return;
      var v = pool.splice(Math.floor(Math.random() * pool.length), 1)[0];
      if (reduce()) { show(v); return; }
      var t0 = Date.now(); bP.disabled = true;
      iv = setInterval(function () {
        if (Date.now() - t0 > 1000) { clearInterval(iv); iv = 0; show(v); return; }
        num.textContent = min + Math.floor(Math.random() * (max - min + 1));
      }, 70);
    }
    reset();
  }
  function tallyInit(t) {
    var opts = (t.getAttribute('data-options') || '찬성,반대').split(',').map(function (s) { return s.trim(); }).filter(Boolean), n = opts.map(function () { return 0; }), rows = [];
    opts.forEach(function (o, i) {
      var fill = h('i'), cnt = h('b', { 'aria-live': 'polite', text: '0' });
      var row = h('div', { class: 'se-ty' }, h('span', { class: 'se-ty-l', text: o }), h('div', { class: 'se-ty-t' }, fill),
        h('div', { class: 'se-ty-c' }, h('button', { type: 'button', 'aria-label': o + ' 한 명 빼기', text: '−', onclick: function () { n[i] = Math.max(0, n[i] - 1); draw(); } }), cnt,
          h('button', { type: 'button', 'aria-label': o + ' 한 명 더하기', text: '+', onclick: function () { n[i]++; draw(); } })));
      rows.push([row, fill, cnt]); t.append(row);
    });
    function draw() {
      var m = Math.max.apply(null, n);
      rows.forEach(function (r, i) { r[1].style.setProperty('--se-v', (m ? n[i] / m * 100 : 0) + '%'); r[2].textContent = n[i]; r[0].classList.toggle('is-top', m > 0 && n[i] === m); });
    }
  }

  /* ── 그래프·개념도·코드·QR·수식 ── */
  /* 그래프: bar(가로 막대) · column(세로 막대) · line(꺾은선) · combo(막대+꺾은선, 두 축) · ratio(띠 비율) · pie(원)
     column·line은 data-value="12,15"처럼 쉼표로 여러 계열을 적을 수 있다 (계열 이름은 .chart의 data-series="남,여") */
  function sv(tag, a) { var e = D.createElementNS('http://www.w3.org/2000/svg', tag), k; for (k in a) e.setAttribute(k, a[k]); return e; }
  function nice(x) { var p = Math.pow(10, Math.floor(Math.log(x) / Math.LN10)), f = x / p; return (f <= 1 ? 1 : f <= 2 ? 2 : f <= 2.5 ? 2.5 : f <= 5 ? 5 : 10) * p; }
  function num(v) { var s = String(Math.round(v * 1000) / 1000).split('.'); if (Math.abs(v) >= 10000) s[0] = s[0].replace(/\B(?=(\d{3})+(?!\d))/g, ','); return s.join('.'); }   /* 만 이상은 12,000처럼 */
  function valOf(b) { var r = b.getAttribute('data-value') || '', v = parseFloat(r); return Math.abs(v) >= 10000 ? num(v) : r; }
  function barHide(b) { b.style.display = 'none'; b.setAttribute('data-se-a', ((b.getAttribute('data-se-a') || '') + ' style').trim()); }
  function plotInit(c, bars, unit, type) {
    var names = (c.getAttribute('data-series') || '').split(',').map(function (s) { return s.trim(); }).filter(Boolean);
    var rows = bars.map(function (b) { return (b.getAttribute('data-value') || '').split(',').map(function (v) { return parseFloat(v); }); });
    var n = bars.length, S = Math.max.apply(null, rows.map(function (r) { return r.length; })), all = [];
    rows.forEach(function (r) { r.forEach(function (v) { if (!isNaN(v)) all.push(v); }); });
    if (!all.length) return;
    var lo = Math.min(0, Math.min.apply(null, all)), hi = Math.max(0, Math.max.apply(null, all));
    var fmin = parseFloat(c.getAttribute('data-min')), fmax = parseFloat(c.getAttribute('data-max'));
    if (!isNaN(fmin)) lo = fmin;
    if (!isNaN(fmax)) hi = fmax;
    if (hi <= lo) hi = lo + 1;
    var step = nice((hi - lo) / 4);
    if (isNaN(fmin)) lo = Math.floor(lo / step + 1e-9) * step;
    if (isNaN(fmax)) hi = Math.ceil(hi / step - 1e-9) * step;
    function Y(v) { return (Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo) * 100; }
    function X(i) { return (i + .5) / n * 100; }
    var multi = S > 1, showAll = n * S <= 10, zero = Y(0), t, ylen = 1;
    if (!multi && type === 'column' && !bars.some(function (b) { return b.classList.contains('hl'); })) bars[rows.map(function (r) { return r[0]; }).indexOf(Math.max.apply(null, all))].classList.add('is-auto', 'hl');
    var area = h('div', { class: 'se-pa' });
    for (t = lo; t <= hi + step / 2; t += step) {
      var g = h('i', { class: 'se-pg' + (Math.abs(t) < step / 1e6 ? ' zero' : '') }, h('b', { text: num(t) }));
      g.style.bottom = Y(t).toFixed(3) + '%';
      ylen = Math.max(ylen, num(t).length);
      area.append(g);
    }
    if (unit) area.append(h('span', { class: 'se-pu', text: '(' + unit + ')' }));
    function label(i, s, v, hl) {
      if (!showAll && !hl) return;
      var e = h('span', { class: 'se-pv' + (hl ? ' hl' : '') + (v < 0 ? ' neg' : ''), text: num(v) + (unit.length <= 2 ? unit : '') });
      if (multi && type === 'line') {
        var r = rows[i].filter(function (x) { return !isNaN(x); }), top = Math.max.apply(null, r), low = Math.min.apply(null, r);
        if (rows[i].indexOf(v) < s) return;
        e.className = 'se-pv se-pvm' + (hl ? ' hl' : '') + ' se-c' + (s % 6 + 1);
        e.style.left = X(i).toFixed(3) + '%';
        if (v === top) { e.style.bottom = 'calc(' + Y(v).toFixed(3) + '% + 24px)'; lean(e, i, s, v); }
        else if (v === low && Y(v) > 13) e.style.top = 'calc(' + (100 - Y(v)).toFixed(3) + '% + 22px)';
        else { e.style.bottom = Y(v).toFixed(3) + '%'; e.classList.add(n <= 5 && i === 0 ? 'side-l' : n <= 5 && i === n - 1 ? 'side' : i < n / 2 ? 'side' : 'side-l'); }   /* 양 끝 점은 선이 없는 바깥쪽에 적는다 */
        area.append(e); return;
      }
      e.style.left = (type === 'column' ? colX(i, s) + colW / 2 : X(i)).toFixed(3) + '%';
      if (v < 0) e.style.top = 'calc(' + (100 - Y(v)).toFixed(3) + '% + ' + (type === 'line' ? 22 : 10) + 'px)';
      else e.style.bottom = 'calc(' + Y(v).toFixed(3) + '% + ' + (type === 'line' ? 24 : 12) + 'px)';
      if (type === 'line' && v >= 0) lean(e, i, s, v);
      area.append(e);
    }
    /* 옆 점으로 가파르게 올라가는 선이 값 글자를 지나면 선이 없는 쪽으로 비켜 적는다 */
    function lean(e, i, s, v) {
      function hit(j) { var o = rows[j] ? rows[j][s] : NaN; return !isNaN(o) && (Y(o) - Y(v)) / 100 * 440 * 52 / (1560 / n) > 22; }
      var l = hit(i - 1), r = hit(i + 1);
      if (l !== r) e.classList.add(l ? 'to-r' : 'to-l');
    }
    var slot = 100 / n, colW = slot * (multi ? .74 : .56) / S;
    function colX(i, s) { return i * slot + (slot - colW * S) / 2 + s * colW; }
    if (type === 'column') {
      rows.forEach(function (r, i) {
        var hl = bars[i].classList.contains('hl');
        r.forEach(function (v, s) {
          if (isNaN(v)) return;
          var e = h('i', { class: 'se-pc se-c' + (s % 6 + 1) + (hl && !multi ? ' hl' : '') + (v < 0 ? ' neg' : '') });
          e.style.left = (colX(i, s) + (multi ? colW * .06 : 0)).toFixed(3) + '%';
          e.style.width = (colW * (multi ? .88 : 1)).toFixed(3) + '%';
          e.style.bottom = Math.min(zero, Y(v)).toFixed(3) + '%';
          e.style.height = Math.abs(Y(v) - zero).toFixed(3) + '%';
          area.append(e);
          label(i, s, v, hl && !multi);
        });
      });
    } else {
      var svgEl = sv('svg', { class: 'se-pl', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true', 'data-se': '' }), s;
      for (s = 0; s < S; s++) {
        var pts = [];
        rows.forEach(function (r, i) { if (!isNaN(r[s])) pts.push(X(i).toFixed(3) + ',' + (100 - Y(r[s])).toFixed(3)); });
        svgEl.append(sv('polyline', { class: 'se-c' + (s % 6 + 1), points: pts.join(' '), pathLength: 1, 'vector-effect': 'non-scaling-stroke' }));
      }
      area.append(svgEl);
      rows.forEach(function (r, i) {
        var hl = bars[i].classList.contains('hl');
        r.forEach(function (v, k) {
          if (isNaN(v)) return;
          var d = h('i', { class: 'se-pd se-c' + (k % 6 + 1) + ' se-k' + (k % 3 + 1) + (hl ? ' hl' : '') });
          d.style.left = X(i).toFixed(3) + '%'; d.style.bottom = Y(v).toFixed(3) + '%';
          area.append(d);
          label(i, k, v, hl);
        });
      });
    }
    var every = n > 12 ? Math.ceil(n / 8) : 1;
    var xs = h('div', { class: 'se-px' + (n > 8 ? ' sm' : '') });
    bars.forEach(function (b, i) { xs.append(h('span', { class: b.classList.contains('hl') ? 'hl' : '', text: i % every ? '' : (b.getAttribute('data-label') || '') })); barHide(b); });
    var plot = h('div', { class: 'se-plot', role: 'img', 'aria-label': bars.map(function (b, i) { return (b.getAttribute('data-label') || '') + ' ' + rows[i].filter(function (v) { return !isNaN(v); }).map(function (v) { return num(v) + unit; }).join(' · '); }).join(', ') }, area, xs);
    plot.style.setProperty('--se-yw', (ylen * 17 + 34) + 'px');
    if (multi) {
      plot.setAttribute('data-s', S);
      var legend = h('div', { class: 'se-legend' });
      for (t = 0; t < S; t++) legend.append(h('span', null, h('i', { class: 'se-sw se-c' + (t % 6 + 1) + (type === 'line' ? ' se-k' + (t % 3 + 1) : '') }), names[t] || (t + 1) + '번'));
      plot.append(legend);
    }
    c.append(plot);
  }
  /* combo: 단위가 다른 두 값을 한 그림에 (기후 그래프). data-value="강수량,기온" · data-series="강수량,기온" · data-unit="mm,℃"
     첫 값은 막대(오른쪽 축, 0부터), 둘째 값은 꺾은선(왼쪽 축). 두 축의 눈금 수를 맞춰 가로줄 하나로 같이 읽는다 */
  function comboInit(c, bars) {
    function list(k) { return (c.getAttribute(k) || '').split(',').map(function (s) { return s.trim(); }); }
    function ok(v) { return !isNaN(v); }
    var u = list('data-unit'), names = list('data-series'), n = bars.length, A = [], B = [], t, ylen = 1, yr = 1;
    bars.forEach(function (b) { var v = (b.getAttribute('data-value') || '').split(',').map(parseFloat); A.push(v[0]); B.push(v[1]); });
    var a = A.filter(ok), l = B.filter(ok);
    if (!a.length || !l.length) return;
    var lo = Math.min(0, Math.min.apply(null, l)), hi = Math.max(0, Math.max.apply(null, l)), step = nice((hi - lo) / 4 || 1);
    lo = Math.floor(lo / step + 1e-9) * step; hi = Math.ceil(hi / step - 1e-9) * step;
    if (hi <= lo) hi = lo + step * 4;
    var k = Math.round((hi - lo) / step), s2 = Math.max.apply(null, a) / k || 1, p10 = Math.pow(10, Math.floor(Math.log(s2) / Math.LN10));
    s2 = p10 * [1, 1.5, 2, 2.5, 3, 4, 5, 6, 8, 10].filter(function (x) { return x >= s2 / p10 - 1e-9; })[0];   /* 막대가 낮아지지 않게 눈금을 촘촘히 고른다 */
    var top = s2 * k;
    var area = h('div', { class: 'se-pa' }), showAll = n <= 6, pts = [];
    for (t = 0; t <= k; t++) {
      var g = h('i', { class: 'se-pg' + (t ? '' : ' zero') }, h('b', { text: num(lo + step * t) }), h('b', { class: 'r', text: num(s2 * t) }));
      g.style.bottom = (t / k * 100).toFixed(3) + '%';
      ylen = Math.max(ylen, num(lo + step * t).length); yr = Math.max(yr, num(s2 * t).length);
      area.append(g);
    }
    if (u[1]) area.append(h('span', { class: 'se-pu', text: '(' + u[1] + ')' }));
    if (u[0]) area.append(h('span', { class: 'se-pu r', text: '(' + u[0] + ')' }));
    function X(i) { return (i + .5) / n * 100; }
    function Y(v) { return (v - lo) / (hi - lo) * 100; }
    function tag(i, text, cls, bottom) { var e = h('span', { class: 'se-pv' + cls, text: text }); e.style.left = X(i).toFixed(3) + '%'; e.style.bottom = bottom; area.append(e); }
    var w = 100 / n * .52, tags = [];
    bars.forEach(function (b, i) {
      var hl = b.classList.contains('hl'), y = Math.max(0, A[i]) / top * 100;
      if (ok(A[i])) {
        var e = h('i', { class: 'se-pc se-c1' + (hl ? ' hl' : '') });
        e.style.left = (X(i) - w / 2).toFixed(3) + '%'; e.style.width = w.toFixed(3) + '%'; e.style.bottom = '0'; e.style.height = y.toFixed(3) + '%';
        area.append(e);
        if (showAll || hl) tags.push(y > 16 ? [i, num(A[i]), ' in', '14px'] : [i, num(A[i]), '', 'calc(' + y.toFixed(3) + '% + 10px)']);
      }
      if (ok(B[i])) pts.push(X(i).toFixed(3) + ',' + (100 - Y(B[i])).toFixed(3));
    });
    var svgEl = sv('svg', { class: 'se-pl', viewBox: '0 0 100 100', preserveAspectRatio: 'none', 'aria-hidden': 'true', 'data-se': '' });
    ['se-halo', 'se-c2'].forEach(function (k2) { svgEl.append(sv('polyline', { class: k2, points: pts.join(' '), pathLength: 1, 'vector-effect': 'non-scaling-stroke' })); });
    area.append(svgEl);
    tags.forEach(function (x) { tag.apply(null, x); });
    bars.forEach(function (b, i) {
      if (!ok(B[i])) return;
      var hl = b.classList.contains('hl'), d = h('i', { class: 'se-pd se-c2 se-k1' + (hl ? ' hl' : '') });
      d.style.left = X(i).toFixed(3) + '%'; d.style.bottom = Y(B[i]).toFixed(3) + '%';
      area.append(d);
      if (showAll || hl) tag(i, num(B[i]) + (u[1] && u[1].length <= 2 ? u[1] : ''), ' ln', 'calc(' + Y(B[i]).toFixed(3) + '% + 24px)');
    });
    var every = n > 12 ? Math.ceil(n / 8) : 1, xs = h('div', { class: 'se-px' + (n > 8 ? ' sm' : '') });
    names = [names[0] || '막대', names[1] || '꺾은선'];
    bars.forEach(function (b, i) { xs.append(h('span', { class: b.classList.contains('hl') ? 'hl' : '', text: i % every ? '' : (b.getAttribute('data-label') || '') })); barHide(b); });
    var plot = h('div', { class: 'se-plot se-combo', role: 'img', 'aria-label': bars.map(function (b, i) { return (b.getAttribute('data-label') || '') + (ok(A[i]) ? ' ' + names[0] + ' ' + num(A[i]) + (u[0] || '') : '') + (ok(B[i]) ? ' ' + names[1] + ' ' + num(B[i]) + (u[1] || '') : ''); }).join(', ') }, area, xs,
      h('div', { class: 'se-legend' }, h('span', null, h('i', { class: 'se-sw se-c1' }), names[0]), h('span', null, h('i', { class: 'se-sw se-ln se-c2' }), names[1])));
    plot.setAttribute('data-s', 2);
    plot.style.setProperty('--se-yw', (ylen * 17 + 34) + 'px'); plot.style.setProperty('--se-yr', (yr * 17 + 34) + 'px');
    c.append(plot);
  }
  function pieInit(c, bars, vals, unit) {
    var sum = vals.reduce(function (a, b) { return a + Math.max(0, b); }, 0) || 1, R = 25, C = 2 * Math.PI * R, off = 0;
    var svgEl = sv('svg', { class: 'se-pie', viewBox: '0 0 100 100', 'aria-hidden': 'true', 'data-se': '' });
    var legend = h('div', { class: 'se-legend' }), said = [];
    bars.forEach(function (b, i) {
      var p = Math.max(0, vals[i]) / sum, len = p * C, k = 'se-c' + [1, 2, 5, 3, 4, 6][i % 6], d = Math.max(0, len - (bars.length > 1 ? .45 : 0)), pct = Math.round(p * 100) + '%';
      svgEl.append(sv('circle', { class: k, cx: 50, cy: 50, r: R, 'stroke-dasharray': d.toFixed(3) + ' ' + (C - d).toFixed(3), 'stroke-dashoffset': (-off).toFixed(3) }));
      off += len;
      var val = valOf(b) + unit;
      legend.append(h('span', null, h('i', { class: 'se-sw ' + k }), (b.getAttribute('data-label') || '') + ' ', h('b', { text: unit === '%' ? val : val + ' (' + pct + ')' })));
      said.push((b.getAttribute('data-label') || '') + ' ' + pct);
      barHide(b);
    });
    c.append(h('div', { class: 'se-pie-w', role: 'img', 'aria-label': said.join(', ') }, svgEl), legend);
  }
  function chartInit(c) {
    var bars = $$('.bar', c), unit = c.getAttribute('data-unit') || '', type = c.getAttribute('data-type') || 'bar';
    var vals = bars.map(function (b) { return parseFloat(b.getAttribute('data-value')) || 0; });
    if (!bars.length) return;
    if (type === 'column' || type === 'line') { plotInit(c, bars, unit, type); return; }
    if (type === 'combo') { comboInit(c, bars); return; }
    if (type === 'pie') { pieInit(c, bars, vals, unit); return; }
    if (type === 'ratio') {
      var sum = vals.reduce(function (a, b) { return a + b; }, 0) || 1;
      var track = h('div', { class: 'se-ratio', role: 'img', 'aria-label': bars.map(function (b, i) { return b.getAttribute('data-label') + ' ' + Math.round(vals[i] / sum * 100) + '%'; }).join(', ') });
      var legend = h('div', { class: 'se-legend' });
      bars.forEach(function (b, i) {
        var seg = h('i', { class: 'se-seg' });
        seg.style.setProperty('--se-v', (vals[i] / sum * 100) + '%');
        track.append(seg);
        var sw = h('i', { class: 'se-seg' });
        legend.append(h('span', null, sw, b.getAttribute('data-label') + ' ', h('b', { text: valOf(b) + unit })));
        sw.style.cssText = 'width:44px;flex:none';
        sw.setAttribute('data-n', i + 1);
        b.style.display = 'none'; b.setAttribute('data-se-a', ((b.getAttribute('data-se-a') || '') + ' style').trim());
      });
      c.append(track, legend);
      $$('.se-legend .se-seg', c).forEach(function (sw, i) {
        var src = getComputedStyle(track.children[i]);
        sw.style.backgroundColor = src.backgroundColor; sw.style.backgroundImage = src.backgroundImage; sw.style.backgroundSize = src.backgroundSize;
      });
      return;
    }
    var max = Math.max.apply(null, vals) || 1;
    if (!bars.some(function (b) { return b.classList.contains('hl'); })) bars[vals.indexOf(max)].classList.add('is-auto', 'hl');
    bars.forEach(function (b, i) {
      var f = h('span', { class: 'se-bf' });
      f.style.setProperty('--se-v', (vals[i] / max * 100) + '%'); f.style.setProperty('--se-p', Math.max(0, vals[i] / max).toFixed(4));
      b.append(h('span', { class: 'se-bl', text: b.getAttribute('data-label') || '' }), h('span', { class: 'se-bt' }, f, h('span', { class: 'se-bv', text: valOf(b) + unit })));
    });
  }
  /* 순환 그림: 가지를 타원 위에 시계 방향으로 놓고, 가지 사이마다 화살촉을 그린다 (물의 순환·한살이처럼 되풀이되는 과정) */
  function cycleInit(m, c, br) {
    var n = br.length, RX = c ? 600 : 540, RY = c ? 250 : 230, i, a;
    var side = (m.clientWidth - br.reduce(function (x, b) { return Math.max(x, b.offsetWidth); }, 0)) / 2;
    if (side > 200) RX = Math.round(Math.min(RX, side));   /* 4:3이나 옆에 띠가 있는 테마에서도 양끝 가지가 화면 안에 들어온다 */
    var svgEl = sv('svg', { class: 'se-cyc', viewBox: (-RX - 60) + ' ' + (-RY - 60) + ' ' + (RX * 2 + 120) + ' ' + (RY * 2 + 120), width: RX * 2 + 120, height: RY * 2 + 120, 'aria-hidden': 'true', 'data-se': '' });
    svgEl.append(sv('ellipse', { cx: 0, cy: 0, rx: RX, ry: RY, pathLength: 1 }), sv('rect', { class: 'se-orb', x: -RX, y: -RY, width: RX * 2, height: RY * 2, rx: RX, ry: RY, pathLength: 1 }));
    for (i = 0; i < n; i++) {
      a = (-90 + i * 360 / n) * Math.PI / 180;
      br[i].style.setProperty('--se-x', 'calc(50% + ' + (RX * Math.cos(a)).toFixed(1) + 'px)'); br[i].style.setProperty('--se-y', 'calc(50% + ' + (RY * Math.sin(a)).toFixed(1) + 'px)');
      a = (-90 + (i + .5) * 360 / n) * Math.PI / 180;
      svgEl.append(sv('path', { d: 'M-20,-17 L14,0 L-20,17 Z', transform: 'translate(' + (RX * Math.cos(a)).toFixed(1) + ',' + (RY * Math.sin(a)).toFixed(1) + ') rotate(' + (Math.atan2(RY * Math.cos(a), -RX * Math.sin(a)) * 180 / Math.PI).toFixed(1) + ')' }));
    }
    if (c) { c.style.setProperty('--se-x', '50%'); c.style.setProperty('--se-y', '50%'); }
    m.prepend(svgEl);
    m.classList.add('se-map');
  }
  function mapInit(m) {
    var c = $('.center', m), br = $$('.branch', m), n = br.length;
    if (m.classList.contains('cycle')) { if (n > 1) cycleInit(m, c, br); return; }
    if (!c || !n) return;
    var svgEl = D.createElementNS('http://www.w3.org/2000/svg', 'svg');
    svgEl.setAttribute('data-se', ''); svgEl.setAttribute('viewBox', '0 0 100 100'); svgEl.setAttribute('preserveAspectRatio', 'none'); svgEl.setAttribute('aria-hidden', 'true');
    var a0 = n % 2 ? -90 : -90 + 180 / n;
    c.style.setProperty('--se-x', '50%'); c.style.setProperty('--se-y', '50%');
    br.forEach(function (b, i) {
      var a = (a0 + i * 360 / n) * Math.PI / 180, x = 50 + 37 * Math.cos(a), y = 50 + 36 * Math.sin(a);
      b.style.setProperty('--se-x', x.toFixed(2) + '%'); b.style.setProperty('--se-y', y.toFixed(2) + '%');
      var l = D.createElementNS('http://www.w3.org/2000/svg', 'line');
      l.setAttribute('x1', 50); l.setAttribute('y1', 50); l.setAttribute('x2', x.toFixed(2)); l.setAttribute('y2', y.toFixed(2));
      l.setAttribute('pathLength', 1); l.setAttribute('vector-effect', 'non-scaling-stroke');
      svgEl.append(l);
    });
    m.prepend(svgEl);
    m.classList.add('se-map');
  }
  var KW = 'def|class|return|if|elif|else|for|while|in|import|from|as|try|except|finally|with|lambda|True|False|None|and|or|not|function|var|let|const|new|this|null|true|false|public|static|void|int|float|double|string|bool|break|continue|print|input|range';
  function codeInit(pre) {
    var lang = (pre.getAttribute('data-lang') || '').toLowerCase(), plain = /^(html|css|xml|text|txt|)$/.test(lang);
    var lines = pre.textContent.replace(/^\n|\n\s*$/g, '').split('\n');
    var re = new RegExp('(#.*$|//.*$)|("(?:[^"\\\\]|\\\\.)*"|\'(?:[^\'\\\\]|\\\\.)*\')|\\b(\\d+(?:\\.\\d+)?)\\b|\\b(' + KW + ')\\b', 'g');
    function w(cls, text) { var s = h('span', { class: cls, text: text }); s.setAttribute('data-se', 'wrap'); return s; }
    pre.textContent = '';
    lines.forEach(function (line, i) {
      var ln = w('se-cl', ''), last = 0, m;
      if (!plain) {
        re.lastIndex = 0;
        while ((m = re.exec(line))) {
          if (m.index > last) ln.append(line.slice(last, m.index));
          ln.append(w(m[1] ? 'se-c' : m[2] ? 'se-s' : m[3] ? 'se-n' : 'se-k', m[0]));
          last = m.index + m[0].length;
        }
      }
      ln.append(line.slice(last) + (i < lines.length - 1 ? '\n' : ''));
      pre.append(ln);
    });
  }
  function qrDraw(q) {
    var url = q.getAttribute('data-url') || '';
    try {
      var g = W.qrcode(0, 'M'); g.addData(url); g.make();
      var n = g.getModuleCount(), d = '', r, c;
      for (r = 0; r < n; r++) for (c = 0; c < n; c++) if (g.isDark(r, c)) d += 'M' + c + ' ' + r + 'h1v1h-1z';
      q.append(h('div', { html: '<svg viewBox="0 0 ' + n + ' ' + n + '" role="img" aria-label="QR 코드: ' + esc(url) + '" shape-rendering="crispEdges"><path d="' + d + '" fill="#000"/></svg>' }));
    } catch (e) {}
    q.append(h('div', { class: 'se-qr-url', text: url }));
  }
  var qrLib = null, mathLib = null;   /* 한 번만 불러온다 */
  function qrInit(q) { function f() { qrDraw(q); } (qrLib = qrLib || load(CDN.qr)).then(f, f); }
  function mathInit(one) {
    (mathLib = mathLib || Promise.all([load(CDN.katexCss, 1), load(CDN.katexJs)])).then(function () {
      (one ? [one] : $$('section', deck)).forEach(function (s) {
        var tw = D.createTreeWalker(s, NodeFilter.SHOW_TEXT), ns = [];
        while (tw.nextNode()) if (/\\\(|\\\[/.test(tw.currentNode.nodeValue)) ns.push(tw.currentNode);
        ns.forEach(function (t) {
          if (t.parentNode.closest('pre,[data-se]')) return;
          var f = D.createDocumentFragment();
          t.nodeValue.split(/(\\\([\s\S]+?\\\)|\\\[[\s\S]+?\\\])/).forEach(function (p) {
            var m = /^\\([(\[])([\s\S]+)\\[)\]]$/.exec(p);
            if (!m) { f.append(p); return; }
            var sp = h('span', { class: m[1] === '[' ? 'se-math-block' : 'se-math' });
            sp.setAttribute('data-se', 'math'); sp.setAttribute('data-se-src', p);
            try { sp.innerHTML = W.katex.renderToString(m[2], { displayMode: m[1] === '[', throwOnError: false }); } catch (e) { sp.textContent = p; }
            f.append(sp);
          });
          t.replaceWith(f);
        });
      });
      fitAll();
    }, function () {});
  }

  /* ── 키보드·포인터 ── */
  var numBuf = '', numT = 0;
  function activeQuiz() {
    return $$('.quiz', slides[cur]).filter(function (q) { return q.__pick && !q.classList.contains('is-done') && !q.closest('.step:not(.is-shown)'); })[0];
  }
  function onKey(e, remote) {
    if (e.defaultPrevented) return;
    var t = e.target, k = e.key, code = e.code || '';
    var typing = !remote && t && (t.isContentEditable || /^(INPUT|TEXTAREA|SELECT|VIDEO)$/.test(t.tagName || ''));
    if ((e.ctrlKey || e.metaKey) && code === 'KeyS' && (editing || dirty) && has('edit')) { e.preventDefault(); if (editing) editEnd(true); save(); return; }
    if (editing && (e.ctrlKey || e.metaKey) && !e.altKey && /^Key[ZY]$/.test(code) && (!top || top.name === 'overview') && !(t && /^(INPUT|TEXTAREA)$/.test(t.tagName || ''))) { e.preventDefault(); undo(code === 'KeyY' || e.shiftKey ? 1 : -1); return; }
    if (e.ctrlKey || e.metaKey || e.altKey) return;
    if (k === 'Escape') {
      if ((ui.menu && (closeMenu(), 1)) || close() || (editing && (editEnd(false), 1)) || (pen.on && (penToggle(), 1)) || (ui.spot && (spot(), 1)) || (ui.notes && (notes(), 1))) e.preventDefault();
      return;
    }
    if (editing) {
      if (top) { trap(e); return; }
      if (k === 'Enter' && typing) { e.preventDefault(); try { D.execCommand('insertLineBreak'); } catch (x) {} }
      if (k === 'PageDown') { e.preventDefault(); next(); } else if (k === 'PageUp') { e.preventDefault(); prev(); }
      return;
    }
    if (typing) return;
    if (top) {
      trap(e);
      if (top && /^blank/.test(top.name)) { close(); e.preventDefault(); return; }
      var same = top && { overview: 'KeyO', help: 'Slash' }[top.name];
      if (same && code === same) { close(); e.preventDefault(); }
      return;
    }
    if (!remote && t && t.closest && t.closest('button,a,[role="button"],summary') && (k === 'Enter' || k === ' ')) return;
    var L = /^Key[A-Z]$/.test(code) ? code.slice(3).toLowerCase() : (k.length === 1 ? k.toLowerCase() : '');
    var hit = true;
    if (k === 'ArrowRight' || k === 'ArrowDown' || k === 'PageDown' || k === ' ' || k === 'Spacebar') next();
    else if (k === 'ArrowLeft' || k === 'ArrowUp' || k === 'PageUp' || k === 'Backspace') prev();
    else if (k === 'Enter') { if (numBuf) { go(parseInt(numBuf, 10) - 1); numBuf = ''; } else next(); }
    else if (k === 'Home') go(0);
    else if (k === 'End') go(N - 1);
    else if (/^[0-9]$/.test(k)) {
      var q = !numBuf && activeQuiz();
      if (q && +k >= 1 && +k <= q.__n) q.__pick(k);
      else { numBuf += k; clearTimeout(numT); numT = setTimeout(function () { numBuf = ''; }, 1800); }
    }
    else if (k === '?' || (code === 'Slash' && e.shiftKey)) { if (has('help')) help(); }
    else if (L === 'f') fullscreen();
    else if (L === 'o') overview();
    else if (L === 'n') notes();
    else if (L === 'p') presenter();
    else if (L === 'e') edit();
    else if (L === 'd') penToggle();
    else if (L === 'c') { if (pen.cv) penClear(); }
    else if (L === 'l') spot();
    else if (L === 'b') blank(false);
    else if (L === 'w') blank(true);
    else if (L === 'h') hc();
    else if (L === 'm') calm();
    else hit = false;
    if (hit) e.preventDefault();
  }
  var ISEL = 'a,button,input,select,textarea,label,[role="button"],[contenteditable],.se-ui,.blank,.quiz,.img-slot,.timer,.picker,.tally,.qr,pre.code,.se-ov';
  var pd = null, barT = 0;
  function showBar() {
    if (!ui.bar) return;
    ui.bar.classList.add('on');
    clearTimeout(barT);
    barT = setTimeout(function () { ui.bar.classList.remove('on'); }, 2600);
  }
  function bind() {
    D.addEventListener('keydown', onKey);
    deck.addEventListener('pointerdown', function (e) { pd = { x: e.clientX, y: e.clientY, type: e.pointerType, t: e.target }; });
    deck.addEventListener('pointerup', function (e) {
      var p = pd; pd = null;
      if (!p || top || editing || pen.on || e.button > 0) return;
      if (p.t.closest && (p.t.closest(ISEL) || (has('zoom') && p.t.closest('table')))) return;
      var dx = e.clientX - p.x, dy = e.clientY - p.y;
      if (Math.abs(dx) > 60 && Math.abs(dx) > Math.abs(dy) * 1.5) { if (dx < 0) next(); else prev(); return; }
      if (Math.abs(dx) > 12 || Math.abs(dy) > 12) return;
      var r = deck.getBoundingClientRect(), x = (e.clientX - r.left) / r.width;
      if (x < 1 / 3) prev(); else if (p.type === 'mouse' || x > 2 / 3) next(); else showBar();
    });
    deck.addEventListener('pointermove', function (e) {
      if (ui.spot) { var r = deck.getBoundingClientRect(); ui.spot.style.setProperty('--x', (e.clientX - r.left) + 'px'); ui.spot.style.setProperty('--y', (e.clientY - r.top) + 'px'); }
      if (e.pointerType === 'mouse' && (Math.abs(e.movementX) + Math.abs(e.movementY) > 1)) showBar();
    });
    deck.addEventListener('click', function (e) {
      if (!has('zoom') || top || editing || pen.on) return;
      var im = e.target.closest('.img-slot.has-img > img'), tb = !im && e.target.closest('.slide table');
      if (im) openZoom(h('img', { src: im.src, alt: im.alt }));
      else if (tb) {
        var box = h('div', { class: 'se-zoom-box' });
        box.style.width = (tb.offsetWidth + 96) + 'px';
        box.append(tb.cloneNode(true));
        openZoom(box, true);
      }
    });
    D.addEventListener('paste', function (e) {
      if (!e.clipboardData) return;
      if (editing) {
        /* 고치는 중에는 서식 없는 글자만 붙인다 */
        if (e.target && e.target.isContentEditable) { e.preventDefault(); try { D.execCommand('insertText', false, e.clipboardData.getData('text/plain')); } catch (x) {} }
        return;
      }
      if (e.target && e.target.closest && e.target.closest('input,textarea')) return;
      var f = Array.prototype.filter.call(e.clipboardData.files || [], function (x) { return /^(image|video)\//.test(x.type); })[0];
      var u = f ? '' : (e.clipboardData.getData('text/plain') || '').trim();
      if (!f && !ytId(u)) return;
      var s = (hoverSlot && D.contains(hoverSlot) ? hoverSlot : null) || $('.img-slot:not(.has-img)', slides[cur]) || (f ? $('.img-slot', slides[cur]) : null);
      if (!s || !s.__put) return;
      e.preventDefault();
      if (f) s.__put(f); else if (!s.classList.contains('bg')) s.__video(u);
    });
    D.addEventListener('selectionchange', edPick);
    deck.addEventListener('input', function (e) { if (editing && e.target.isContentEditable) typed(); });
    deck.addEventListener('beforeinput', function (e) { if (editing && e.target.isContentEditable && /^history/.test(e.inputType)) { e.preventDefault(); undo(e.inputType === 'historyRedo' ? 1 : -1); } });
    D.addEventListener('pointerdown', function (e) { if (ui.menu && !ui.menu.contains(e.target) && !(ui.menuBy && ui.menuBy.contains(e.target))) closeMenu(); }, true);
    W.addEventListener('resize', function () { fit(); closeMenu(); });
    if (W.ResizeObserver) new W.ResizeObserver(function () { fit(); }).observe(deck);
    W.addEventListener('hashchange', function () { var n = parseInt(W.location.hash.slice(1), 10); if (n) go(n - 1); });
    W.addEventListener('beforeunload', function (e) { if (dirty && has('edit')) { e.preventDefault(); e.returnValue = ''; } });
    if (mq.addEventListener) mq.addEventListener('change', function () { slides[cur].__pt && slides[cur].__pt.start(); });
  }
  function chrome() {
    ui.live = h('div', { class: 'se-live', 'aria-live': 'polite' });
    deck.append(ui.live);
    if (has('progress')) { ui.progress = h('div', { class: 'se-progress', 'aria-hidden': 'true' }); deck.append(ui.progress); }
    function tb(icon, label, fn) { return h('button', { type: 'button', 'aria-label': label, title: label, html: svg(icon), onclick: function (e) { e.stopPropagation(); fn(); showBar(); } }); }
    ui.count = h('button', { type: 'button', class: 'se-count', 'aria-label': '전체 보기', onclick: function (e) { e.stopPropagation(); overview(); } });
    ui.bar = h('div', { class: 'se-bar se-ui', role: 'toolbar', 'aria-label': '발표 도구' }, tb('left', '이전', prev), ui.count, tb('right', '다음', next));
    if (has('overview')) ui.bar.append(tb('grid', '전체 보기 (O)', overview));
    if (has('pen')) ui.bar.append(ui.penBtn = tb('pencil', '판서 펜 (D)', penToggle));
    ui.bar.append(tb('note', '발표자 노트 (N)', notes));
    if (has('presenter')) ui.bar.append(tb('screen', '발표자 화면 (P)', presenter));
    ui.bar.append(tb('expand', '전체 화면 (F)', fullscreen));
    if (has('edit')) {
      ui.editBtn = h('button', { type: 'button', class: 'se-bar-t', 'aria-pressed': 'false', title: '글자·글씨체·사진·영상 고치기 (E)', html: svg('type') + '<span>고치기</span>', onclick: function (e) { e.stopPropagation(); edit(); showBar(); } });
      ui.bar.append(ui.editBtn);
    }
    if (has('help')) ui.bar.append(tb('question', '단축키 안내 (?)', help));
    deck.append(ui.bar);
  }

  /* ── 시작 ── */
  deck.classList.add('se-on');
  if (deck.__se) return;
  deck.__se = 1;
  fit();
  if (theme && tv('--t-name') !== theme && SRC) {
    var tcss = SRC.replace(/slide-engine(\.min)?\.js(\?.*)?$/, 'themes/' + theme + '.css');
    if (tcss !== SRC) { load(tcss, 1).then(boot, boot); return; }
  }
  boot();
  function boot() {
  prepare();
  chrome();
  bind();
  fitAll();
  var first = parseInt(W.location.hash.slice(1), 10) - 1;
  if (isNaN(first) || first < 0) first = parseInt(store('se:last:' + W.location.pathname), 10) || 0;
  go(Math.min(first, N - 1), { instant: true });
  headFont();
  if (D.fonts && D.fonts.ready) D.fonts.ready.then(function () { headFont(); fit(); fitAll(); });
  if (D.fonts && D.fonts.addEventListener) D.fonts.addEventListener('loadingdone', headFont);
  W.addEventListener('load', function () { headFont(); fit(); fitAll(); });

  W.SlideEngine = {
    version: VERSION,
    get index() { return cur + 1; },
    get total() { return N; },
    go: function (n) { go(n - 1); },
    next: next, prev: prev,
    toggle: function (name) { var f = { pen: penToggle, spotlight: spot, edit: edit, hc: hc, motion: calm, overview: overview, notes: notes, help: help, presenter: presenter, fullscreen: fullscreen }[name]; if (f) f(); },
    refresh: function () { fit(); fitAll(); },
    html: clean
  };
  try { deck.dispatchEvent(new CustomEvent('se:ready', { bubbles: true })); } catch (e) {}
  }
}

if (D.readyState === 'loading') D.addEventListener('DOMContentLoaded', start); else start();
})();
