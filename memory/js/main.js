// 시작, 기능 확인, 단계 전환 (PRD 3장, 8.3)
import { $, toast, fmt, reducedMotion, mb, say, quarter, inApp, chromeLink, isPC } from './util.js';
import { S, UI, th, frameStyle, FRAMES, TR_NAMES, on, emit, fixYear, usable, inScope, yearsOf, itemYears, isYearKey, saveOpt, syOf, clipOf, secOf, sceneOf, CSEC_ALL, START_MONTHS, isSchoolYear, yearName, outName, endYear, endMonth } from './state.js';
import { icon, hydrateIcons } from './ui/icons.js';
import { STEPS, STEP, STEP_ART, STEP_DECO, renderStepper, bindTips } from './ui/stepper.js';
import { rollHTML, reveal } from './ui/motion.js';
import { renderTimeline, bindStage, stageShown, seekChapter, seekTo, stageState, stageRest, replan, render, changed, showChange, requestRedraw, setPlaying, itemNow, seekItem } from './ui/stage.js';
import { renderBoard, bindBoard, boardShown, goMonth, highlight, clearUndo, resetBoardView, boardInfo, moveItems, removeItems, undoLast, needsCheck, tidyBoard, editItem, ownItems, clearOwn } from './ui/board.js';
import { bindProject, saveProject, loadProject } from './ui/project.js';
import { similarGroups, overLimit } from './ui/tidy.js';
import { bindMusic, setMusic, addMusic, isAudio, musicShown, syncMusic } from './ui/music.js';
import { bindMusicLine, musicLineShown } from './ui/musicline.js';
import { rovingRadios, syncRadios, renderThemes, pickTheme, syncThemes, showPicked, renderFonts, pickFont } from './ui/theme-panel.js';
import { bindDecor, openSection, syncDecor } from './ui/decor.js';
import { bindTexts, cleanNames, renderTexts } from './ui/texts.js';
import { bindRecover, gfxRestores } from './ui/recover.js';
import { renderWho } from './ui/who.js';
import { bindTyping, typing } from './ui/typing.js';
import { bindIosPick } from './ui/ios-pick.js';
import { bindReopened } from './ui/reopened.js';
import { askBrowser } from './ui/inapp.js';
import { tilesBusy, tilesRest, tileCacheSize, CACHE_MAX, redrawTiles } from './ui/tiles.js';
import { bindPreview, previewState, stop as stopPreview } from './ui/preview.js';
import { bindMake, makeShown, makeView, makeState, makeBlob, cancelMake, videoBps, estimate } from './ui/make.js';
import { audioCodec } from './engine/export.js';
import { buildPlan, parseNames } from './engine/plan.js';
import { THEMES, FONTS, FONT_ORDER, THEME_FONT } from './engine/themes.js';
import { GLT, GLD } from './engine/gl.js';
import { detectBeat, musicSpan, musicGain, mixAudio, mixParts, duckWins, duckGain, clipGain } from './engine/audio.js';
import { addFiles, filesFrom, importing } from './media/import.js';
import { clipIsOpen } from './ui/clip.js';
import { makeSamples } from './media/samples.js';

const TEST = new URLSearchParams(location.search).has('test');

/* ---------- 단계 ---------- */
// '사진 9장 · 영상 1개'. 한쪽이 0이면 그쪽은 쓰지 않는다('사진 0장' 대신 '영상 1개').
const whatText = (p, v) => [p && `사진 ${p}장`, v && `영상 ${v}개`].filter(Boolean).join(' · ');
function summaries() {
  const use = S.items.filter(usable), p = use.filter((i) => i.type === 'photo').length, v = use.length - p;
  const T = th(), custom = S.opt.trans.filter((k) => TR_NAMES[k]), list = custom.length ? custom : T.trans;
  const tr = list.length ? TR_NAMES[list[0]] + (list.length > 1 ? ` 외 ${list.length - 1}` : '') : '';
  return [
    T.name,
    use.length ? whatText(p, v) : '아직 없음',
    `${FRAMES[frameStyle()]} · ${tr}`,
    `${S.music ? '음악 ' + fmt(S.music.dur) : '음악 없음'} · 사진 ${S.music && S.opt.fit ? '자동' : S.opt.psec + '초'}`,
    S.opt.title || '제목 없음',
    `${S.opt.res}p · ${S.opt.fps}fps${S.opt.shape === 'tall' ? ' · 세로' : ''}`,
  ];
}

// 사진 넣기(2단계)를 지나 그다음 단계로 가려면 영상에 들어갈 사진이 있어야 한다. 테마(1단계)와 사진 넣기 사이는 언제든 오간다.
function canEnter(n) {
  if (n <= STEP.photos) return true;
  if (!S.items.length) { toast('사진이나 영상을 1개 이상 넣어 주세요. 예시 사진으로 둘러볼 수도 있어요.'); return false; }
  if (!S.items.some(usable)) { toast(`영상에 넣을 사진이 없어요. ${isSchoolYear() ? '학년도' : '연도'}를 바꾸거나 사진을 달 칸으로 옮겨 주세요.`); return false; }
  return true;
}

export function refresh() {
  renderStepper($('#steps'), $('#stepsShort'), { step: UI.step, reached: UI.reached, summaries: summaries() }, goStep);
  const next = $('#next');
  const has = S.items.some(usable);
  next.setAttribute('aria-disabled', String((UI.step === STEP.photos && !has) || !!UI.making || (UI.step === STEPS.length && !!UI.saving)));
  // [기본값으로 바로 만들기]는 넣은 사진이 있을 때만 보인다
  $('#quick').hidden = UI.step === STEPS.length || !has;
  // 사진을 넣기 전의 1단계에서는 빈 월 타임라인을 감춘다(미리보기는 예시 사진으로 보여 준다, stage.js)
  $('#app').classList.toggle('no-items', !S.items.length);
}

export function goStep(n, { force = false } = {}) {
  n = Math.max(1, Math.min(STEPS.length, n));
  // 영상을 만드는 동안에는 다른 단계로 옮기지 않는다(엔진이 그리는 중에 옵션을 읽으므로, PRD F6-3)
  if (UI.making && n !== UI.step) { toast('영상을 만드는 중이에요. 다 만들거나 그만둔 뒤에 옮겨 주세요.'); return; }
  if (!force && n > UI.reached && n !== UI.step + 1) return;
  if (!force && n > UI.step && !canEnter(n)) return;
  const changed = n !== UI.step;
  UI.step = n;
  UI.reached = Math.max(UI.reached, n);
  $('#app').dataset.step = String(n);
  // 단계 번호와 제목은 단계가 바뀔 때 가려진 줄 안에서 아래에서 올라온다(motion.js)
  reveal($('#panelKicker'), `${n} / ${STEPS.length}`, changed);
  reveal($('#panelTitle'), STEPS[n - 1].name, changed);
  // 좁은 화면(휴대폰)에서는 마우스 대신 손가락으로 하는 방법을 적는다
  $('#panelDesc').textContent = (matchMedia('(max-width: 899px)').matches && STEPS[n - 1].descNarrow) || STEPS[n - 1].desc;
  // 단계 대표 물건: 단계가 바뀌면 그림을 갈고 한 번 튀어 오른다
  const obj = $('#panelObj'), art = `assets/art/${STEP_ART[n - 1]}.webp`;
  if (obj.getAttribute('src') !== art) obj.setAttribute('src', art);
  // 곁의 작은 그림 셋도 단계마다 갈고, 차례로 튀어 오른 뒤 둥둥 떠 있는다
  const deco = $('#panelDeco');
  [...deco.children].forEach((im, i) => { const src = `assets/art/${STEP_DECO[n - 1][i]}.webp`; if (im.getAttribute('src') !== src) im.setAttribute('src', src); });
  if (changed && !reducedMotion()) { for (const e of [obj, deco]) { e.classList.remove('pop'); void e.offsetWidth; e.classList.add('pop'); } }
  for (const sec of document.querySelectorAll('.step-body')) {
    const on = +sec.dataset.step === n;
    sec.hidden = !on;
    if (on && changed && !reducedMotion()) { sec.classList.remove('enter'); void sec.offsetWidth; sec.classList.add('enter'); }
  }
  if (n === STEP.theme) showPicked(); // 좁은 화면: 고른 테마 카드가 가운데에 오게
  $('#board').hidden = n !== STEP.photos;
  $('#viewer').hidden = n === STEP.photos;
  stageShown(n !== STEP.photos && (n !== STEPS.length || makeView() === 'preview'));
  // 사진을 넣는 동안에는 미리보기와 타일이 들고 있던 그림을 비운다(12-30, PRD 8.5). 더 넣을 때 메모리가 모자라면 사파리가 페이지를 다시 연다.
  tilesRest(n === STEP.photos);
  if (n === STEP.photos) { stageRest(); boardShown(); }
  musicShown(n === 4);
  musicLineShown(n === 4);
  $('#prev').hidden = n === 1;
  const next = $('#next');
  next.innerHTML = n === STEPS.length ? `${icon('gift', { size: 20 })}${rollHTML('영상 만들기')}` : `${rollHTML('다음')}${icon('arrow-right', { size: 20 })}`;
  next.setAttribute('aria-label', n === STEPS.length ? '영상 만들기' : '다음'); // 글자를 한 자씩 감싸므로 읽어 주는 이름을 따로 둔다
  next.dataset.role = n === STEPS.length ? 'make' : 'next';
  makeShown(n === STEPS.length);
  if (changed) $('#panelBody').scrollTop = 0;
  // 좁은 화면(휴대폰)은 화면 전체를 내려 보므로, 단계가 바뀌면 맨 위부터 보이게 한다(12-15 사용자 보고: 다음을 누르면 새 단계의 맨 아래가 보였다)
  if (changed) scrollTo({ top: 0, left: 0, behavior: 'instant' });
  refresh();
  sizeScreen();
}

/* ---------- 무대 크기 (PRD 2장: 높이 기준, 16:9, 무대 너비를 넘지 않음) ---------- */
function sizeScreen() {
  const viewer = $('#viewer'), wrap = $('#screenWrap'), scr = $('#screen'), bars = [$('#playbar'), $('#mtl')].filter((b) => !b.hidden);
  if (viewer.hidden) return;
  const stacked = matchMedia('(max-width: 899px)').matches;
  // 좁은 화면에서는 무대의 겉 상자가 풀려 있어(display: contents) 너비를 미리보기 감싸개에서 잰다
  const W = (stacked ? wrap : viewer).clientWidth, H = stacked ? typing.room : viewer.clientHeight - bars.reduce((a, b) => a + b.offsetHeight, 0);
  const h = Math.max(90, Math.floor(Math.min(H, (W * 9) / 16))), w = Math.floor((h * 16) / 9);
  scr.style.width = w + 'px';
  scr.style.height = h + 'px';
  wrap.style.height = h + 'px';
  // 좁은 화면: 아래로 내리면 미리보기가 오른쪽 위에 작게(너비 168px 남짓) 붙어 따라온다
  scr.style.setProperty('--mini', String(Math.min(0.5, 168 / w).toFixed(3)));
  for (const b of bars) b.style.maxWidth = Math.max(w, 320) + 'px';
}

/* ---------- 사진이 바뀔 때 (PRD 4.1) ---------- */
function itemsChanged() {
  fixYear();
  renderBoard();
  renderTimeline(pickMonth);
  renderStepOne();
  refresh();
}
// 월 타임라인 누르기: 사진 넣기(2단계)는 보드의 그 달로, 나머지 단계는 미리보기의 그 달 챕터로 (PRD 2장)
function pickMonth(key) {
  if (UI.step === STEP.photos) goMonth(key);
  else if (!seekChapter(key) && !seekBin(key)) toast(`${isYearKey(key) ? yearName(key) : (key % 100) + '월'}에는 영상에 들어가는 사진이 없어요. 2단계에서 이 ${isYearKey(key) ? '해' : '달'} 칸에 사진을 넣을 수 있어요.`);
}

// 그 칸의 챕터가 없을 때(연도별 정리만 켠 채 해 안의 달은 챕터가 없다): 그 칸의 첫 사진으로 간다
function seekBin(key) {
  const P = stageState().plan, s = P && P.segs.find((x) => x.item && (x.bin === key || syOf(x.item.gkey) === key));
  if (!s) return false;
  seekTo(s.start + Math.min(P.Tr + 0.15, s.dur / 2));
  return true;
}
// 연도별·월별 정리 스위치 (PRD F1-21, 12-24 사용자 요청)
function setGroup(k) {
  if (UI.making) { toast('영상을 만드는 중이에요. 다 만들거나 그만둔 뒤에 바꿔 주세요.'); return; }
  S.opt[k] = k === 'byYear' ? !S.opt.byYear : S.opt.byMonth === false;
  saveOpt();
  resetBoardView();
  emit('items');
  const n = itemYears().length;
  toast(k === 'byYear' ? (S.opt.byYear ? (n > 1 ? `사진이 있는 ${n}개 해를 모두 넣고, 해마다 챕터를 넣어요.` : '해 챕터를 넣어요. 다른 해의 사진을 넣으면 해마다 나눠 드려요.') : `${yearName(S.year)} 한 해만 넣어요.`)
    : S.opt.byMonth ? '달마다 칸을 나누고 챕터를 넣어요.' : '달 챕터를 뺐어요. 찍은 순서대로 이어져요.');
}

// 한 해를 시작하는 달 (PRD F1-22, 12-26 사용자 요청: 1·2월부터 시작하게)
function setStart(m) {
  if (m === S.opt.startM) return;
  if (UI.making) { toast('영상을 만드는 중이에요. 다 만들거나 그만둔 뒤에 바꿔 주세요.'); return; }
  S.opt.startM = m;
  saveOpt();
  if (!S.items.some(usable)) S.yearPinned = false; // 고른 해에 남은 사진이 없으면 사진이 가장 많은 해로 다시 정한다
  resetBoardView();
  emit('items');
}
function bindStart() {
  const seg = $('#startMonth');
  for (const m of START_MONTHS) {
    const b = document.createElement('button');
    Object.assign(b, { type: 'button', className: 'seg-btn', textContent: m + '월' });
    b.setAttribute('role', 'radio');
    b.dataset.v = String(m);
    b.addEventListener('click', () => setStart(m));
    seg.append(b);
  }
  rovingRadios(seg);
}

const np0 = () => S.items.filter((i) => i.type === 'photo' && !i.sample && !i.bad && inScope(i)).length; // 정리할 수 있는 사진 수
// 1단계 패널: 장수, 학년도, 확인할 것, 메모리 안내 (F1-4, F1-5, F1-12, F1-14)
function renderStepOne() {
  const use = S.items.filter(usable), p = use.filter((i) => i.type === 'photo').length, v = use.length - p, real = S.items.filter((i) => !i.sample);
  if (!importing) {
    $('#count').textContent = S.items.some((i) => i.sample) ? '예시 사진 9장으로 둘러보는 중이에요. 내 사진을 넣으면 예시는 빠져요.'
      : S.items.length ? `영상에 들어가는 것: ${whatText(p, v) || '없음'}` : '아직 사진이 없어요.';
  }
  // 연도별·월별 정리 스위치. 학년도 고르기는 한 해만 넣을 때(연도별 정리 끔)만 보인다.
  $('#groupBox').hidden = !S.items.length;
  $('#byYearSwitch').setAttribute('aria-checked', String(!!S.opt.byYear));
  $('#byMonthSwitch').setAttribute('aria-checked', String(S.opt.byMonth !== false));
  const yf = $('#yearField'), ys = $('#schoolYear');
  for (const b of $('#startMonth').children) b.setAttribute('aria-checked', String(+b.dataset.v === S.opt.startM));
  syncRadios($('#startMonth'));
  $('#startMonthHint').textContent = `${S.opt.startM}월부터 ${S.opt.startM === 1 ? '' : '이듬해 '}${endMonth()}월까지를 한 해로 묶어요.`;
  $('#yearLabel').textContent = isSchoolYear() ? '학년도' : '연도';
  yf.hidden = !real.length || !!S.opt.byYear;
  if (real.length) {
    ys.textContent = '';
    for (const y of yearsOf()) {
      const o = document.createElement('option'), n = S.items.filter((i) => syOf(i.gkey) === y).length;
      o.value = String(y);
      o.textContent = `${yearName(y)} (${y}년 ${S.opt.startM}월~${endYear(y)}년 ${endMonth()}월) · ${n}개`;
      o.selected = y === S.year;
      ys.append(o);
    }
  }
  const checks = [
    { n: real.filter(needsCheck).length, icon: 'calendar', title: (n) => `날짜 확인 필요 ${n}장`, desc: '날짜 정보가 없어 파일 날짜로 넣었어요(점선 테두리). 맞는 달로 옮기거나, Enter 메뉴에서 [이 달이 맞아요]를 눌러 주세요.', pred: (i) => needsCheck(i) && !i.sample },
    { n: S.items.filter((i) => i.bad).length, icon: 'video', title: (n) => `열 수 없는 영상 ${n}개`, desc: '이 PC에서 열 수 없는 형식(HEVC 등)이라 영상에서 빠져요. MP4(H.264)로 바꿔 넣어 주세요.', pred: (i) => i.bad },
    { n: S.items.filter((i) => !inScope(i)).length, icon: 'info', title: (n) => `${outName()} ${n}개`, desc: `${isSchoolYear() ? '학년도 밖' : '고른 해의'} 날짜${isSchoolYear() ? '라' : '가 아니라'} 영상에서 빠져요. 넣으려면 ${S.opt.byMonth !== false ? '달' : '해'} 칸으로 끌어 옮겨 주세요. 여러 해의 사진을 모두 넣으려면 위의 「연도별 정리」를 켜 주세요.`, pred: (i) => !inScope(i) },
  ].filter((c) => c.n);
  const cl = $('#checkList');
  cl.hidden = !checks.length;
  cl.textContent = '';
  for (const c of checks) {
    const b = document.createElement('button'), t = document.createElement('span'), tt = document.createElement('b'), dd = document.createElement('span');
    b.type = 'button';
    b.className = 'check-item';
    t.className = 'check-text';
    tt.textContent = c.title(c.n);
    dd.textContent = c.desc;
    t.append(tt, dd);
    b.innerHTML = icon(c.icon, { size: 20 });
    b.append(t);
    b.addEventListener('click', () => highlight(c.pred));
    cl.append(b);
  }
  $('#tidyBtn').hidden = np0() < 2;
  $('#photoHint').hidden = !S.items.some((i) => i.type === 'photo');
  const hint = $('#clipHint'), hasVid = S.items.some((i) => i.type === 'video' && !i.bad);
  hint.hidden = !hasVid;
  if (hasVid) hint.textContent = `영상은 두 번 누르면 쓸 부분과 길이(2초부터 영상 끝까지), 모습을 정할 수 있어요. 고르지 않으면 ${S.opt.csec >= CSEC_ALL ? '처음부터 끝까지' : `처음 ${S.opt.csec}초를`} 써요.`;
  soundHint();
  const np = real.filter((i) => i.type === 'photo').length, nv = real.length - np, mem = $('#memNotice');
  mem.hidden = !(np > 400 || nv > 30);
  if (!mem.hidden) mem.textContent = `사진 ${np}장, 영상 ${nv}개를 넣었어요. 사진 400장이나 영상 30개를 넘으면 브라우저 메모리가 모자라 느려질 수 있어요. 영상을 만들기 전에 다른 탭을 닫아 주세요.`;
}

// 불러오기 진행률과 결과 (F1-13). 진행률은 화면 읽기 프로그램에 25%마다 읽어 준다(8.7).
let importQ = 0;
function importUI(d) {
  const bar = $('#importBar'), cnt = $('#count'), note = $('#importNote'), dz = $('#dzProgress');
  if (d.phase === 'none') { toast(d.gone ? `지난번에 뺀 사진이에요(${d.gone}개). 작업 파일에 뺀 것으로 적혀 있어 넣지 않았어요.` : d.dup ? `이미 넣은 파일이에요(${d.dup}개). 같은 파일은 한 번만 넣어요.` : d.skipped ? `지원하지 않는 형식이라 ${d.skipped}개를 건너뛰었어요. 사진은 JPG·PNG·WEBP·HEIC, 영상은 MP4·MOV·M4V·WEBM을 넣어 주세요.` : '사진이나 영상 파일이 없어요. 사진이 든 파일이나 폴더를 골라 주세요.'); return; }
  if (d.phase === 'busy') { toast('불러오는 중이에요. 다 불러온 뒤에 다시 넣어 주세요.'); return; }
  if (d.phase === 'start' || d.phase === 'progress') {
    if (d.phase === 'start') { document.body.classList.add('is-busy'); bar.hidden = false; note.hidden = true; dz.hidden = false; importQ = 0; say(`${d.total}개를 불러오고 있어요.`); }
    else { const q = quarter(d.done, d.total); if (q > importQ && q < 4) { importQ = q; say(`불러오는 중 ${d.done}/${d.total}`); } }
    cnt.textContent = dz.textContent = `불러오는 중 ${d.done}/${d.total}`;
    bar.firstElementChild.style.width = (d.total ? (d.done / d.total) * 100 : 0) + '%';
    bar.setAttribute('aria-valuemax', String(d.total));
    bar.setAttribute('aria-valuenow', String(d.done));
    return;
  }
  document.body.classList.remove('is-busy');
  bar.hidden = true;
  dz.hidden = true;
  renderStepOne();
  toast(`${d.added}개를 불러왔어요.` + (d.fails ? ` ${d.fails}개는 열지 못했어요. JPG나 MP4로 바꿔 다시 넣어 주세요.` : d.bad ? ` 영상 ${d.bad}개는 이 PC에서 열 수 없어요. MP4(H.264)로 바꿔 넣어 주세요.` : d.gone ? ` 지난번에 뺀 ${d.gone}개는 넣지 않았어요.` : d.dup ? ` 이미 넣은 ${d.dup}개는 건너뛰었어요.` : d.skipped ? ` 지원하지 않는 파일 ${d.skipped}개는 건너뛰었어요.` : ''), d.fails || d.bad ? 5000 : 3500);
  const issues = [];
  if (d.fails) issues.push(`열지 못한 파일 ${d.fails}개(파일이 손상되었거나 이 브라우저가 읽지 못하는 형식이에요)`);
  if (d.skipped) issues.push(`건너뛴 파일 ${d.skipped}개(지원하지 않는 형식)`);
  if (d.dup) issues.push(`이미 넣은 파일 ${d.dup}개`);
  note.hidden = !issues.length;
  note.textContent = issues.length ? '방금 불러오기: ' + issues.join(', ') : '';
}

// 끌어다 놓기 (F1-1): 창 어디에 놓아도 받고, 놓친 파일 때문에 페이지가 바뀌지 않게 막는다.
function bindFileDrop() {
  const hasFiles = (e) => e.dataTransfer && [...e.dataTransfer.types].includes('Files');
  let hideT = 0;
  const show = (on) => { $('#boardDrop').hidden = !on || !S.items.length; $('#drop').classList.toggle('over', on); };
  addEventListener('dragover', (e) => {
    if (!hasFiles(e) || e.defaultPrevented) return;
    e.preventDefault();
    if (clipIsOpen() || UI.making) { e.dataTransfer.dropEffect = 'none'; return; } // 쓸 부분 고르기 창이 열려 있거나 영상을 만드는 중이면 받지 않는다
    e.dataTransfer.dropEffect = 'copy';
    show(true);
    clearTimeout(hideT);
    hideT = setTimeout(() => show(false), 250);
  });
  addEventListener('drop', async (e) => {
    if (!hasFiles(e) || e.defaultPrevented) return;
    e.preventDefault();
    clearTimeout(hideT);
    show(false);
    if (clipIsOpen()) return;
    if (UI.making) { toast('영상을 만드는 중이에요. 다 만든 뒤에 넣어 주세요.'); return; }
    const entries = [...(e.dataTransfer.items || [])].map((i) => i.webkitGetAsEntry && i.webkitGetAsEntry()).filter(Boolean), plain = [...e.dataTransfer.files];
    // 음악 파일만 놓으면 배경음악으로 넣는다(4단계 음악 칸 밖에 놓아도). 여러 개면 차례대로 잇는다(F4-12)
    if (plain.length && plain.every(isAudio)) { addMusic(plain); return; }
    // 테마를 고르는 중(1단계)에 사진을 놓으면 사진 넣기(2단계)로 옮겨 달별로 나뉜 것을 보여 준다
    if (UI.step === STEP.theme) goStep(STEP.photos);
    addFiles(await filesFrom(entries, plain));
  });
}

/* ---------- 좁은 화면: 따라오는 작은 미리보기 (PRD 2장) ---------- */
// 휴대폰에서는 옵션을 고르려고 아래로 내리면 미리보기가 화면 밖으로 나간다. 그래서 미리보기를 위에 붙여 두고,
// 조금 내리면 오른쪽 위에 작게 줄여 고른 것이 어떻게 보이는지 계속 볼 수 있게 한다. 작은 미리보기를 누르면 맨 위로 올라간다.
function bindMiniPreview() {
  const wrap = $('#screenWrap'), scr = $('#screen'), bar = document.querySelector('.topbar'), mq = matchMedia('(max-width: 899px)');
  let raf = 0;
  const run = () => {
    raf = 0;
    document.documentElement.style.setProperty('--tb-h', bar.offsetHeight + 'px');
    wrap.classList.toggle('mini', mq.matches && !$('#viewer').hidden && scrollY > 36 && !typing.on);
  };
  const ask = () => { if (!raf) raf = requestAnimationFrame(run); };
  addEventListener('scroll', ask, { passive: true });
  addEventListener('resize', () => { ask(); sizeScreen(); });
  on('layout', ask);
  scr.addEventListener('click', (e) => {
    if (!wrap.classList.contains('mini')) return;
    e.preventDefault();
    e.stopPropagation();
    scrollTo({ top: 0, behavior: reducedMotion() ? 'auto' : 'smooth' });
  }, true);
  bindTyping(() => { run(); sizeScreen(); }); // 휴대폰에서 글을 쓰는 동안에는 크게 두고, 쓰는 칸을 바로 아래에 보인다
  run();
}

/* ---------- 누를 때 셔터 (PRD 6.4) ---------- */
function bindShutter() {
  addEventListener('pointerdown', (e) => {
    if (e.pointerType !== 'mouse' || e.button !== 0 || reducedMotion()) return;
    const s = document.createElement('div');
    s.className = 'shutter';
    s.style.left = e.clientX + 'px';
    s.style.top = e.clientY + 'px';
    s.addEventListener('animationend', () => s.remove());
    document.body.append(s);
  }, { passive: true });
}

/* ---------- 키보드 (PRD 3장 5) ---------- */
// 소리가 있는 영상을 넣으면 2단계에 알린다(PRD F4-5, 12-12 사용자 요청). 4단계에서 영상 소리를 끄면 글이 바뀐다.
function soundHint() {
  const el = $('#soundHint'), has = S.items.some((i) => i.type === 'video' && !i.bad && i.at);
  el.hidden = !has;
  if (!has) return;
  const text = S.opt.clipA ? '영상이 나올 때는 배경음악이 저절로 작아지고 영상 소리가 나와요.' : '영상 소리를 꺼 두었어요. 4단계의 「영상 클립 소리 넣기」에서 켤 수 있어요.';
  if (el.dataset.text === text) return;
  el.dataset.text = text;
  el.innerHTML = icon('sound', { size: 20 }) + '<span></span>';
  el.lastElementChild.textContent = text;
}
// 미리보기에 지금 나오는 사진·영상만 따로 바꾸기(PRD F1-23). 창을 닫으면 그 사진이 보이는 곳으로 간다.
function editScene() {
  const it = itemNow();
  if (!it) return;
  setPlaying(false);
  editItem(it, () => { replan(); seekItem(it); $('#sceneEdit').focus({ preventScroll: true }); });
}
// 따로 정한 사진이 있으면 1·3단계(모습)와 4단계(시간)에 알리고, 한 번에 전체 설정으로 되돌릴 수 있게 한다(F1-23)
function ownNotes() {
  for (const el of document.querySelectorAll('[data-own-note]')) {
    const what = el.dataset.ownNote, n = ownItems(what).length;
    el.hidden = !n;
    if (el.dataset.n === String(n)) continue;
    el.dataset.n = String(n);
    if (!n) { el.textContent = ''; continue; }
    el.innerHTML = `<p class="hint small">${what === 'sec' ? `시간을 따로 정한 사진 ${n}장은 그 시간대로 나와요.` : `모습을 따로 정한 ${n}개는 여기서 바꿔도 그대로예요.`}</p><button type="button" class="btn ghost small">모두 전체 설정대로</button>`;
    el.lastElementChild.addEventListener('click', () => { const k = clearOwn(what); if (k) toast(`${k}개를 전체 설정대로 되돌렸어요.`); });
  }
}
const TYPING = 'input, textarea, select, [contenteditable="true"]';
const ACTIVE = 'button, a[href], [role="button"], [role="menuitem"], [role="radio"], [role="checkbox"], [tabindex], summary';
function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || clipIsOpen() || document.querySelector('dialog[open]')) return;
    const t = e.target;
    if (t && t.closest && (t.closest(TYPING) || (t !== document.body && t.closest(ACTIVE)))) return;
    if (e.key === 'Enter') { e.preventDefault(); if (e.shiftKey) goStep(UI.step - 1); else nextStep(); }
    else if (e.key === ' ' && UI.step !== STEP.photos) { e.preventDefault(); document.dispatchEvent(new CustomEvent('togglePlay')); }
  });
}

function nextStep() {
  if (UI.step === STEPS.length) { document.dispatchEvent(new CustomEvent('makeVideo')); return; }
  goStep(UI.step + 1);
}

/* ---------- 기능 확인 (PRD 8.3) ---------- */
async function canMakeVideo() {
  if (!('VideoEncoder' in window)) return false;
  for (const codec of ['avc1.640028', 'avc1.4d0028', 'avc1.42001f']) {
    try { if ((await VideoEncoder.isConfigSupported({ codec, width: 1280, height: 720, bitrate: 4e6, framerate: 30 })).supported) return true; } catch (e) { /* 다음 후보 */ }
  }
  return false;
}

/* ---------- 시작 ---------- */
// 휴대폰·태블릿에서 열면(12-12 휴대폰 먼저): PC 라는 말을 '기기'로 바꾸고, 끌어다 놓기 대신 고르기를 권하며,
// 휴대폰 브라우저가 못 하는 폴더 고르기는 숨긴다.
function phoneWords() {
  if (isPC()) return;
  document.documentElement.classList.add('phone');
  const badge = $('.badge');
  badge.title = '사진, 영상, 이름은 이 기기의 브라우저 밖으로 나가지 않아요';
  badge.querySelector('.badge-text').textContent = '내 기기에서만 처리';
  $('.dz-title').textContent = '1년 동안 찍은 사진과 영상을 골라 주세요';
  $('.dz-sub').textContent = '한꺼번에 여러 장을 골라도 돼요. 찍은 날짜를 읽어서 달별로 나눠 드려요.';
  $('.dz-note').lastChild.textContent = '사진은 서버로 보내지 않고 이 기기에서만 처리해요.';
  for (const id of ['#pickFolder', '#addFolder']) $(id).hidden = true;
}

function boot() {
  hydrateIcons();
  renderWho();
  phoneWords();
  bindIosPick();
  askBrowser(); // 네이버·카카오톡 같은 앱 안이면 크롬으로 옮기는 팝업부터 띄운다
  on('items', itemsChanged);
  on('samples-cleared', clearUndo);
  on('import', importUI);
  bindBoard();
  bindStage();
  renderThemes();
  renderFonts();
  bindDecor();
  bindPreview();
  bindMusic();
  bindMusicLine(sizeScreen);
  bindTexts();
  bindRecover();
  // 영상 글꼴의 조각이 늦게 도착하면(처음 쓰는 글자, 처음 쓰는 글씨체) 다른 글꼴로 그려 둔 미리보기와 타일을 다시 그린다.
  // 화면 글꼴(Pretendard, 페이퍼로지)만 온 때는 넘어간다.
  if (document.fonts && document.fonts.addEventListener) {
    let ft = 0;
    document.fonts.addEventListener('loadingdone', (e) => {
      if (!(e.fontfaces || []).some((f) => !/Pretendard|Paperlogy/i.test(f.family))) return;
      clearTimeout(ft); ft = setTimeout(() => { redrawTiles(); requestRedraw(); }, 120);
    });
  }
  bindMake();
  bindProject();
  $('#tidyBtn').addEventListener('click', tidyBoard);
  // 작업을 불러오면(ui/project.js) 패널들을 새 값에 맞춘다.
  on('project', () => { syncThemes(); syncDecor(); syncMusic(); renderTexts(); replan(); refresh(); });
  on('plan', refresh);
  on('plan', soundHint); // 4단계에서 영상 소리를 켜고 끄면 2단계 안내 글도 바뀐다
  on('summary', refresh);
  on('layout', sizeScreen);
  bindFileDrop();
  for (const id of ['#fileInput', '#videoInput', '#folderInput']) $(id).addEventListener('change', (e) => { const l = [...e.target.files]; e.target.value = ''; addFiles(l); });
  $('#trySamples').addEventListener('click', () => { if (importing) { toast('불러오는 중이에요. 다 불러온 뒤에 눌러 주세요.'); return; } S.items = makeSamples(); S.yearPinned = false; clearUndo(); emit('items'); toast('예시 사진 9장을 넣었어요. 내 사진을 넣으면 예시는 빠져요.'); });
  $('#schoolYear').addEventListener('change', (e) => { S.year = +e.target.value; S.yearPinned = true; emit('items'); });
  $('#sceneEdit').addEventListener('click', editScene);
  on('items', ownNotes); on('plan', ownNotes);
  $('#byYearSwitch').addEventListener('click', () => setGroup('byYear'));
  $('#byMonthSwitch').addEventListener('click', () => setGroup('byMonth'));
  bindStart();
  itemsChanged();
  bindTips($('#tip'));
  // 넣은 사진과 정리한 배치는 저장되지 않으므로, 내 사진이 있으면 새로고침하거나 닫기 전에 브라우저가 한 번 묻게 한다.
  addEventListener('beforeunload', (e) => { if (S.items.some((i) => !i.sample)) { e.preventDefault(); e.returnValue = ''; } });
  bindShutter();
  bindKeys();
  $('#next').addEventListener('click', nextStep);
  $('#prev').addEventListener('click', () => goStep(UI.step - 1));
  $('#quick').addEventListener('click', () => { goStep(STEPS.length, { force: true }); document.dispatchEvent(new CustomEvent('makeVideo', { detail: { fresh: true } })); });
  for (const id of ['#pickFiles', '#addFiles']) $(id).addEventListener('click', () => $('#fileInput').click());
  for (const id of ['#pickVideos', '#addVideos']) $(id).addEventListener('click', () => $('#videoInput').click()); // 아이폰에서만 보인다(ios-pick.js)
  for (const id of ['#pickFolder', '#addFolder']) $(id).addEventListener('click', () => $('#folderInput').click());
  new ResizeObserver(sizeScreen).observe($('#stage'));
  bindMiniPreview();
  goStep(bindReopened() ? STEP.photos : 1, { force: true });
  // 12-11 휴대폰 시험: 네이버·카카오톡 같은 앱 안의 브라우저에서는 영상을 만들지 않으므로(make.js) 먼저 알린다. 팝업(inapp.js)을 닫은 사람에게 남는 안내다.
  const app = inApp();
  if (app) {
    const box = $('#inappNotice'), p = document.createElement('p'), link = chromeLink();
    const and = /Android/.test(navigator.userAgent);
    p.textContent = `${app} 안에서는 영상을 만들거나 저장할 수 없어요. ${link ? `아래 단추로 ${and ? '크롬' : '브라우저'}에서 열어 주세요.` : '크롬이나 사파리에서 이 주소를 열어 주세요.'}`;
    box.append(p);
    if (link) { const a = document.createElement('a'); a.className = 'btn ghost'; a.id = 'openChrome'; a.href = link; a.textContent = and ? '크롬으로 열기' : '브라우저로 열기'; box.append(a); }
    box.hidden = false;
  }
  canMakeVideo().then((ok) => {
    UI.canMake = ok;
    if (!ok) {
      const p = document.createElement('p');
      p.className = 'notice';
      p.setAttribute('role', 'alert');
      p.textContent = '이 브라우저에서는 영상을 만들 수 없어요. 최신 크롬이나 엣지에서 열어 주세요.';
      $('.panel-head').append(p);
    }
  });
  if (TEST) {
    window.classYear = {
      S, UI, goStep, refresh, STEPS, emit, clipOf, secOf, sceneOf,
      board: { info: boardInfo, moveItems, removeItems, undoLast, similarGroups, overLimit },
      stage: { state: stageState, replan, render, changed, seekChapter, showChange },
      music: { setMusic, addMusic },
      project: { saveProject, loadProject },
      panels: { pickTheme, pickFont, openSection, cleanNames, tilesBusy, previewState, stopPreview, tileCacheSize, tileCacheMax: CACHE_MAX },
      gfx: { restores: gfxRestores },
      engine: { buildPlan, parseNames, detectBeat, GLT, GLD, THEMES, FONTS, FONT_ORDER, THEME_FONT, musicSpan, musicGain, mixAudio, mixParts, duckWins, duckGain, clipGain },
      make: { state: makeState, blob: makeBlob, cancel: cancelMake, videoBps, estimate },
      audioCodec: async () => audioCodec(await mb()), mb,
    };
  }
}

boot();
