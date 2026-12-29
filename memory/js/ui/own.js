// 사진·영상마다 따로 정하기 (PRD F1-23, 12-29 사용자 요청 "전체적용이 있고 개별 적용도", "사진이나 영상마다 테마를 다르게", "특정 사진을 전체화면으로").
// - 나오는 시간: 사진만(it.sec, 초). 정하지 않으면 4단계의 '사진 한 장 시간'(음악에 맞추면 자동)을 따른다. 영상 길이는 쓸 부분(clip.js)으로 정한다.
// - 모습(it.scene): 전체 설정대로 / 화면 가득 / 전부 보이기 / 테마 20종. 타일은 그 사진을 그 모습으로 그린 그림이다.
// - ownFields: 사진 다듬기 창(photo.js)과 쓸 부분 고르기 창(clip.js)에 넣는 칸. openOwn: 여러 장을 골라 한 번에 정하는 창.
// - 파일은 바꾸지 않는다. 고른 값은 작업 파일(media/saved.js)에 함께 담긴다.
import { clamp } from '../util.js';
import { S, SCENES, SEC_MIN, SEC_MAX, secOf, sceneOf, sceneName } from '../state.js';
import { THEMES, THEME_ORDER, fontsReady, loadFont, fontIdOf } from '../engine/themes.js';
import { Renderer } from '../engine/renderer.js';
import { buildPlan } from '../engine/plan.js';
import { rovingRadios, syncRadios } from './theme-panel.js';
import { icon } from './icons.js';

const STEP = 0.5, TW = 288, TH = 162;
const r1 = (v) => Math.round(v * 10) / 10;
export const secText = (v) => `${r1(v)}초`;
const baseSec = () => (S.music && S.opt.fit ? '음악에 맞춰 자동' : secText(S.opt.psec));
// '5초 · 화면 가득'. 따로 정한 것이 없으면 빈 글.
export const ownText = (it) => [secOf(it) ? secText(secOf(it)) : '', sceneOf(it) ? sceneName(sceneOf(it)) : ''].filter(Boolean).join(' · ');

// 모든 사진이 같은 값이면 그 값, 섞여 있으면 undefined
const common = (list, f) => { const v = f(list[0]); return list.every((x) => f(x) === v) ? v : undefined; };

/* ---------- 모습 타일 그리기 ---------- */
// 영상과 같은 계획에서 이 사진의 장면을 찾아 모습만 바꿔 그린다. 영상에 들어가지 않는 사진(학년도 밖)은 장면을 하나 지어 쓴다.
function painter(it) {
  const R = new Renderer(TW, TH, 'mini');
  let P = null;
  const plan = () => {
    if (P) return;
    P = buildPlan();
    let s = P.segs.find((x) => x.item === it);
    if (!s) s = { kind: it.type === 'video' ? 'video' : 'photo', item: it, month: it.gkey % 100, dur: 3, start: 6, i: 1, seed: 7, fx: null };
    R.plan = P; R.seg0 = { ...s, fx: null };
  };
  return {
    async draw(cv, scene) {
      plan();
      const item = Object.assign(Object.create(it), { scene: scene || undefined });
      const o = { theme: THEMES[scene] ? scene : S.opt.theme };
      await Promise.all([fontsReady, loadFont(fontIdOf(o.theme)), R.load(item)]);
      if (R.dead) return;
      R.lk = 'none';
      R.still({ ...R.seg0, item }, Math.min(1.4, R.seg0.dur * 0.6));
      cv.getContext('2d').drawImage(R.out, 0, 0, cv.width, cv.height);
      cv.dataset.drawn = scene || 'all';
    },
    dispose: () => R.dispose(),
  };
}

// 창에 넣는 칸. 돌려주는 값: { el, value(), dispose() }. value() 는 바꾼 것만 담는다({ sec, scene }, null 은 전체 설정대로).
export function ownFields(items, { onEnter = null } = {}) {
  const photos = items.filter((i) => i.type === 'photo'), many = items.length > 1, el = document.createElement('div');
  const what = many ? `고른 ${items.length}개` : items[0].type === 'video' ? '이 영상' : '이 사진';
  const st = { sec: photos.length ? common(photos, (i) => secOf(i) || null) : null, scene: common(items, (i) => sceneOf(i)) }, was = { ...st };
  el.className = 'own';
  el.innerHTML = `
    ${photos.length ? `<div class="own-time">
      <div class="own-top"><label class="field-label" for="ownSec">나오는 시간</label><span class="own-now" id="ownNow" aria-live="polite"></span></div>
      <div class="own-row">
        <div class="own-num">
          <button type="button" class="own-step" data-own="-1" aria-label="0.5초 줄이기">−</button>
          <input type="number" id="ownSec" inputmode="decimal" min="${SEC_MIN}" max="${SEC_MAX}" step="${STEP}" aria-describedby="ownNow"><span aria-hidden="true">초</span>
          <button type="button" class="own-step" data-own="1" aria-label="0.5초 늘리기">+</button>
        </div>
        <button type="button" class="fchip" id="ownAll" aria-pressed="false">전체 설정대로</button>
      </div>
    </div>` : ''}
    <div class="own-look">
      <div class="own-top"><span class="field-label" id="ownLookLabel">${what}의 모습</span><span class="own-now" id="ownLookNow" aria-live="polite"></span></div>
      <div class="own-strip" role="radiogroup" aria-labelledby="ownLookLabel"></div>
    </div>`;
  // 시간 칸은 창에 따라 다른 자리로 옮겨지므로(photo.js) 처음에 모두 찾아 둔다
  const found = {}, q = (s) => found[s] || (found[s] = el.querySelector(s)), inp = q('#ownSec'), strip = q('.own-strip'), tiles = [];

  if (inp) for (const s of ['#ownAll', '#ownNow', '.own-time']) q(s);

  /* ---- 시간 ---- */
  function paintSec(typing) {
    if (!inp) return;
    if (!typing) inp.value = st.sec ? String(r1(st.sec)) : '';
    inp.placeholder = st.sec === undefined ? '섞임' : S.music && S.opt.fit ? '자동' : String(S.opt.psec);
    q('#ownAll').setAttribute('aria-pressed', String(st.sec === null));
    q('#ownNow').textContent = st.sec === undefined ? '사진마다 달라요' : st.sec === null ? `전체 설정(${baseSec()})을 따라요` : `${what}만 ${secText(st.sec)}`;
  }
  const setSec = (v, typing = false) => { st.sec = v == null ? null : r1(clamp(v, SEC_MIN, SEC_MAX)); paintSec(typing); };
  if (inp) {
    inp.addEventListener('input', () => { const v = parseFloat(inp.value); if (Number.isFinite(v)) setSec(v, true); else if (!inp.value && !inp.validity.badInput) setSec(null, true); });
    inp.addEventListener('blur', () => paintSec());
    inp.addEventListener('keydown', (e) => { if (e.key === 'Enter' && !e.isComposing) { e.preventDefault(); if (onEnter) onEnter(); } });
    q('.own-time').addEventListener('click', (e) => {
      const b = e.target.closest('[data-own]');
      if (b) setSec((st.sec || S.opt.psec) + STEP * +b.dataset.own);
      else if (e.target.closest('#ownAll')) setSec(null);
    });
  }

  /* ---- 모습 ---- */
  function paintLook() {
    for (const b of tiles) b.setAttribute('aria-checked', String(st.scene !== undefined && b.dataset.scene === (st.scene || '')));
    syncRadios(strip);
    q('#ownLookNow').textContent = st.scene === undefined ? '서로 달라요' : st.scene ? sceneName(st.scene) : `전체 설정(${THEMES[S.opt.theme].name})을 따라요`;
  }
  for (const id of ['', ...Object.keys(SCENES), ...THEME_ORDER]) {
    const b = document.createElement('button'), pic = document.createElement('span'), cv = document.createElement('canvas'), ck = document.createElement('span'), nm = document.createElement('span');
    b.type = 'button'; b.className = 'own-tile tile'; b.dataset.scene = id; b.setAttribute('role', 'radio');
    pic.className = 'tile-pic'; cv.width = TW; cv.height = TH; cv.setAttribute('aria-hidden', 'true');
    ck.className = 'tile-check'; ck.innerHTML = icon('check', { size: 16 });
    nm.className = 'tile-name'; nm.textContent = id ? sceneName(id) : '전체 설정대로';
    pic.append(cv, ck); b.append(pic, nm);
    b.addEventListener('click', () => { st.scene = id || null; paintLook(); });
    tiles.push(b); strip.append(b);
  }
  rovingRadios(strip);
  // 마우스 바퀴로도 옆으로 넘긴다
  strip.addEventListener('wheel', (e) => { if (e.deltaX || e.shiftKey || !e.deltaY) return; const x = strip.scrollLeft; strip.scrollLeft += e.deltaY; if (strip.scrollLeft !== x) e.preventDefault(); }, { passive: false });
  const pen = painter(items.find((i) => !i.bad) || items[0]);
  let dead = false;
  (async () => {
    for (const b of tiles) {
      if (dead) return;
      try { await pen.draw(b.querySelector('canvas'), b.dataset.scene); } catch (e) { console.warn('모습 타일을 그리지 못했어요', b.dataset.scene, e); }
      await new Promise((r) => setTimeout(r));
    }
    if (!dead) strip.dataset.ready = '1';
  })();
  paintSec();
  paintLook();
  return {
    el,
    // 창을 연 뒤에 고른 타일이 보이게 옮긴다
    shown() { const b = tiles.find((x) => x.getAttribute('aria-checked') === 'true'); if (b) strip.scrollLeft = Math.max(0, b.offsetLeft - strip.offsetLeft - 60); },
    value() { const v = {}; if (st.sec !== was.sec) v.sec = st.sec; if (st.scene !== was.scene) v.scene = st.scene; return v; },
    dispose() { dead = true; pen.dispose(); },
  };
}

/* ---------- 여러 장을 한 번에 ---------- */
export function openOwn(items, { onApply = null, onClose = null } = {}) {
  items = items.filter((i) => i && !i.bad);
  if (!items.length || document.querySelector('dialog[open]')) return false;
  const dlg = document.createElement('dialog'), vids = items.filter((i) => i.type === 'video').length;
  dlg.className = 'clipdlg owndlg side';
  dlg.setAttribute('aria-labelledby', 'ownTitle');
  dlg.innerHTML = `
    <div class="clip-head">
      <div class="clip-heading"><h2 class="clip-title" id="ownTitle">고른 ${items.length}개 한 번에 정하기</h2><p class="clip-file"></p></div>
      <button type="button" class="btn ghost clip-x" data-act="cancel" aria-label="닫기">${icon('close', { size: 20 })}</button>
    </div>
    <div class="clip-foot">
      <button type="button" class="btn ghost" data-act="cancel">취소</button>
      <button type="button" class="btn primary" data-act="apply">적용</button>
    </div>`;
  dlg.querySelector('.clip-file').textContent = vids ? (vids === items.length ? '영상 길이는 영상을 두 번 눌러 쓸 부분으로 정해요' : `시간은 사진 ${items.length - vids}장에만 쓰여요. 영상 길이는 영상을 두 번 눌러 정해요`) : '고른 사진에만 쓰이고, 나머지는 전체 설정을 따라요';
  let closed = false;
  const close = () => { if (closed) return; closed = true; own.dispose(); if (dlg.open) dlg.close(); dlg.remove(); if (onClose) onClose(); };
  const apply = () => { const v = own.value(); close(); if (onApply && Object.keys(v).length) onApply(v); };
  const own = ownFields(items, { onEnter: apply });
  dlg.querySelector('.clip-foot').before(own.el);
  dlg.addEventListener('keydown', (e) => { if (e.key !== 'Escape' && e.key !== 'Tab') e.stopPropagation(); });
  dlg.addEventListener('click', (e) => { const b = e.target.closest('[data-act]'); if (b) (b.dataset.act === 'apply' ? apply : close)(); });
  dlg.addEventListener('cancel', (e) => { e.preventDefault(); close(); });
  document.body.append(dlg);
  dlg.showModal();
  own.shown();
  return true;
}
