// 2단계 테마 (PRD 4.2): 테마 카드 10장을 '밝은 테마'와 '차분한 테마'로 묶어 보인다(12-11 사용자 요청으로 3장에서 늘림).
// 카드 = 정지 썸네일, 이름, 한 줄 설명, 기본 구성(프레임·전환·색감) 요약.
// - 카드를 고르면 무대가 그 테마로 바뀌어 처음부터 4초 재생한다(F2-4).
// - 3단계의 '테마 기본' 값은 새 테마를 따르고, 사용자가 직접 고른 값은 그대로 둔다(F2-4).
//   시안은 테마를 바꾸면 날짜 도장을 테마 기본으로 되돌렸는데(S.opt.stamp = null), PRD대로 직접 켜고 끈 값은 둔다.
// - 썸네일은 대표 사진 2장으로 만든 오프닝 정지 화면이다(F2-3, PRD 5장).
// - 카드 테두리 40px 안으로 가까이 가면 3.2초 장면 묶음을 되풀이한다(F2-2, preview.js). 키보드 포커스·길게 누르기도 같다(F2-5).
import { $ } from '../util.js';
import { S, FRAMES, TR_NAMES, LOOKS, saveOpt, emit } from '../state.js';
import { THEMES, THEME_GROUPS } from '../engine/themes.js';
import { watchTile, refreshTiles, BUNDLE, bundleAt } from './tiles.js';
import { addPreview } from './preview.js';
import { showChange } from './stage.js';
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
  for (const [label, ids] of THEME_GROUPS) {
    const h = document.createElement('p');
    h.className = 'tgroup';
    h.textContent = label;
    host.append(h);
    for (const id of ids) host.append(themeCard(THEMES[id]));
  }
  rovingRadios(host);
  syncThemes();
}

function themeCard(T) {
  const b = document.createElement('button'), pic = document.createElement('span'), cv = document.createElement('canvas'), chk = document.createElement('span');
  const txt = document.createElement('span'), name = document.createElement('b'), desc = document.createElement('span'), sum = document.createElement('span');
  b.type = 'button';
  b.className = 'tcard';
  b.dataset.theme = T.id;
  b.setAttribute('role', 'radio');
  pic.className = 'tcard-pic';
  cv.width = 160 * tilePx(); cv.height = 90 * tilePx();
  chk.className = 'tile-check';
  chk.innerHTML = icon('check', { size: 16 });
  txt.className = 'tcard-text';
  name.textContent = T.name;
  desc.className = 'tcard-desc';
  desc.textContent = T.desc;
  sum.className = 'tcard-sum';
  sum.textContent = summaryOf(T);
  txt.append(name, desc, sum);
  pic.append(cv, chk);
  b.append(pic, txt);
  b.addEventListener('click', () => pickTheme(T.id));
  // 오프닝 정지 화면. 테마 글꼴과 제목이 들어가므로 제목·부제도 캐시 키에 넣는다.
  const spec = { id: 'card', opt: { theme: T.id, fx: 'auto', stamp: null }, draw: (R, P) => R.still(P.segs[0], 3.4), extra: () => S.opt.title + '|' + S.opt.sub, anim: { dur: BUNDLE, at: bundleAt } };
  watchTile(cv, spec);
  addPreview(b, cv, spec, { id: 'card:' + T.id, near: 40 });
  cards.push(b);
  return b;
}

export function syncThemes() {
  for (const b of cards) b.setAttribute('aria-checked', String(b.dataset.theme === S.opt.theme));
  syncRadios($('#themes'));
}

export function pickTheme(id) {
  if (S.opt.theme !== id) {
    S.opt.theme = id;
    saveOpt();
    syncThemes();
    emit('theme', id);
    refreshTiles();
  }
  showChange('start');
}
