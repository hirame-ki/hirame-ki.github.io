// 3단계 꾸미기 (PRD 4.3): 접고 펴는 옵션창 4개(프레임, 전환 효과, 특수효과, 색감)와 날짜 도장, 날짜 글.
// - 처음에는 모두 닫혀 있고(12-11 사용자 요청: 프레임이 펼쳐져 있으면 아래 옵션창이 있는지 안 보임), 머리를 누르면 펼쳐진다.
//   한 번에 하나만 열리고, 닫힌 머리에는 지금 고른 값의 이름과 작은 썸네일이 보인다(F3-1).
// - 모든 선택지는 미리보기 타일(160×90)이다. 고른 타일은 체크 아이콘과 테두리를 단다(F3-2).
// - 타일을 누르면 무대에 바로 반영하고, 그 효과가 잘 보이는 장면으로 가서 2초 재생한다(F3-10).
// - 고르는 규칙은 시안 renderOptions 와 같다. 다른 점: 전환 '직접 고르기'는 테마 추천과 같은 목록이어도 직접 고른 것으로 둔다
//   (시안은 같은 목록이면 추천으로 되돌렸다). 그래야 PRD F3-6의 두 방식이 화면과 늘 맞는다.
import { $, toast, clamp } from '../util.js';
import { S, th, stampOn, FRAMES, TR_NAMES, FXS, LOOKS, SPEEDS, SEASON_FX, saveOpt, on } from '../state.js';
import { GLD } from '../engine/gl.js';
import { watchTile, refreshTiles, stillPhoto, stillFx, transAt, photoSegs } from './tiles.js';
import { addPreview } from './preview.js';
import { showChange } from './stage.js';
import { tilePx, rovingRadios, syncRadios } from './theme-panel.js';
import { icon } from './icons.js';

const TRANS = () => Object.keys(TR_NAMES).filter((k) => GLD[k]);
const customTrans = () => S.opt.trans.filter((k) => GLD[k]);
const transSel = () => { const c = customTrans(); return c.length ? c : th().trans; };
let overlayVer = 0;

// 가까이 갔을 때의 움직임(preview.js). 전환은 앞뒤로 조금씩 멈췄다가 넘어가기를 되풀이한다.
const HOLD = 0.35;
// 멈춘 그림은 전환 한가운데(0.5)를 쓰는데, 한가운데가 거의 빈 종이인 전환은 그림이 드러난 때를 쓴다
const STILL_AT = { PhotoDevelop: 0.74, SketchDissolve: 0.64 };
const transLoop = (name, dur) => ({ dur, at: (R, P, u) => transAt(typeof name === 'function' ? name() : name, clamp((u - (dur - P.Tr) / 2) / P.Tr, 0, 1))(R, P) });
const SEASONS = ['spring', 'summer', 'autumn', 'winter'];

// 타일이 그리는 것. 옵션 하나만 바꾸고 나머지는 tiles.js 의 기본값이다.
const SPEC = {
  // 프레임: 가까이 가면 3초 동안 천천히 확대된다(F3-3). 정지 화면(1.2초)에서 이어서 그 장면 끝까지 간다.
  frame: (k) => ({ id: 'frame:' + k, opt: () => ({ frame: k === 'custom' && !S.overlay ? 'full' : k }), draw: stillPhoto(1.2), extra: k === 'custom' ? () => String(S.overlay ? overlayVer : 0) : null,
    anim: { dur: 3, loop: false, at: (R, P, u) => R.still(photoSegs(P)[0], 1.2 + u * 0.6) } }),
  // 전환: 가까이 가면 1.6초마다 A에서 B로 넘어가기를 되풀이한다(F3-5).
  trans: (k) => ({ id: 'trans:' + k, opt: { frame: 'full' }, draw: transAt(k, STILL_AT[k] || 0.5), anim: transLoop(k, 1.6) }),
  // 속도 타일: 전환이 시작되고 0.3초 뒤의 모습(빠를수록 많이 넘어가 있다). 전환은 테마 추천의 첫 번째.
  // 가까이 가면 그 속도로 넘어가기를 되풀이한다(F3-6).
  speed: (k) => ({ id: 'speed:' + k, opt: { speed: k, frame: 'full' }, draw: (R, P) => transAt(th().trans[0], (Tr) => Math.min(1, 0.3 / Tr))(R, P), anim: transLoop(() => th().trans[0], SPEEDS[k][1] + 2 * HOLD) }),
  // 특수효과: 가까이 가면 입자가 움직인다. '계절 따라'는 네 계절 효과를 1초씩 돌려 보여 준다(F3-7).
  fx: (k) => ({ id: 'fx:' + k, opt: { fx: k, frame: 'full' }, draw: stillFx(2.5),
    anim: k === 'none' ? null : k === 'auto' ? { dur: 4, at: (R, P, u) => stillFx(2.5 + u, 3, SEASON_FX[SEASONS[Math.min(3, Math.floor(u))]])(R, P) } : { dur: 30, at: (R, P, u) => stillFx(2.5 + u)(R, P) } }),
  look: (k) => ({ id: 'look:' + k, opt: { look: k, frame: 'full' }, draw: stillPhoto(1.2) }),
  // 날짜 도장은 오른쪽 아래 작은 숫자라서 그 부분을 4배로 확대한다.
  stamp: (on) => ({ id: 'stamp:' + on, opt: { stamp: on, frame: 'full' }, draw: stillPhoto(1.2), crop: [0.74, 0.74, 0.25, 0.25] }),
};

function tile(role, key, label, spec, onPick) {
  const b = document.createElement('button'), pic = document.createElement('span'), cv = document.createElement('canvas'), chk = document.createElement('span'), name = document.createElement('span');
  b.type = 'button';
  b.className = 'tile';
  b.dataset.key = key;
  b.setAttribute('role', role);
  pic.className = 'tile-pic';
  cv.width = 160 * tilePx(); cv.height = 90 * tilePx();
  chk.className = 'tile-check';
  chk.innerHTML = icon('check', { size: 16 });
  name.className = 'tile-name';
  name.textContent = label;
  pic.append(cv, chk);
  b.append(pic, name);
  b.addEventListener('click', onPick);
  watchTile(cv, spec);
  addPreview(b, cv, spec);
  return b;
}
const check = (b, on) => b.setAttribute('aria-checked', String(!!on));

/* ---------- 옵션창 ---------- */
const SECTIONS = [
  { key: 'frame', title: '프레임' },
  { key: 'trans', title: '전환 효과' },
  { key: 'fx', title: '특수효과' },
  { key: 'look', title: '색감' },
];
let openKey = null; // 처음에는 모두 닫힘(F3-1)
const parts = {};

function section({ key, title }) {
  const sec = document.createElement('section'), h = document.createElement('h3'), head = document.createElement('button'), body = document.createElement('div'), inner = document.createElement('div');
  const t = document.createElement('span'), now = document.createElement('span'), thumb = document.createElement('canvas'), val = document.createElement('span'), chev = document.createElement('span');
  sec.className = 'acc';
  sec.dataset.key = key;
  h.className = 'acc-h';
  head.type = 'button';
  head.className = 'acc-head';
  head.id = `acc-${key}-h`;
  head.setAttribute('aria-controls', `acc-${key}`);
  t.className = 'acc-title';
  t.textContent = title;
  now.className = 'acc-now';
  thumb.className = 'acc-thumb';
  thumb.width = 48 * tilePx(); thumb.height = 27 * tilePx();
  val.className = 'acc-val';
  now.append(thumb, val);
  chev.className = 'acc-chev';
  chev.innerHTML = icon('arrow-right', { size: 16 });
  head.append(t, now, chev);
  head.addEventListener('click', () => openSection(openKey === key ? null : key));
  h.append(head);
  body.className = 'acc-body';
  body.id = `acc-${key}`;
  body.setAttribute('role', 'region');
  body.setAttribute('aria-labelledby', head.id);
  inner.className = 'acc-inner';
  body.append(inner);
  sec.append(h, body);
  parts[key] = { sec, head, body, inner, thumb, val };
  return sec;
}

export function openSection(key) {
  openKey = key;
  for (const { key: k } of SECTIONS) {
    const p = parts[k], open = k === key;
    p.sec.classList.toggle('open', open);
    p.head.setAttribute('aria-expanded', String(open));
    p.body.inert = !open;
  }
}

function grid(label, role) {
  const g = document.createElement('div');
  g.className = 'tiles';
  g.setAttribute('role', role === 'radio' ? 'radiogroup' : 'group');
  g.setAttribute('aria-label', label);
  return g;
}

let frameTiles, transTiles, fxTiles, lookTiles, speedBtns, modeBtns, transHint, stampSw, datesSw;

function buildFrame(inner) {
  const g = grid('프레임', 'radio');
  frameTiles = Object.keys(FRAMES).map((k) => tile('radio', k, FRAMES[k], SPEC.frame(k), () => {
    if (k === 'custom' && (!S.overlay || S.opt.frame === 'custom')) { $('#ovlInput').click(); return; }
    S.opt.frame = k;
    afterPick('photo');
  }));
  const up = document.createElement('span');
  up.className = 'tile-up';
  up.innerHTML = `${icon('upload', { size: 20 })}<span>PNG 올리기</span>`;
  frameTiles.at(-1).querySelector('.tile-pic').append(up);
  g.append(...frameTiles);
  rovingRadios(g);
  const p = document.createElement('p');
  p.className = 'hint small';
  p.textContent = '내 PNG 프레임: 가운데가 투명한 16:9 PNG를 올리면 사진 위에 덮어요.';
  inner.append(g, p);
}

function buildTrans(inner) {
  const seg = document.createElement('div');
  seg.className = 'seg';
  seg.setAttribute('role', 'radiogroup');
  seg.setAttribute('aria-label', '전환 고르는 방식');
  modeBtns = [['theme', '테마 추천 섞기'], ['custom', '직접 고르기']].map(([k, label]) => {
    const b = document.createElement('button');
    b.type = 'button';
    b.className = 'seg-btn';
    b.dataset.key = k;
    b.setAttribute('role', 'radio');
    b.textContent = label;
    b.addEventListener('click', () => {
      const isCustom = customTrans().length > 0;
      if (k === 'theme' && isCustom) S.opt.trans = [];
      else if (k === 'custom' && !isCustom) S.opt.trans = [...th().trans];
      else return;
      afterPick('trans');
    });
    return b;
  });
  seg.append(...modeBtns);
  rovingRadios(seg);
  transHint = document.createElement('p');
  transHint.className = 'hint small';
  // 속도: 버튼마다 그 속도의 작은 미리보기 (F3-6)
  const sp = document.createElement('div'), spl = document.createElement('p');
  sp.className = 'speeds';
  sp.setAttribute('role', 'radiogroup');
  sp.setAttribute('aria-label', '전환 속도');
  spl.className = 'sub-label';
  spl.textContent = '속도';
  speedBtns = Object.keys(SPEEDS).map((k) => {
    const b = tile('radio', k, `${SPEEDS[k][0]} ${SPEEDS[k][1]}초`, SPEC.speed(k), () => { S.opt.speed = k; afterPick('trans'); });
    b.classList.add('speed');
    return b;
  });
  sp.append(...speedBtns);
  rovingRadios(sp);
  const g = grid('전환 효과', 'checkbox'), gl = document.createElement('p');
  gl.className = 'sub-label';
  gl.textContent = '효과';
  transTiles = TRANS().map((k) => tile('checkbox', k, TR_NAMES[k], SPEC.trans(k), () => {
    const sel = transSel(), cur = sel.includes(k) ? sel.filter((x) => x !== k) : [...sel, k];
    S.opt.trans = cur;
    if (!cur.length) toast('효과를 하나도 고르지 않아 테마 추천으로 돌아갔어요.');
    afterPick('trans', k);
  }));
  g.append(...transTiles);
  inner.append(seg, transHint, spl, sp, gl, g);
}

function buildFx(inner) {
  const g = grid('특수효과', 'radio');
  fxTiles = Object.keys(FXS).map((k) => tile('radio', k, FXS[k], SPEC.fx(k), () => { S.opt.fx = k; afterPick('here'); }));
  g.append(...fxTiles);
  rovingRadios(g);
  const p = document.createElement('p');
  p.className = 'hint small';
  p.textContent = '계절 따라: 봄 벚꽃, 여름 반짝이, 가을 낙엽, 겨울 눈이 그 달 사진에 내려요.';
  inner.append(g, p);
}

function buildLook(inner) {
  const g = grid('색감', 'radio');
  lookTiles = Object.keys(LOOKS).map((k) => tile('radio', k, LOOKS[k], SPEC.look(k), () => { S.opt.look = k; afterPick('photo'); }));
  g.append(...lookTiles);
  rovingRadios(g);
  inner.append(g);
}

// 날짜 도장 (F3-9): 스위치 옆에 켠 모습과 끈 모습을 작게 나란히
function buildStamp(host) {
  host.textContent = '';
  const box = document.createElement('div'), txt = document.createElement('div'), b = document.createElement('b'), d = document.createElement('span'), pair = document.createElement('div');
  box.className = 'stamp-row';
  txt.className = 'stamp-text';
  b.id = 'stampLabel';
  b.textContent = '날짜 도장';
  d.className = 'hint small';
  d.textContent = '필름 카메라처럼 찍은 날짜를 주황 숫자로 넣어요.';
  txt.append(b, d);
  pair.className = 'stamp-pair';
  for (const on of [true, false]) {
    const f = document.createElement('figure'), cv = document.createElement('canvas'), cap = document.createElement('figcaption');
    cv.width = 72 * tilePx(); cv.height = 40 * tilePx();
    cap.textContent = on ? '켬' : '끔';
    f.append(cv, cap);
    watchTile(cv, SPEC.stamp(on));
    pair.append(f);
  }
  stampSw = document.createElement('button');
  stampSw.type = 'button';
  stampSw.className = 'switch';
  stampSw.id = 'stampSwitch';
  stampSw.setAttribute('role', 'switch');
  stampSw.setAttribute('aria-labelledby', 'stampLabel');
  stampSw.innerHTML = '<i></i>';
  stampSw.addEventListener('click', () => { S.opt.stamp = !stampOn(); afterPick('photo'); });
  box.append(stampSw, txt, pair);
  host.append(box, buildDates());
}

// 날짜 글 (F3-11, 12-23 사용자 요청): 테마가 사진 곁에 쓰는 찍은 날짜(「6월 16일」, 큰 날짜 숫자, 요일)를 켜고 끈다. 날짜 도장과는 따로다.
// 끄면 날짜 자리에 사진 번호가 대신 나오지 않게 번호('No. 003', '3 / 12')도 함께 쓰지 않는다(themes2.js 의 nLab, 12-23 사용자 요청).
// 자리가 테마마다 달라 작은 그림은 두지 않는다. 누르면 무대가 다음 사진으로 가서 바로 보여 준다.
function buildDates() {
  const box = document.createElement('div'), txt = document.createElement('div'), b = document.createElement('b'), d = document.createElement('span');
  box.className = 'stamp-row solo';
  txt.className = 'stamp-text';
  b.id = 'datesLabel';
  b.textContent = '날짜 글';
  d.className = 'hint small';
  d.textContent = '사진 곁에 찍은 날짜를 「6월 16일」처럼 써요. 끄면 날짜도 사진 번호도 나오지 않아요.';
  txt.append(b, d);
  datesSw = document.createElement('button');
  datesSw.type = 'button';
  datesSw.className = 'switch';
  datesSw.id = 'datesSwitch';
  datesSw.setAttribute('role', 'switch');
  datesSw.setAttribute('aria-labelledby', 'datesLabel');
  datesSw.innerHTML = '<i></i>';
  datesSw.addEventListener('click', () => { S.opt.dates = S.opt.dates === false; afterPick('photo'); });
  box.append(datesSw, txt);
  return box;
}

function afterPick(where, name) {
  saveOpt();
  syncDecor();
  showChange(where, name);
}

// 지금 값에 맞게 체크, 이름, 닫힌 머리의 썸네일을 맞춘다.
export function syncDecor() {
  if (!frameTiles) return;
  const T = th(), custom = customTrans(), sel = transSel();
  const frameNow = S.opt.frame === 'custom' && !S.overlay ? 'theme' : S.opt.frame;
  for (const b of frameTiles) check(b, b.dataset.key === frameNow);
  frameTiles[0].querySelector('.tile-name').textContent = `테마 기본 · ${FRAMES[T.frame]}`;
  frameTiles.at(-1).classList.toggle('empty', !S.overlay);
  for (const b of transTiles) { check(b, sel.includes(b.dataset.key)); b.classList.toggle('rec', !custom.length); }
  for (const b of modeBtns) check(b, (b.dataset.key === 'custom') === custom.length > 0);
  // 전환은 고른 것 중에서 장면마다 무작위로 고른다(plan.js, 바로 앞과 같은 것은 피함). 12-11 사용자 요청으로 '무작위'를 밝혀 적는다.
  transHint.textContent = custom.length > 1 ? `고른 효과 ${custom.length}개 중 하나를 장면이 바뀔 때마다 무작위로 써요. 타일을 눌러 넣고 빼요.`
    : custom.length ? '고른 효과 하나를 모든 장면에 써요. 타일을 눌러 넣고 빼요.'
      : `${T.name} 추천 효과 ${T.trans.length}개 중 하나를 장면이 바뀔 때마다 무작위로 써요. 봄·겨울 챕터는 벚꽃 바람·눈송이로 넘어가요.`;
  for (const b of speedBtns) check(b, b.dataset.key === S.opt.speed);
  for (const b of fxTiles) check(b, b.dataset.key === S.opt.fx);
  for (const b of lookTiles) check(b, b.dataset.key === S.opt.look);
  lookTiles[0].querySelector('.tile-name').textContent = `테마 기본 · ${LOOKS[T.look]}`;
  stampSw.setAttribute('aria-checked', String(!!stampOn()));
  datesSw.setAttribute('aria-checked', String(S.opt.dates !== false));
  for (const g of document.querySelectorAll('#decor [role="radiogroup"]')) syncRadios(g);
  // 닫힌 머리: 지금 값 이름 + 그 타일의 작은 썸네일
  const heads = {
    frame: [frameNow === 'theme' ? `테마 기본 · ${FRAMES[T.frame]}` : FRAMES[frameNow], SPEC.frame(frameNow)],
    trans: [`${custom.length ? `직접 고르기 ${custom.length}개` : '테마 추천'}${sel.length > 1 ? ' · 무작위' : ''} · ${SPEEDS[S.opt.speed] ? SPEEDS[S.opt.speed][0] : '보통'}`, SPEC.trans(sel[0])],
    fx: [FXS[S.opt.fx], SPEC.fx(S.opt.fx)],
    look: [S.opt.look === 'theme' ? `테마 기본 · ${LOOKS[T.look]}` : LOOKS[S.opt.look], SPEC.look(S.opt.look)],
  };
  for (const [k, [label, spec]] of Object.entries(heads)) {
    const p = parts[k];
    p.val.textContent = label;
    if (!p.thumb._tile || p.thumb._tile.id !== spec.id) watchTile(p.thumb, spec);
  }
  refreshTiles();
}

export function renderDecor() {
  const host = $('#decor');
  host.textContent = '';
  for (const s of SECTIONS) host.append(section(s));
  buildFrame(parts.frame.inner);
  buildTrans(parts.trans.inner);
  buildFx(parts.fx.inner);
  buildLook(parts.look.inner);
  buildStamp($('#stampBox'));
  openSection(openKey);
  syncDecor();
}

export function bindDecor() {
  renderDecor();
  // 내 PNG 프레임 (F3-4): 고르면 타일과 미리보기에 바로 반영한다. 그림은 저장하지 않는다.
  $('#ovlInput').addEventListener('change', async (e) => {
    const f = e.target.files[0];
    e.target.value = '';
    if (!f) return;
    try {
      const bmp = await createImageBitmap(f);
      if (S.overlay && S.overlay.close) S.overlay.close();
      S.overlay = bmp;
      overlayVer++;
      S.opt.frame = 'custom';
      if (Math.abs(bmp.width / bmp.height - 16 / 9) > 0.05) toast('16:9가 아닌 그림이라 화면에 맞게 늘여서 덮어요.');
      afterPick('photo');
    } catch (er) {
      console.warn(er);
      toast('이 그림은 열 수 없어요. 가운데가 투명한 PNG 파일을 골라 주세요.');
    }
  });
  on('theme', syncDecor);
}
