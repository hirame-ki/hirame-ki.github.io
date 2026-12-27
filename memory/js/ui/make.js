// 6단계 만들기 (PRD 3장 6단계, 4.6 F6-1~F6-6, 6장 '완성 축하', 8.3)
// - 설정: 해상도·fps·화질과 예상 크기(비트레이트 × 길이).
// - 만드는 중: 화면 전체를 덮는 진행 표시. 큰 숫자(0%~100%)에 물이 아래에서 찰랑이며 차오르고 100%에서 글자가 꼭 다 찬다
//   (12-12 사용자 요청). 그 아래에 만들어지는 화면(작게), 현재 위치/전체 길이, 남은 시간, [그만두기], '이 탭을 열어 두세요'.
//   엔진은 그리는 동안 지금 고른 옵션(S.opt)을 읽으므로, 만드는 동안에는 다른 단계로 옮기거나 파일을 넣지 않게 한다.
// - 다 만듦: 무대에 영상(2.5초 지점을 표지로), 패널에 '다 만들었어요', 영상 정보, 소리가 없으면 그 까닭.
//   아래 큰 단추는 [MP4 저장]이 된다. 단계를 옮겨도 만든 영상은 남고, 그 뒤에 고친 것이 있으면 알린다.
//   [다시 만들기]는 설정으로 돌아간다.
import { $, toast, mb, reducedMotion, say, quarter, isPC, isIOS, inApp, chromeLink } from '../util.js';
import { askBrowser } from './inapp.js';
import { S, UI, saveOpt, emit, on, chapSub } from '../state.js';
import { importing } from '../media/import.js';
import { icon } from './icons.js';
import { rollHTML } from './motion.js';
import { keepAwake } from './awake.js';
import { STEPS } from './stepper.js';
import { rovingRadios, syncRadios } from './theme-panel.js';
import { setPlaying, stageShown, stageRest } from './stage.js';
import { buildPlan } from '../engine/plan.js';
import { exportVideo, GFX_MSG, audioCodec, fileName, saveBlob, saveWhere, requestCancel, resetCancel, shareBlob, canShareSave } from '../engine/export.js';

const OPTS = [
  ['res', '해상도', [['1080', '1080p'], ['720', '720p']]],
  ['fps', 'fps(1초에 담는 장면 수)', [['30', '30fps'], ['60', '60fps']]],
  ['quality', '화질', [['high', '높음'], ['very', '아주 높음']]],
  ['shape', '모양', [['wide', '가로 16:9'], ['tall', '세로 9:16']]], // 12-11 사용자 요청(F6-7)
];
const sizeOf = (o) => { const [w, h] = o.res === '720' ? [1280, 720] : [1920, 1080]; return o.shape === 'tall' ? [h, w] : [w, h]; };

// 예상 크기. mediabunny 1.66.6 이 화질(Quality)을 비트레이트로 바꾸는 식(computeVideoBitrate, qualityToBitrateFactor)과 같다.
const QV = { high: 0.75, very: 1 };
export const videoBps = (W, H, q) => Math.ceil((3e6 * Math.pow((W * H) / 2073600, 0.95) * 0.3 * Math.exp(2.5538 * q)) / 1e3) * 1e3;
const AUDIO_BPS = 192e3; // AAC 높음. Opus 로 만들어지면 이보다 작다.
const clipSound = (P) => P.segs.some((s) => s.kind === 'video' && s.item && s.item.at);
const soundIn = (P) => !!S.music || (S.opt.clipA && clipSound(P));
export const estimate = (P) => { const [W, H] = sizeOf(S.opt); return ((videoBps(W, H, QV[S.opt.quality] ?? 0.75) + (soundIn(P) ? AUDIO_BPS : 0)) * P.total) / 8; };
const mbText = (b) => { const m = b / 1048576; return (m < 10 ? m.toFixed(1) : String(Math.round(m))) + 'MB'; };
const lenText = (s) => { s = Math.max(0, Math.round(s)); const m = Math.floor(s / 60); return m ? `${m}분 ${String(s % 60).padStart(2, '0')}초` : `${s}초`; };
const timeText = (s) => { s = Math.max(0, Math.round(s || 0)); return Math.floor(s / 60) + ':' + String(s % 60).padStart(2, '0'); };
// 남은 시간은 초 단위로 흔들리지 않게 50초 밑은 10초 단위, 그 위는 분 단위로 보인다.
const etaText = (s) => (s < 50 ? `약 ${Math.max(10, Math.round(s / 10) * 10)}초` : `약 ${Math.max(1, Math.round(s / 60))}분`);

// 만든 뒤에 무엇을 고쳤는지 알아보는 표식. 사진 배치·길이·전환·글자·이름·음악·프레임 그림이 같으면 같은 영상이 나온다.
const ids = new WeakMap();
let idN = 0;
const idOf = (o) => (o ? ids.get(o) || (ids.set(o, ++idN), idN) : 0);
function sigOf(P) {
  const o = { ...S.opt };
  delete o.res; delete o.fps; delete o.quality; delete o.splash; // splash(시작 소개)는 영상과 상관없다
  return JSON.stringify([o, Math.round(P.total * 1000), P.names, idOf(S.overlay), idOf(S.music), P.musicOffset || 0,
    P.segs.map((s) => [s.kind, s.item ? s.item.id : '', s.key ?? '', s.kind === 'chapter' ? chapSub(s.key) : '', Math.round(s.start * 1000), Math.round(s.dur * 1000), s.tr ?? '', s.fx ?? '', s.clipStart ?? '', s.item && s.item.caption ? s.item.caption : '', s.item && s.item.focus ? `${s.item.focus.x},${s.item.focus.y}` : ''])]);
}

let mode = 'set'; // 'set' 설정, 'making' 만드는 중, 'done' 다 만듦
let R = null; // 다 만든 영상 { blob, url, W, H, fps, total, audio, name, sig, notes, saved }
let job = null, jc = null, setBox, doneBox, estEl, whereEl, errEl;
export const makeView = () => (mode === 'making' ? 'progress' : mode === 'done' ? 'result' : 'preview');
const here = () => UI.step === STEPS.length;
const guard = (e) => { e.preventDefault(); e.returnValue = ''; };

/* ---------- 설정 (F6-1) ---------- */
function buildSet() {
  const box = document.createElement('div');
  box.className = 'make-set';
  box.id = 'makeSet';
  for (const [key, label, items] of OPTS) {
    const f = document.createElement('div'), l = document.createElement('span'), seg = document.createElement('div');
    f.className = 'make-field';
    l.className = 'make-label';
    l.id = 'mk-' + key;
    l.textContent = label;
    seg.className = 'seg';
    seg.setAttribute('role', 'radiogroup');
    seg.setAttribute('aria-labelledby', l.id);
    seg.dataset.key = key;
    for (const [v, t] of items) {
      const b = document.createElement('button');
      b.type = 'button';
      b.className = 'seg-btn';
      b.setAttribute('role', 'radio');
      b.dataset.v = v;
      b.textContent = t;
      b.addEventListener('click', () => { if (mode !== 'set' || String(S.opt[key]) === v) return; S.opt[key] = v; saveOpt(); syncSet(); emit('summary'); });
      seg.append(b);
    }
    rovingRadios(seg);
    f.append(l, seg);
    box.append(f);
  }
  estEl = document.createElement('p');
  estEl.className = 'make-est';
  estEl.id = 'makeEst';
  const hint = document.createElement('p');
  hint.className = 'hint small';
  hint.textContent = '기본값(1080p, 30fps, 높음, 가로)이면 TV와 휴대폰에서 모두 잘 보여요. 60fps와 아주 높음은 더 오래 걸려요. 세로 9:16은 휴대폰용으로, 가로 화면을 가운데에 두고 위아래를 흐린 배경으로 채워요.';
  whereEl = document.createElement('p');
  whereEl.className = 'make-where';
  whereEl.id = 'makeWhere';
  box.append(estEl, hint, whereEl);
  return box;
}
function syncSet() {
  for (const seg of setBox.querySelectorAll('.seg')) {
    for (const b of seg.children) b.setAttribute('aria-checked', String(String(S.opt[seg.dataset.key]) === b.dataset.v));
    syncRadios(seg);
  }
  showEst();
}
function showEst(P = buildPlan()) {
  estEl.innerHTML = `${icon('clock', { size: 16 })}<span>길이 ${lenText(P.total)} · 예상 크기 약 ${mbText(estimate(P))}</span>`;
  // 앱 안의 브라우저(네이버·카카오톡 등)에서는 만들지 않는다(12-11 사용자 요청). 빨간 굵은 글씨로 알리고 크롬으로 여는 글 단추를 둔다.
  const app = inApp(), out = app ? chromeLink() : '';
  whereEl.classList.toggle('warn', !!app);
  whereEl.innerHTML = app
    ? `${icon('folder', { size: 16 })}<span>${inAppText()}${out ? ` <a class="inlink" id="makeOpenChrome" href="${out.replace(/&/g, '&amp;').replace(/"/g, '&quot;')}">${isAndroid() ? '크롬으로 열기' : '브라우저로 열기'}</a>` : ''}</span>`
    : `${icon('folder', { size: 16 })}<span>${WHERE_BEFORE[whereKey(saveWhere())]}</span>`;
}
// 저장할 곳 (12-11 사용자 요청: 어느 폴더에 저장되는지 밝히고, 기본은 바탕화면, 저장하면 창으로 알림)
// 휴대폰·태블릿(12-11 사용자가 휴대폰으로 해 봄)은 다운로드 폴더로 바로 저장하고 갤러리에서 찾는 법을 알린다(downloadm).
// 앱 안의 브라우저(네이버·카카오톡 등)는 영상을 읽다 멈추거나 저장을 막아(12-11 사용자 휴대폰: 네이버 앱은 만들기가, 카카오톡은 저장이 안 됨)
// 만들기를 막고 크롬에서 열게 한다(12-11 사용자 요청).
const isAndroid = () => /Android/.test(navigator.userAgent);
const inAppText = () => `이 앱 안에서는 영상을 만들거나 저장할 수 없어요. ${isAndroid() ? '크롬' : '사파리나 크롬'}에서 이 주소를 열어 주세요.`;
const whereKey = (w) => (w !== 'download' ? w : isPC() ? 'download' : isIOS() ? 'downloadi' : 'downloadm');
const WHERE_BEFORE = {
  picker: '다 만든 영상은 바탕화면에 저장해요. 저장 창에서 다른 폴더를 골라도 돼요.',
  share: '다 만든 영상은 공유 창으로 저장해요. 공유 창에서 저장할 곳을 골라요.',
  downloadm: '다 만든 영상은 다운로드 폴더에 저장해요. 갤러리에서는 ‘다운로드’ 앨범에서 볼 수 있어요.',
  downloadi: '다 만든 영상은 ‘파일’ 앱의 다운로드 폴더에 저장해요.',
  download: '다 만든 영상은 브라우저의 다운로드 폴더에 저장해요.',
  artifact: '다 만든 영상은 다운로드 폴더에 저장해요.',
};
const WHERE_SHORT = { picker: '바탕화면(저장 창에서 바꿀 수 있어요)', share: '공유 창에서 고르는 곳', downloadm: '다운로드 폴더(갤러리의 ‘다운로드’ 앨범)', downloadi: '‘파일’ 앱의 다운로드 폴더', download: '브라우저의 다운로드 폴더', artifact: '다운로드 폴더' };
// 일반 다운로드는 저장됐는지 페이지가 알 수 없다(브라우저나 관리자가 막아도 알려 주지 않는다). 그때는 '저장했어요'라고 하지 않고
// 어디를 확인할지 알린다(12-27 사용자 요청: 다운로드가 막힌 PC 에서도 '저장했어요'라고 나왔다).
const WHERE_AFTER = {
  picker: '저장 창에서 고른 폴더에 있어요. 따로 바꾸지 않았다면 바탕화면이에요.',
  share: '공유 창에서 고른 곳에 있어요.',
  downloadm: '다운로드 폴더에서 확인해 주세요. 갤러리에서는 ‘다운로드’ 앨범에서 볼 수 있어요.',
  downloadi: '‘파일’ 앱의 다운로드 폴더에서 확인해 주세요.',
  download: '브라우저의 다운로드 폴더에서 확인해 주세요. 보통 ‘다운로드’ 폴더예요.',
  artifact: '다운로드 폴더에 있어요.',
};
// 저장 창으로 저장하지 못해 다운로드로 바꾼 까닭(saveBlob 의 why)
const WHY = { blocked: '저장 창이 열리지 않아서 다운로드로 바꿨어요. ', failed: '고른 폴더에 저장하지 못해서 다운로드로 바꿨어요. ' };
const checkFirst = () => '이 탭을 닫으면 영상이 사라져요. 닫기 전에 파일이 있는지 확인해 주세요.'
  + (isPC() ? ` 파일이 없으면 브라우저의 다운로드 목록${/Macintosh/.test(navigator.userAgent) ? '' : '(Ctrl+J)'}에서 까닭을 볼 수 있어요.` : '');

/* ---------- 다 만듦 (F6-4, F6-6) ---------- */
function buildDone() {
  const box = document.createElement('div');
  box.className = 'make-done';
  box.id = 'makeDone';
  box.hidden = true;
  box.innerHTML = `<div class="done-art" aria-hidden="true"><img src="assets/art/obj-bouquet.webp" alt="" width="86" height="112"><span class="done-badge">MP4</span></div>
    <p class="done-title" id="doneTitle" tabindex="-1">다 만들었어요</p>
    <p class="done-info" id="doneInfo"></p>
    <div class="done-notes" id="doneNotes"></div>
    <p class="notice" id="doneStale" hidden>만든 뒤에 고친 내용은 이 영상에 없어요. [다시 만들기]로 새로 만들어 주세요.</p>
    <p class="done-file">${icon('download', { size: 16 })}<span>저장할 파일 이름</span><b id="doneName"></b></p>
    <p class="done-file">${icon('folder', { size: 16 })}<span>저장할 곳</span><b id="doneWhere"></b></p>
    <button class="btn ghost" type="button" id="remake">${icon('arrow-left', { size: 20 })}다시 만들기</button>`;
  return box;
}
function fillDone() {
  $('#doneInfo').textContent = `${R.W}×${R.H} · ${R.fps}fps · ${timeText(R.total)} · ${(R.blob.size / 1048576).toFixed(1)}MB · ${R.audio ? '소리 ' + R.audio.toUpperCase() : '소리 없음'}`;
  const notes = $('#doneNotes');
  notes.textContent = '';
  for (const n of R.notes) { const p = document.createElement('p'); p.className = 'notice info'; p.textContent = n; notes.append(p); }
  $('#doneName').textContent = R.name;
  $('#doneWhere').textContent = WHERE_SHORT[whereKey(saveWhere())];
  $('#doneStale').hidden = sigOf(buildPlan()) === R.sig;
  const ov = $('#outv');
  if (ov.dataset.url !== R.url) {
    ov.dataset.url = R.url;
    // 표지: 2.5초 지점(영상이 그보다 짧으면 가운데)
    ov.addEventListener('loadedmetadata', () => { try { ov.currentTime = Math.min(2.5, ov.duration / 2); } catch (e) { /* 표지 없이 */ } }, { once: true });
    ov.src = R.url;
  }
}
// F6-6: 소리 없이 만들어졌으면 그 까닭(한 줄)
async function silentWhy(P) {
  const clips = clipSound(P);
  if (!S.music && !clips) return '배경음악이 없어 소리 없이 만들었어요. 4단계에서 음악을 넣을 수 있어요.';
  if (!S.music && !S.opt.clipA) return '배경음악이 없고 영상 소리를 꺼 두어 소리 없이 만들었어요.';
  const codec = await mb().then((MB) => audioCodec(MB)).catch(() => null);
  if (!codec) return '이 브라우저에서는 소리를 담을 수 없어 소리 없이 만들었어요. 최신 크롬이나 엣지에서 만들어 주세요.';
  return S.music ? '음악을 읽지 못해 소리 없이 만들었어요. 음악을 MP3나 M4A로 바꿔 다시 넣어 주세요.' : '영상 속 소리를 읽지 못해 소리 없이 만들었어요.';
}

/* ---------- 무대: 미리보기, 진행 화면, 결과 영상 ---------- */
function stageView(v) {
  $('#pv').hidden = v !== 'preview';
  $('#outv').hidden = v !== 'result';
  $('#playbar').hidden = v !== 'preview';
  $('#jobbar').hidden = v !== 'progress';
  const tl = $('#timeline');
  tl.inert = v !== 'preview';
  tl.classList.toggle('dim', v !== 'preview');
  if (v !== 'result' && !$('#outv').paused) $('#outv').pause();
  emit('layout');
}
// 아래 큰 단추: 설정 [영상 만들기], 만드는 중 [만드는 중…](누를 수 없음), 다 만듦 [MP4 저장], 파일을 쓰는 중 [저장하는 중…](누를 수 없음)
let footLabel = null;
function syncFoot() {
  const next = $('#next'), label = mode === 'done' ? (UI.saving ? '저장하는 중…' : 'MP4 저장') : mode === 'making' ? '만드는 중…' : '영상 만들기';
  // 글자가 바뀔 때는 아래에서 굴러 올라온다(motion.js)
  next.innerHTML = `${icon(mode === 'done' ? 'download' : 'gift', { size: 20 })}${rollHTML(label, footLabel !== null && footLabel !== label)}`;
  next.setAttribute('aria-label', label);
  footLabel = label;
  next.dataset.role = mode === 'done' ? (UI.saving ? 'saving' : 'save') : 'make';
  next.setAttribute('aria-disabled', String(mode === 'making' || !!UI.saving));
  $('#prev').setAttribute('aria-disabled', String(mode === 'making'));
}
function show() {
  setBox.hidden = mode === 'done';
  setBox.inert = mode === 'making';
  setBox.classList.toggle('busy', mode === 'making');
  $('#app').classList.toggle('making', mode === 'making'); // 만드는 동안에는 떠 있는 그림을 멈춘다(app.css)
  // 진행 표시가 화면 전체를 덮는 동안에는 그 밑의 화면을 누르거나 탭으로 갈 수 없다
  for (const el of document.querySelectorAll('.topbar, .main')) el.inert = mode === 'making';
  document.documentElement.classList.toggle('mk-open', mode === 'making');
  doneBox.hidden = mode !== 'done';
  if (mode === 'done') fillDone();
  else showEst();
  if (!here()) return;
  stageView(makeView());
  syncFoot();
}
// goStep 이 부른다. 6단계가 아니면 무대는 늘 미리보기다.
on('project', () => { if (setBox) { syncSet(); if (here()) show(); } });
export function makeShown(on) {
  if (on) show();
  else { stageView('preview'); $('#prev').setAttribute('aria-disabled', 'false'); }
}

/* ---------- 진행 화면 (F6-3) ---------- */
// 물 높이(0~1). 0 이면 물마루가 글자 아래 끝에, 1 이면 물골이 글자 위 끝에 온다(app.css .mk-level).
const setLevel = (p) => $('#jobFill').style.setProperty('--p', String(Math.max(0, Math.min(1, p))));
// 숫자 크기를 화면에 맞추고(가로로 긴 화면은 '100%' 한 줄, 세로로 긴 화면은 숫자와 % 두 줄), 글자의 위·아래 끝을 재서
// 물이 차는 칸을 거기에 맞춘다. 그래야 0%에 비어 있고 100%에 꼭 다 찬다. 잰 글꼴을 돌려준다.
let tankCx = null;
function fitTank() {
  const num = $('#jobProg');
  if (!num || $('#jobbar').hidden) return '';
  const cs = getComputedStyle(num), tall = matchMedia('(max-aspect-ratio: 4/5)').matches;
  tankCx = tankCx || document.createElement('canvas').getContext('2d');
  tankCx.font = `${cs.fontWeight} 100px ${cs.fontFamily}`;
  const wide = tankCx.measureText(tall ? '100' : '100%').width / 100; // 글자 크기 1px 마다 차지하는 너비
  const size = Math.max(48, Math.floor(Math.min((num.clientWidth * 0.94) / wide, innerHeight * (tall ? 0.3 : 0.58))));
  num.style.setProperty('--mk-size', size + 'px');
  const font = `${cs.fontWeight} ${size}px ${cs.fontFamily}`;
  tankCx.font = font;
  const m = tankCx.measureText('0123456789%'), box = num.getBoundingClientRect(), bases = num.querySelectorAll('.mk-base');
  const first = bases[0].getBoundingClientRect().bottom - box.top, last = bases[bases.length - 1].getBoundingClientRect().bottom - box.top;
  num.style.setProperty('--mk-top', Math.max(0, Math.floor(first - m.actualBoundingBoxAscent)) + 'px');
  num.style.setProperty('--mk-bot', Math.max(0, Math.floor(box.height - last - m.actualBoundingBoxDescent)) + 'px');
  syncClip();
  return font;
}
// 물을 글자 모양으로 오려 낸다. 오려 낼 글자(.mk-clip 의 text)를 화면 글자(.mk-line)와 같은 자리에 같은 글꼴로 놓는다.
// 색을 섞지 않으므로 브라우저가 색을 강제로 바꿔도(다크 모드) 글자 모양은 그대로다. 숫자가 바뀔 때마다 다시 맞춘다.
function syncClip() {
  const num = $('#jobProg');
  if (!num || $('#jobbar').hidden) return;
  const glyph = num.querySelector('.mk-glyph'), texts = num.querySelectorAll('.mk-clip text'), box = num.getBoundingClientRect();
  num.querySelectorAll('.mk-line').forEach((ln, i) => {
    const r = ln.getBoundingClientRect(), base = ln.querySelector('.mk-base').getBoundingClientRect().bottom;
    texts[i].textContent = ln.textContent;
    texts[i].setAttribute('x', ((r.left + r.right) / 2 - box.left).toFixed(2));
    texts[i].setAttribute('y', (base - box.top).toFixed(2));
  });
  // url(#…)은 스타일시트에 쓰면 그 파일 주소를 기준으로 읽는 브라우저가 있어서 여기서 건다
  if (!glyph.style.clipPath) {
    glyph.style.setProperty('-webkit-clip-path', 'url(#mkClip)');
    glyph.style.setProperty('clip-path', 'url(#mkClip)');
  }
  const cp = getComputedStyle(glyph);
  num.classList.toggle('clipped', [cp.clipPath, cp.webkitClipPath].some((v) => v && v !== 'none'));
}
addEventListener('resize', fitTank);
function setNum(n) {
  const el = $('#jobNum'), s = String(n);
  if (el.textContent === s) return;
  el.textContent = s;
  syncClip();
}
const pause = (ms) => new Promise((r) => setTimeout(r, ms));
function jobStart() {
  const c = $('#jobc'), [W, H] = sizeOf(S.opt);
  c.width = W > H ? 480 : 270;
  c.height = W > H ? 270 : 480;
  jc = c.getContext('2d');
  jc.fillStyle = '#1E1B17';
  jc.fillRect(0, 0, c.width, c.height);
  job = { f: 0, N: 0, pct: 0, t: 0, total: 0, eta: 0, stopping: false, note: '', q: 0 };
  $('#jobTitle').textContent = '준비 중…';
  setNum(0);
  setLevel(0);
  $('#jobProg').setAttribute('aria-valuenow', '0');
  $('#jobMeta').textContent = '글꼴과 영상 도구를 불러오고 있어요.';
  $('#jobNote').hidden = true;
  $('#jobStop').disabled = false;
}
function jobNote(text) { job.note = text; const n = $('#jobNote'); n.textContent = text; n.hidden = false; emit('layout'); }
const ui = {
  stage: (txt) => { if (!job.stopping) $('#jobTitle').textContent = txt; },
  progress: (f, N, t0, cv, t, total) => {
    const pct = Math.floor((f / N) * 100), el = (performance.now() - t0) / 1000, eta = (el / f) * (N - f);
    Object.assign(job, { f, N, pct, t, total, eta });
    if (!job.stopping) $('#jobTitle').textContent = '영상 만드는 중';
    setNum(pct);
    setLevel(f / N);
    $('#jobProg').setAttribute('aria-valuenow', String(pct));
    $('#jobMeta').textContent = `${timeText(t)} / ${timeText(total)} · 남은 시간 ${f < 30 && el < 3 ? '계산 중' : etaText(eta)}`;
    jc.drawImage(cv, 0, 0, jc.canvas.width, jc.canvas.height);
    const q = quarter(f, N);
    if (q > job.q && q < 4) { job.q = q; say(`영상 만드는 중 ${q * 25}%`); }
  },
};
function stopJob() {
  if (mode !== 'making' || job.stopping) return;
  job.stopping = true;
  requestCancel();
  $('#jobTitle').textContent = '그만두는 중…';
  $('#jobStop').disabled = true;
}

/* ---------- 만들기 ---------- */
// F6-2: 만들기 전에 H.264 를 확인해 fps, 해상도 순으로 낮춘다(엔진 exportVideo 와 같은 확인). 낮추면 미리 알린다.
async function outCheck(want) {
  const MB = await mb();
  let { W, H, fps } = want;
  const q = S.opt.quality === 'very' ? MB.QUALITY_VERY_HIGH : MB.QUALITY_HIGH, can = () => MB.canEncodeVideo('avc', { width: W, height: H, frameRate: fps, bitrate: q });
  let ok = await can();
  if (!ok && fps > 30) { fps = 30; ok = await can(); }
  if (!ok && Math.max(W, H) > 1280) { [W, H] = W > H ? [1280, 720] : [720, 1280]; ok = await can(); }
  return { W, H, fps, ok };
}
const outName = (o) => `${Math.min(o.W, o.H)}p ${o.fps}fps`;
const lowered = (want, got, done) => `이 PC에서는 ${outName(want)}로 만들 수 없어 ${outName(got)}로 만들${done ? '었어요' : '어요'}.`;
function failText(e) {
  const m = String((e && e.message) || e || '');
  if (/MP4\(H\.264\)/.test(m) || m === GFX_MSG) return m;
  if (e instanceof TypeError && /import|module|fetch/i.test(m)) return '영상 도구를 불러오지 못했어요. 인터넷 연결을 확인하고 다시 눌러 주세요.';
  // 12-11 휴대폰 시험: 휴대폰에서는 할 수 있는 일이 다르므로 안내도 달리한다.
  if (!isPC()) return '영상을 만들다 멈췄어요. 다른 앱을 닫고 720p로 바꿔 다시 만들어 주세요. 그래도 안 되면 PC의 크롬이나 엣지에서 만들어 주세요.';
  return '영상을 만들다 멈췄어요. 다른 탭과 프로그램을 닫거나 720p로 바꿔 다시 만들어 주세요.';
}
// 왜 멈췄는지 브라우저가 알려 준 말(영어일 수 있다)을 작게 덧붙인다. 물어볼 때 이 줄을 알려 주면 까닭을 찾기 쉽다.
function failWhy(e) {
  const m = String((e && e.message) || e || '').replace(/\s+/g, ' ').trim();
  if (!m || /MP4\(H\.264\)/.test(m) || m === GFX_MSG) return '';
  const n = e && e.name && e.name !== 'Error' ? e.name + ': ' : '';
  return (n + m).slice(0, 160);
}
function failMsg(text, why = '') {
  errEl.textContent = text;
  if (text && why) { const s = document.createElement('span'); s.className = 'err-why'; s.id = 'makeErrWhy'; s.textContent = '까닭: ' + why; errEl.append(s); }
  errEl.hidden = !text;
}

async function make() {
  // 앱 안의 브라우저에서는 만들지 않는다. 바깥 브라우저로 옮기는 팝업을 다시 띄운다(inapp.js).
  if (askBrowser()) return;
  if (UI.canMake === false) { toast('이 브라우저에서는 영상을 만들 수 없어요. 최신 크롬이나 엣지에서 열어 주세요.'); return; }
  // 불러오는 중에 만들면 그때까지 들어온 사진만 담긴다.
  if (importing) { toast('사진을 불러오는 중이에요. 다 불러온 뒤에 만들어 주세요.'); return; }
  const P = buildPlan();
  if (!P.segs.some((s) => s.item)) { toast('영상에 넣을 사진이 없어요. 2단계에서 사진을 넣어 주세요.'); return; }
  drop();
  setPlaying(false);
  const [W, H] = sizeOf(S.opt), want = { W, H, fps: +S.opt.fps || 30 }, sig = sigOf(P), name = fileName();
  mode = 'making';
  UI.making = true;
  if (!isPC()) keepAwake('make', true); // F6-8: 휴대폰은 화면이 꺼지면 만들기가 멈춘다. 누른 바로 그때 켜야 한다(첫 await 앞)
  failMsg('');
  stageShown(false);
  stageRest();
  resetCancel(); // [그만두기]를 누를 수 있게 되기 전에 지운다. 준비하는 동안 누른 것도 남아 있어야 한다.
  jobStart();
  show();
  // 글꼴이 아직 오지 않았으면 온 뒤에 한 번 더 잰다
  const numFont = fitTank();
  if (numFont && document.fonts) document.fonts.load(numFont, '0123456789%').then(fitTank, () => {});
  $('#jobbar').focus({ preventScroll: true });
  say('영상을 만들기 시작했어요.');
  addEventListener('beforeunload', guard);
  let r = null, err = null;
  try {
    const got = await outCheck(want);
    if (got.ok && (got.W !== want.W || got.fps !== want.fps)) jobNote(lowered(want, got));
    r = job.stopping ? null : await exportVideo(ui);
  } catch (e) { err = e; console.error(e); }
  UI.making = false;
  keepAwake('make', false); // 다 만들었거나, 그만뒀거나, 멈췄다
  if (err || !r) {
    mode = 'set';
    removeEventListener('beforeunload', guard);
    stageShown(true);
    show();
    if (err) failMsg(failText(err), failWhy(err)); // role="alert" 로 읽힌다
    else toast('만들기를 그만뒀어요');
    if (here()) $('#next').focus({ preventScroll: true });
    return;
  }
  // 100%: 글자가 다 찬 모습을 잠깐 보여 준 뒤에 결과로 넘어간다
  $('#jobTitle').textContent = '다 만들었어요';
  setNum(100);
  if (job.total) $('#jobMeta').textContent = `${timeText(job.total)} / ${timeText(job.total)}`;
  $('#jobProg').setAttribute('aria-valuenow', '100');
  $('#jobStop').disabled = true;
  setLevel(1);
  await pause(reducedMotion() ? 300 : 900);
  const notes = [];
  if (r.W !== want.W || r.fps !== want.fps) notes.push(lowered(want, r, true));
  if (!r.audio) notes.push(await silentWhy(P));
  if (r.failed) notes.push(`사진 ${r.failed}장은 파일을 다시 읽지 못해 흐리게 들어갔어요. 사진이 있던 USB나 폴더를 확인하고 다시 만들어 주세요.`);
  if (r.badClips) notes.push(`영상 ${r.badClips}개는 이 브라우저가 끝까지 읽지 못해 멈춘 화면으로 들어갔어요. ${isPC() ? '영상을 MP4(H.264)로 바꿔 넣거나 다른 탭을 닫고' : '크롬에서 열어'} 다시 만들어 주세요.`);
  R = { ...r, url: URL.createObjectURL(r.blob), name, sig, notes, saved: false };
  mode = 'done';
  show();
  celebrate();
  say('다 만들었어요. 아래 MP4 저장 단추로 저장할 수 있어요.');
  if (here()) $('#doneTitle').focus({ preventScroll: true });
}
function drop() {
  if (!R) return;
  const ov = $('#outv');
  ov.pause();
  ov.removeAttribute('src');
  delete ov.dataset.url;
  ov.load();
  URL.revokeObjectURL(R.url);
  R = null;
  removeEventListener('beforeunload', guard);
}
function remake() {
  if (UI.saving) { waitSave(); return; }
  drop();
  mode = 'set';
  stageShown(true);
  show();
  const on = setBox.querySelector('[role="radio"][aria-checked="true"]');
  if (on) on.focus();
}
// 저장하는 동안 또 누르거나 [다시 만들기]를 눌러도 꼬이지 않게 한다.
let saving = false;
async function save() {
  if (!R || saving) return;
  const cur = R;
  let r;
  saving = true;
  try { r = await saveBlob(cur.blob, cur.name, () => writing(true)); } finally { saving = false; writing(false); }
  if (R !== cur) return;
  if (r.ok) cur.saved = true;
  if (cur.saved) removeEventListener('beforeunload', guard);
  if (r.ok) showSaved(r);
}
const WAIT = '저장하는 중이에요. 잠시만 기다려 주세요.';
const waitSave = () => toast(WAIT, 2000);
// 고른 자리에 파일을 쓰는 동안(12-27 사용자 요청: 큰 영상은 몇 초가 걸리는데 아무 표시가 없었다). 단추를 [저장하는 중…]으로 바꾸고,
// 다시 누르거나 [다시 만들기]를 누르지 못하게 하며, 탭을 닫으려 하면 묻는다. 몇 %인지는 쓰지 않는다. 걸리는 시간의 3분의 2가
// 브라우저의 마무리(검사하고 제자리로 옮기기)인데 그동안은 얼마나 됐는지 알려 주지 않아, 100%에서 멈춘 것처럼 보인다.
function writing(on) {
  if (!!UI.saving === on) return;
  UI.saving = on;
  document.body.classList.toggle('is-busy', on);
  $('#remake').setAttribute('aria-disabled', String(on));
  if (on) { addEventListener('beforeunload', guard); say('저장하는 중이에요.'); }
  else if ($('#toast').textContent === WAIT) $('#toast').classList.remove('on'); // 다 쓴 뒤에 '저장하는 중'이라는 알림이 남지 않게
  if (here()) syncFoot();
}
// 저장을 마치면 어디에 저장했는지 창으로 알린다. 다운로드로 보냈으면 어디를 확인할지 알린다. [확인]이나 Esc 로 닫는다.
let savedDlg = null;
function showSaved(r) {
  if (!savedDlg) {
    savedDlg = document.createElement('dialog');
    savedDlg.className = 'savedlg';
    savedDlg.id = 'savedDlg';
    savedDlg.setAttribute('aria-labelledby', 'savedTitle');
    savedDlg.setAttribute('aria-describedby', 'savedWhere savedTip');
    savedDlg.innerHTML = `<div class="saved-head"><span class="saved-ico" id="savedIco"></span><h2 class="saved-title" id="savedTitle"></h2></div>
      <p class="saved-name" id="savedName"></p>
      <p class="saved-where" id="savedWhere"></p>
      <p class="notice info saved-tip" id="savedTip"></p>
      <div class="saved-act"><button class="btn ghost" type="button" id="savedShare" hidden>다른 곳에도 저장</button><button class="btn primary" type="button" id="savedOk">확인</button></div>`;
    savedDlg.querySelector('#savedOk').addEventListener('click', () => savedDlg.close());
    savedDlg.querySelector('#savedShare').addEventListener('click', shareSaved);
    document.body.append(savedDlg);
  }
  const k = whereKey(r.where), sure = r.where !== 'download';
  $('#savedIco').innerHTML = icon(sure ? 'check' : 'download', { size: 24 });
  $('#savedTitle').textContent = sure ? '저장했어요' : '다운로드를 시작했어요';
  $('#savedName').textContent = `「${r.name}」`;
  $('#savedWhere').textContent = (WHY[r.why] || '') + WHERE_AFTER[k];
  $('#savedTip').textContent = sure ? '' : checkFirst();
  $('#savedTip').hidden = sure;
  // 휴대폰: 이미 다운로드 폴더로 보냈다. 공유 창을 쓸 수 있으면 드라이브 같은 다른 곳에도 저장하는 단추를 같이 둔다
  // (고르라는 말로 읽히지 않게 설명 글은 두지 않는다. 12-11 사용자 의견).
  $('#savedShare').hidden = sure || !canShareSave();
  savedDlg.showModal();
  $('#savedOk').focus();
}
// 저장 알림 창의 [다른 곳에도 저장]: 공유 창으로 한 번 더 저장한다.
let sharing = false;
async function shareSaved() {
  if (!R || sharing) return;
  const cur = R;
  let r;
  sharing = true;
  try { r = await shareBlob(cur.blob, cur.name); } finally { sharing = false; }
  if (R !== cur) return;
  if (r.ok) { $('#savedWhere').textContent = WHERE_AFTER[whereKey('download')] + ' 공유 창에서 고른 곳에도 저장했어요.'; $('#savedShare').hidden = true; $('#savedOk').focus(); return; }
  toast(r.why === 'closed' ? '공유 창을 닫았어요' : '이 브라우저에서는 공유 창을 열 수 없어요. 크롬에서 열어 주세요.', 5000);
}
// 아래 큰 단추와 Enter. [기본값으로 바로 만들기](fresh)는 만든 영상이 있어도 새로 만든다.
function onMake(d) {
  if (mode === 'making') return;
  if (UI.saving) { waitSave(); return; }
  if (mode === 'done' && !(d && d.fresh)) { save(); return; }
  make();
}

/* ---------- 완성 축하: 색종이 그림(assets/art/conf-*)이 한 번 떨어진다 (6장) ---------- */
function celebrate() {
  if (reducedMotion() || !here()) return;
  const box = document.createElement('div');
  box.className = 'confetti';
  box.setAttribute('aria-hidden', 'true');
  for (let i = 0; i < 30; i++) {
    const p = new Image(), n = 1 + ((i * 7) % 24);
    p.alt = '';
    p.src = `assets/art/conf-${String(n).padStart(2, '0')}.webp`;
    p.style.cssText = `left:${(2 + Math.random() * 96).toFixed(1)}%;--dx:${Math.round((Math.random() - 0.5) * 160)}px;--dy:${Math.round(220 + Math.random() * 260)}px;--r:${Math.round(Math.random() * 720 - 360)}deg;--d:${(Math.random() * 0.18).toFixed(2)}s;width:${Math.round(14 + Math.random() * 22)}px`;
    box.append(p);
  }
  $('#stage').append(box);
  setTimeout(() => box.remove(), 1500);
}

export function bindMake() {
  const host = $('#makeBox');
  errEl = document.createElement('p');
  errEl.className = 'notice';
  errEl.id = 'makeErr';
  errEl.setAttribute('role', 'alert');
  errEl.hidden = true;
  setBox = buildSet();
  doneBox = buildDone();
  host.append(errEl, setBox, doneBox);
  syncSet();
  $('#jobStop').addEventListener('click', stopJob);
  $('#remake').addEventListener('click', remake);
  document.addEventListener('makeVideo', (e) => onMake(e.detail));
  on('plan', (P) => { if (mode === 'set') showEst(P); });
}

// 시험용
export const makeState = () => ({
  mode, job: job && { ...job },
  result: R && { W: R.W, H: R.H, fps: R.fps, total: R.total, audio: R.audio, size: R.blob.size, name: R.name, notes: [...R.notes], saved: R.saved },
  savedOpen: !!(savedDlg && savedDlg.open),
});
export const makeBlob = () => (R ? R.blob : null);
export { stopJob as cancelMake };
