// 1단계 테마 (PRD 4.2): 테마 카드 20장을 사용자가 정해 준 차례(themes.js 의 THEME_ORDER)로 늘어놓는다(12-12 에 테마를 모두 새로 그림).
// 좁은 화면에서는 큰 카드를 옆으로 넘겨 보고(app.css), 아래 점이 자리를 알려 준다.
// 카드 = 정지 썸네일, 이름, 한 줄 설명, 기본 구성(프레임·전환·색감) 요약.
// - 카드를 고르면 무대가 그 테마로 바뀌어 처음부터 재생하고, 끝나면 처음으로 돌아가 계속 재생한다(F2-4).
// - 3단계의 '테마 기본' 값은 새 테마를 따르고, 사용자가 직접 고른 값은 그대로 둔다(F2-4).
//   시안은 테마를 바꾸면 날짜 도장을 테마 기본으로 되돌렸는데(S.opt.stamp = null), PRD대로 직접 켜고 끈 값은 둔다.
// - 썸네일은 대표 사진 2장으로 만든 오프닝 정지 화면이다(F2-3, PRD 5장).
// - 카드 테두리 40px 안으로 가까이 가면 3.2초 장면 묶음을 되풀이한다(F2-2, preview.js). 키보드 포커스·길게 누르기도 같다(F2-5).
import { $ } from '../util.js';
import { S, FRAMES, TR_NAMES, LOOKS, saveOpt, emit } from '../state.js';
import { THEMES, THEME_ORDER, FONTS, FONT_ORDER, THEME_FONT, loadFont } from '../engine/themes.js';
import { watchTile, refreshTiles, redrawTiles, BUNDLE, bundleAt } from './tiles.js';
import { addPreview } from './preview.js';
import { showChange, requestRedraw } from './stage.js';
import { icon } from './icons.js';

export const tilePx = () => (devicePixelRatio >= 1.5 ? 2 : 1);
export const summaryOf = (T) => `프레임 ${FRAMES[T.frame]} · 전환 ${TR_NAMES[T.trans[0]]} 외 ${T.trans.length - 1} · 색감 ${LOOKS[T.look]}`;

// 라디오 묶음의 화살표 키 (ARIA 라디오 그룹): 탭 자리는 고른 것 하나, 화살표로 옆 것을 고른다.
export function rovingRadios(group) {
  group.addEventListener('keydown', (e) => {
    const k = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!k) return;
    const list = [...group.querySelectorAll('[role="radio"]')], i = list.indexOf(document.activeElement);
    if (i < 0) return;
    e.preventDefault();
    const b = list[(i + k + list.length) % list.length];
    b.focus();
    b.click();
  });
}
export function syncRadios(group) {
  const list = [...group.querySelectorAll('[role="radio"]')], on = list.find((b) => b.getAttribute('aria-checked') === 'true') || list[0];
  for (const b of list) b.tabIndex = b === on ? 0 : -1;
}

const cards = [];
export function renderThemes() {
  const host = $('#themes');
  host.textContent = '';
  host.setAttribute('role', 'radiogroup');
  host.setAttribute('aria-label', '테마');
  cards.length = 0;
  for (const id of THEME_ORDER) host.append(themeCard(THEMES[id]));
  rovingRadios(host);
  // 좁은 화면에서는 카드를 옆으로 넘겨 본다(app.css). 아래 점으로 지금 몇 번째 카드인지 보여 준다.
  const dots = $('#themeDots');
  dots.textContent = '';
  // 점 줄을 누르면 가장 가까운 점의 카드로 간다.
  for (let i = 0; i < cards.length; i++) dots.append(document.createElement('i'));
  dots.onclick = (e) => {
    let best = 0, bd = Infinity;
    [...dots.children].forEach((d, i) => { const r = d.getBoundingClientRect(), dist = Math.abs(r.left + r.width / 2 - e.clientX); if (dist < bd) { bd = dist; best = i; } });
    const b = cards[best]; host.scrollTo({ left: b.offsetLeft - (host.clientWidth - b.offsetWidth) / 2, behavior: 'smooth' });
  };
  let raf = 0;
  const mark = () => {
    raf = 0;
    const mid = host.scrollLeft + host.clientWidth / 2;
    let best = 0, bd = Infinity;
    cards.forEach((b, i) => { const d = Math.abs(b.offsetLeft + b.offsetWidth / 2 - mid); if (d < bd) { bd = d; best = i; } });
    [...dots.children].forEach((d, i) => d.classList.toggle('on', i === best));
  };
  host.addEventListener('scroll', () => { if (!raf) raf = requestAnimationFrame(mark); }, { passive: true });
  mark();
  syncThemes();
}
// 좁은 화면: 고른 카드가 가운데에 오게 옆으로만 옮긴다(세로 스크롤은 건드리지 않는다)
export function showPicked(smooth = false) {
  const host = $('#themes'), b = cards.find((c) => c.dataset.theme === S.opt.theme);
  if (!b || host.scrollWidth <= host.clientWidth + 1) return;
  host.scrollTo({ left: b.offsetLeft - (host.clientWidth - b.offsetWidth) / 2, behavior: smooth ? 'smooth' : 'auto' });
}

function themeCard(T) {
  const b = document.createElement('button'), pic = document.createElement('span'), cv = document.createElement('canvas'), chk = document.createElement('span');
  const txt = document.createElement('span'), name = document.createElement('b'), desc = document.createElement('span'), sum = document.createElement('span');
  b.type = 'button';
  b.className = 'tcard';
  b.dataset.theme = T.id;
  b.setAttribute('role', 'radio');
  pic.className = 'tcard-pic';
  cv.width = 640; cv.height = 360; // 휴대폰에서는 카드가 화면 너비만큼 커서 크게 그려 둔다(tiles.js 의 big)
  chk.className = 'tile-check';
  chk.innerHTML = icon('check', { size: 16 });
  txt.className = 'tcard-text';
  name.textContent = T.name;
  nameFont(name, FONTS[THEME_FONT[T.id]]); // 테마 이름은 그 테마의 영상에 쓰이는 글씨체로
  desc.className = 'tcard-desc';
  desc.textContent = T.desc;
  sum.className = 'tcard-sum';
  sum.textContent = summaryOf(T);
  txt.append(name, desc, sum);
  pic.append(cv, chk);
  b.append(pic, txt);
  b.addEventListener('click', () => pickTheme(T.id));
  // 오프닝 정지 화면. 테마 글꼴과 제목이 들어가므로 제목·부제도 캐시 키에 넣는다.
  const spec = { id: 'card', big: true, opt: { theme: T.id, fx: 'auto', stamp: null }, draw: (R, P) => R.still(P.segs[0], 3.4), extra: () => S.opt.title + '|' + S.opt.sub, anim: { dur: BUNDLE, at: bundleAt } };
  watchTile(cv, spec);
  addPreview(b, cv, spec, { id: 'card:' + T.id, near: 40 });
  cards.push(b);
  return b;
}

// 화면의 짧은 글(카드 이름, 글씨체 단추)을 그 글씨체로 보여 준다. 손글씨는 작게 그려져서 조금 키운다(app.css 의 --ts).
const HAND = ['gaegu', 'gamja', 'himelody'];
function nameFont(el, f) {
  const id = FONT_ORDER.find((k) => FONTS[k] === f);
  el.style.setProperty('--tf', f.fam);
  el.style.setProperty('--tw', String(f.wt || f.mw));
  el.style.setProperty('--ts', HAND.includes(id) ? '21px' : id === 'sans' ? '17px' : '18px');
}

/* ---------- 글씨체 고르기 (F2-6, 12-13 사용자 요청) ---------- */
// '테마 기본'이면 테마마다 정해 둔 글씨체(THEME_FONT)를 쓰고, 글씨체를 고르면 어느 테마에서나 제목·달·날짜·자막·이름을 그 글씨체로 그린다.
// 접어 둔 줄 하나로 두고(3단계 옵션창과 같은 모양), 펼치면 단추마다 그 글씨체로 이름을 보여 준다.
// 단추의 글씨체는 처음 펼칠 때 입힌다(펼치지 않은 사람이 글꼴 16종을 받지 않게).
const fp = { sec: null, head: null, body: null, val: null, chips: null, dressed: false };
const fontId = () => (FONTS[S.opt.font] ? S.opt.font : 'theme');
export function renderFonts() {
  const host = $('#fontPick'), mk = (t, c) => { const e = document.createElement(t); if (c) e.className = c; return e; };
  const sec = mk('section', 'acc'), h = mk('h3', 'acc-h'), head = mk('button', 'acc-head'), t = mk('span', 'acc-title'), now = mk('span', 'acc-now'), val = mk('span', 'acc-val fnow'), chev = mk('span', 'acc-chev');
  const body = mk('div', 'acc-body'), inner = mk('div', 'acc-inner'), chips = mk('div', 'fchips'), hint = mk('p', 'hint small');
  host.textContent = '';
  sec.dataset.key = 'font';
  head.type = 'button'; head.id = 'fontHead'; head.setAttribute('aria-controls', 'fontBody'); head.setAttribute('aria-expanded', 'false');
  t.textContent = '글씨체';
  val.id = 'fontNow';
  chev.innerHTML = icon('arrow-right', { size: 16 });
  now.append(val); head.append(t, now, chev); h.append(head);
  body.id = 'fontBody'; body.setAttribute('role', 'region'); body.setAttribute('aria-labelledby', 'fontHead'); body.inert = true;
  chips.id = 'fontChips'; chips.setAttribute('role', 'radiogroup'); chips.setAttribute('aria-label', '글씨체');
  for (const id of ['theme', ...FONT_ORDER]) {
    const b = mk('button', 'fchip'), f = FONTS[id];
    b.type = 'button'; b.dataset.font = id; b.setAttribute('role', 'radio');
    b.textContent = f ? f.name : '테마 기본';
    if (f) b.setAttribute('aria-label', `${f.name}, ${f.note}`);
    b.addEventListener('click', () => pickFont(id));
    chips.append(b);
  }
  hint.textContent = '제목과 달 이름, 사진 자막, 사람들 이름에 쓰여요. 「테마 기본」은 테마마다 어울리는 글씨체를 써요.';
  inner.append(chips, hint); body.append(inner); sec.append(h, body); host.append(sec);
  Object.assign(fp, { sec, head, body, val, chips, dressed: false });
  head.addEventListener('click', () => openFonts(!sec.classList.contains('open')));
  rovingRadios(chips);
  syncFonts();
}
export function openFonts(open) {
  if (open && !fp.dressed) { fp.dressed = true; for (const b of fp.chips.children) if (FONTS[b.dataset.font]) nameFont(b, FONTS[b.dataset.font]); }
  fp.sec.classList.toggle('open', open);
  fp.head.setAttribute('aria-expanded', String(open));
  fp.body.inert = !open;
}
export function syncFonts() {
  if (!fp.chips) return;
  const id = fontId(), f = FONTS[id] || FONTS[THEME_FONT[S.opt.theme]];
  for (const b of fp.chips.children) b.setAttribute('aria-checked', String(b.dataset.font === id));
  syncRadios(fp.chips);
  fp.val.textContent = id === 'theme' ? `테마 기본 · ${f.name}` : f.name;
  nameFont(fp.val, f);
}
export function pickFont(id) {
  if (id !== 'theme' && !FONTS[id]) id = 'theme';
  if (fontId() !== id || S.opt.font !== id) {
    S.opt.font = id;
    saveOpt();
    syncFonts();
    emit('font', id);
    refreshTiles();
    // 고른 글씨체의 글꼴 조각이 아직 없으면 받은 뒤에 한 번 더 그린다(받기 전에는 다른 글꼴로 그려진다)
    loadFont(id, [S.opt.title, S.opt.sub, S.opt.msg, S.opt.from, S.opt.cast].join(' ')).then(() => { redrawTiles(); requestRedraw(); });
  }
  showChange('start');
}

export function syncThemes() {
  for (const b of cards) b.setAttribute('aria-checked', String(b.dataset.theme === S.opt.theme));
  syncRadios($('#themes'));
  syncFonts(); // '테마 기본'일 때 보여 주는 글씨체 이름이 테마를 따라 바뀐다
}

export function pickTheme(id) {
  if (S.opt.theme !== id) {
    S.opt.theme = id;
    saveOpt();
    syncThemes();
    emit('theme', id);
    refreshTiles();
    showPicked(true);
  }
  showChange('start');
}
