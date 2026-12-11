// 시작, 기능 확인, 단계 전환 (PRD 3장, 8.3)
import { $, toast, fmt, reducedMotion, mb, say, quarter, inApp, chromeLink } from './util.js';
import { S, UI, th, frameStyle, FRAMES, TR_NAMES, on, emit, fixYear, usable, inYear, yearsOf, syOf, clipOf } from './state.js';
import { icon, hydrateIcons } from './ui/icons.js';
import { STEPS, renderStepper, bindTips } from './ui/stepper.js';
import { renderTimeline, bindStage, stageShown, seekChapter, stageState, replan, render, changed, showChange } from './ui/stage.js';
import { renderBoard, bindBoard, boardShown, goMonth, highlight, clearUndo, boardInfo, moveItems, removeItems, undoLast, needsCheck, tidyBoard } from './ui/board.js';
import { bindProject, saveProject, loadProject } from './ui/project.js';
import { similarGroups, overLimit } from './ui/tidy.js';
import { bindMusic, setMusic, isAudio, musicShown, syncMusic } from './ui/music.js';
import { bindMusicLine, musicLineShown } from './ui/musicline.js';
import { renderThemes, pickTheme, syncThemes } from './ui/theme-panel.js';
import { bindDecor, openSection, syncDecor } from './ui/decor.js';
import { bindTexts, cleanNames, renderTexts } from './ui/texts.js';
import { tilesBusy } from './ui/tiles.js';
import { bindPreview, previewState, stop as stopPreview } from './ui/preview.js';
import { bindMake, makeShown, makeView, makeState, makeBlob, cancelMake, videoBps, estimate } from './ui/make.js';
import { audioCodec } from './engine/export.js';
import { buildPlan, parseNames } from './engine/plan.js';
import { THEMES } from './engine/themes.js';
import { GLT, GLD } from './engine/gl.js';
import { detectBeat, musicSpan, musicGain, mixAudio } from './engine/audio.js';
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
    use.length ? whatText(p, v) : '아직 없음',
    T.name,
    `${FRAMES[frameStyle()]} · ${tr}`,
    `${S.music ? '음악 ' + fmt(S.music.dur) : '음악 없음'} · 사진 ${S.music && S.opt.fit ? '자동' : S.opt.psec + '초'}`,
    S.opt.title || '제목 없음',
    `${S.opt.res}p · ${S.opt.fps}fps${S.opt.shape === 'tall' ? ' · 세로' : ''}`,
  ];
}

function canLeave(step) {
  if (step !== 1) return true;
  if (!S.items.length) { toast('사진이나 영상을 1개 이상 넣어 주세요. 예시 사진으로 둘러볼 수도 있어요.'); return false; }
  if (!S.items.some(usable)) { toast('영상에 넣을 사진이 없어요. 학년도를 바꾸거나 사진을 달 칸으로 옮겨 주세요.'); return false; }
  return true;
}

export function refresh() {
  renderStepper($('#steps'), $('#stepsShort'), { step: UI.step, reached: UI.reached, summaries: summaries() }, goStep);
  const next = $('#next');
  next.setAttribute('aria-disabled', String((UI.step === 1 && !S.items.some(usable)) || !!UI.making));
}

export function goStep(n, { force = false } = {}) {
  n = Math.max(1, Math.min(STEPS.length, n));
  // 영상을 만드는 동안에는 다른 단계로 옮기지 않는다(엔진이 그리는 중에 옵션을 읽으므로, PRD F6-3)
  if (UI.making && n !== UI.step) { toast('영상을 만드는 중이에요. 다 만들거나 그만둔 뒤에 옮겨 주세요.'); return; }
  if (!force && n > UI.reached && n !== UI.step + 1) return;
  if (!force && n > UI.step && !canLeave(UI.step)) return;
  const changed = n !== UI.step;
  UI.step = n;
  UI.reached = Math.max(UI.reached, n);
  $('#app').dataset.step = String(n);
  $('#panelKicker').textContent = `${n} / ${STEPS.length}`;
  $('#panelTitle').textContent = STEPS[n - 1].name;
  $('#panelDesc').textContent = STEPS[n - 1].desc;
  for (const sec of document.querySelectorAll('.step-body')) {
    const on = +sec.dataset.step === n;
    sec.hidden = !on;
    if (on && changed && !reducedMotion()) { sec.classList.remove('enter'); void sec.offsetWidth; sec.classList.add('enter'); }
  }
  $('#board').hidden = n !== 1;
  $('#viewer').hidden = n === 1;
  stageShown(n !== 1 && (n !== STEPS.length || makeView() === 'preview'));
  if (n === 1) boardShown();
  musicShown(n === 4);
  musicLineShown(n === 4);
  $('#prev').hidden = n === 1;
  $('#quick').hidden = n === 1 || n === STEPS.length;
  const next = $('#next');
  next.innerHTML = n === STEPS.length ? `${icon('gift', { size: 20 })}영상 만들기` : `다음${icon('arrow-right', { size: 20 })}`;
  next.dataset.role = n === STEPS.length ? 'make' : 'next';
  makeShown(n === STEPS.length);
  if (changed) $('#panelBody').scrollTop = 0;
  refresh();
  sizeScreen();
}

/* ---------- 무대 크기 (PRD 2장: 높이 기준, 16:9, 무대 너비를 넘지 않음) ---------- */
function sizeScreen() {
  const viewer = $('#viewer'), wrap = $('#screenWrap'), scr = $('#screen'), bars = [$('#playbar'), $('#mtl'), $('#jobbar')].filter((b) => !b.hidden);
  if (viewer.hidden) return;
  const stacked = matchMedia('(max-width: 899px)').matches;
  const W = viewer.clientWidth, H = stacked ? Infinity : viewer.clientHeight - bars.reduce((a, b) => a + b.offsetHeight, 0);
  const h = Math.max(90, Math.floor(Math.min(H, (W * 9) / 16))), w = Math.floor((h * 16) / 9);
  scr.style.width = w + 'px';
  scr.style.height = h + 'px';
  wrap.style.height = h + 'px';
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
// 월 타임라인 누르기: 1단계는 보드의 그 달로, 2~6단계는 미리보기의 그 달 챕터로 (PRD 2장)
function pickMonth(key) {
  if (UI.step === 1) goMonth(key);
  else if (!seekChapter(key)) toast(`${key % 100}월에는 영상에 들어가는 사진이 없어요. 1단계에서 이 달 칸에 사진을 넣을 수 있어요.`);
}

const np0 = () => S.items.filter((i) => i.type === 'photo' && !i.sample && !i.bad && inYear(i)).length; // 정리할 수 있는 사진 수
// 1단계 패널: 장수, 학년도, 확인할 것, 메모리 안내 (F1-4, F1-5, F1-12, F1-14)
function renderStepOne() {
  const use = S.items.filter(usable), p = use.filter((i) => i.type === 'photo').length, v = use.length - p, real = S.items.filter((i) => !i.sample);
  if (!importing) {
    $('#count').textContent = S.items.some((i) => i.sample) ? '예시 사진 9장으로 둘러보는 중이에요. 내 사진을 넣으면 예시는 빠져요.'
      : S.items.length ? `영상에 들어가는 것: ${whatText(p, v) || '없음'}` : '아직 사진이 없어요.';
  }
  const yf = $('#yearField'), ys = $('#schoolYear');
  yf.hidden = !real.length;
  if (real.length) {
    ys.textContent = '';
    for (const y of yearsOf()) {
      const o = document.createElement('option'), n = S.items.filter((i) => syOf(i.gkey) === y).length;
      o.value = String(y);
      o.textContent = `${y}학년도 (${y}년 3월~${y + 1}년 2월) · ${n}개`;
      o.selected = y === S.year;
      ys.append(o);
    }
  }
  const checks = [
    { n: real.filter(needsCheck).length, icon: 'calendar', title: (n) => `날짜 확인 필요 ${n}장`, desc: '날짜 정보가 없어 파일 날짜로 넣었어요(점선 테두리). 맞는 달로 옮기거나, Enter 메뉴에서 [이 달이 맞아요]를 눌러 주세요.', pred: (i) => needsCheck(i) && !i.sample },
    { n: S.items.filter((i) => i.bad).length, icon: 'video', title: (n) => `열 수 없는 영상 ${n}개`, desc: '이 PC에서 열 수 없는 형식(HEVC 등)이라 영상에서 빠져요. MP4(H.264)로 바꿔 넣어 주세요.', pred: (i) => i.bad },
    { n: S.items.filter((i) => !inYear(i)).length, icon: 'info', title: (n) => `학년도 밖 ${n}개`, desc: '학년도 밖 날짜라 영상에서 빠져요. 넣으려면 달 칸으로 끌어 옮겨 주세요.', pred: (i) => !inYear(i) },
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
  if (hasVid) hint.textContent = `영상은 두 번 누르면 쓸 부분(2~12초)을 고를 수 있어요. 고르지 않으면 처음 ${S.opt.csec}초를 써요.`;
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
    // 음악 파일만 놓으면 배경음악으로 넣는다(4단계 음악 칸 밖에 놓아도)
    if (plain.length && plain.every(isAudio)) { setMusic(plain[0]); return; }
    addFiles(await filesFrom(entries, plain));
  });
}

/* ---------- 장식: 가랜드 전구 12개 (PRD 6.1) ---------- */
function buildGarland() {
  const host = $('#garland'), NS = 'http://www.w3.org/2000/svg', COLORS = ['#C8363F', '#2C6B50', '#E6A925'];
  let d = 'M0 3.5';
  for (let i = 0; i < 12; i++) {
    const x0 = i * 100, wob = [0.6, -0.4, 0.3, -0.7, 0.5, -0.2, 0.4, -0.5, 0.7, -0.3, 0.2, -0.6][i];
    d += ` Q${x0 + 50 + wob * 6} ${13.5 + wob} ${x0 + 100} ${3.5 + wob * 0.6}`;
  }
  host.innerHTML = `<svg class="wire" viewBox="0 0 1200 12" preserveAspectRatio="none"><path d="${d}"/></svg>`;
  for (let i = 0; i < 12; i++) {
    const c = COLORS[i % 3], s = document.createElementNS(NS, 'svg');
    s.setAttribute('class', 'bulb');
    s.setAttribute('viewBox', '0 0 12 17');
    s.style.left = `calc(${((i + 0.5) / 12) * 100}% )`;
    s.style.top = '5px';
    s.innerHTML = `<defs><radialGradient id="h${i}"><stop offset="0" stop-color="${c}" stop-opacity=".9"/><stop offset="1" stop-color="${c}" stop-opacity="0"/></radialGradient></defs>`
      + `<circle class="halo" cx="6" cy="10.5" r="8" fill="url(#h${i})"/>`
      + `<rect class="cap" x="4" y="1" width="4" height="3.4" rx="1"/>`
      + `<path class="glass" d="M6 4.6c2.5 0 4.4 2.3 4.4 5.3-.1 3.1-2 5.5-4.4 5.6-2.4 0-4.4-2.5-4.4-5.6 0-3 1.9-5.3 4.4-5.3z" stroke="${c}" fill="${c}"/>`;
    const delay = `${-((i * 0.37) % 3).toFixed(2)}s`;
    s.querySelector('.glass').style.animationDelay = delay;
    s.querySelector('.halo').style.animationDelay = delay;
    host.append(s);
  }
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
const TYPING = 'input, textarea, select, [contenteditable="true"]';
const ACTIVE = 'button, a[href], [role="button"], [role="menuitem"], [role="radio"], [role="checkbox"], [tabindex], summary';
function bindKeys() {
  document.addEventListener('keydown', (e) => {
    if (e.defaultPrevented || e.ctrlKey || e.altKey || e.metaKey || e.isComposing || clipIsOpen() || document.querySelector('dialog[open]')) return;
    const t = e.target;
    if (t && t.closest && (t.closest(TYPING) || (t !== document.body && t.closest(ACTIVE)))) return;
    if (e.key === 'Enter') { e.preventDefault(); if (e.shiftKey) goStep(UI.step - 1); else nextStep(); }
    else if (e.key === ' ' && UI.step > 1) { e.preventDefault(); document.dispatchEvent(new CustomEvent('togglePlay')); }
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
function boot() {
  hydrateIcons();
  buildGarland();
  on('items', itemsChanged);
  on('samples-cleared', clearUndo);
  on('import', importUI);
  bindBoard();
  bindStage();
  renderThemes();
  bindDecor();
  bindPreview();
  bindMusic();
  bindMusicLine(sizeScreen);
  bindTexts();
  bindMake();
  bindProject();
  $('#tidyBtn').addEventListener('click', tidyBoard);
  // 작업을 불러오면(ui/project.js) 패널들을 새 값에 맞춘다.
  on('project', () => { syncThemes(); syncDecor(); syncMusic(); renderTexts(); replan(); refresh(); });
  on('plan', refresh);
  on('summary', refresh);
  on('layout', sizeScreen);
  bindFileDrop();
  for (const id of ['#fileInput', '#folderInput']) $(id).addEventListener('change', (e) => { const l = [...e.target.files]; e.target.value = ''; addFiles(l); });
  $('#trySamples').addEventListener('click', () => { if (importing) { toast('불러오는 중이에요. 다 불러온 뒤에 눌러 주세요.'); return; } S.items = makeSamples(); S.yearPinned = false; clearUndo(); emit('items'); toast('예시 사진 9장을 넣었어요. 내 사진을 넣으면 예시는 빠져요.'); });
  $('#schoolYear').addEventListener('change', (e) => { S.year = +e.target.value; S.yearPinned = true; emit('items'); });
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
  for (const id of ['#pickFolder', '#addFolder']) $(id).addEventListener('click', () => $('#folderInput').click());
  new ResizeObserver(sizeScreen).observe($('#stage'));
  goStep(1, { force: true });
  // 12-11 휴대폰 시험: 네이버·카카오톡 같은 앱 안의 브라우저에서는 영상 만들기가 안 될 수 있어 먼저 알린다.
  const app = inApp();
  if (app) {
    const box = $('#inappNotice'), p = document.createElement('p'), link = chromeLink();
    const and = /Android/.test(navigator.userAgent);
    p.textContent = `${app} 안에서 열면 영상을 만들거나 저장하지 못할 수 있어요. ${link ? `아래 단추로 ${and ? '크롬' : '브라우저'}에서 열어 주세요.` : '크롬이나 사파리에서 이 주소를 열어 주세요.'}`;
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
      S, UI, goStep, refresh, STEPS, emit, clipOf,
      board: { info: boardInfo, moveItems, removeItems, undoLast, similarGroups, overLimit },
      stage: { state: stageState, replan, render, changed, seekChapter, showChange },
      music: { setMusic },
      project: { saveProject, loadProject },
      panels: { pickTheme, openSection, cleanNames, tilesBusy, previewState, stopPreview },
      engine: { buildPlan, parseNames, detectBeat, GLT, GLD, THEMES, musicSpan, musicGain, mixAudio },
      make: { state: makeState, blob: makeBlob, cancel: cancelMake, videoBps, estimate },
      audioCodec: async () => audioCodec(await mb()), mb,
    };
  }
}

boot();
